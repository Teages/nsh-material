# tools/ — verification & test tooling

`tools/*.mts` is type-checked by the root `tsconfig.json` (`pnpm typecheck`, Node 26 types).

## catalog-visual.mts — current acceptance evidence

`catalog-visual.mts` produces reproducible visual evidence for the **current**
catalog (`playground/App.tsx` → `playground/src/shell.tsx`). It owns its processes end to
end: packages the web target, serves `.nsh/out/nsh-md3e` on an ephemeral
127.0.0.1 port, launches a fresh headless system Chrome with a temporary
profile, and drives the app over CDP at fixed widths and color schemes.

Every capture asserts its expected `data-testid` **before** the screenshot,
so a missing page is a hard failure (exit 1) rather than a silent blank PNG.
It proves: compact/medium/expanded home layouts, light/dark system schemes,
ready detail pages, missing/partial placeholders, both color-role columns at
both schemes, and narrow push → back → pop.

### Pixel evidence (`runPixelEvidence`)

The test-id captures prove a page MOUNTED; they cannot see what it painted.
The `1200-light-*` state shots therefore decode the screenshot in process
(`node:zlib` inflate + PNG unfilter, no dependencies) and assert the colors
the engine actually drew — the layer a hover/focus/press adds and removes,
an elevated card's shadow against the filled card's missing one, a scoped
dynamic-color scheme repainting the same Button, and the side-sheet divider
hairline showing `md.sys.color.outline` (read from
`src/foundation/theme/tokens/color.ts`, so token ↔ pixel cannot drift). Each
state shot writes the full screenshot plus one crop per sampled state and
records every observed `#rrggbb` in the manifest (`captures[].pixels`,
`captures[].crops`), so a reviewer can read the value as well as look at it.

Boundaries this evidence does NOT cover: glyph/type rendering (text is read
through `nsh/test` spans; `typeface-motion-probe.mts` covers the typeface
chain on the web host), canvas-drawn icons, and anything below the sampled
region. A state shot samples the MODE color of a region, not a single pixel:
an antialiased glyph edge cannot flake the check.

Prerequisites: **Node 24+** (built-in WebSocket/fetch, zero dependencies) and
a system Google Chrome/Chromium.

```sh
node tools/catalog-visual.mts
```

Outputs `artifacts/catalog/*.png` plus `artifacts/catalog/manifest.json`
(ISO timestamp, per-shot file/size/scheme/page/asserted test ids, and a
top-level `pass`). `artifacts/` is local-only output (gitignored): the
baseline for conformance is the pinned Google spec + the headless suite —
regenerate this evidence on demand with the command above; PNGs are
viewport captures at `deviceScaleFactor: 1`.

---

## probe-buttons-a11y.mts — Button toggle a11y in the live web DOM

`probe-buttons-a11y.mts` verifies the **Button** toggle accessibility fix
against the REAL DOM the nsh web runtime produces (what the headless suite
cannot read): it packages the web target, serves the build, launches its own
headless Chrome and asserts the live ARIA attributes of the catalog's Buttons
entry — the toggle renders `role="checkbox"` with `aria-checked="false/true"`
(flip via real mouse press AND keyboard Enter, role stable across the
toggle), the resting-selected toggles report checked, plain buttons keep
`role="button"` with no checked state, and no
`[role="button"][aria-checked]` element remains anywhere on the page (the
invalid combo the fix removed; the page also carries no
`[role="button"][aria-pressed]` — not because that combo is invalid, it is
the W3C APG toggle-button pattern, but because this implementation reports
toggles as checkboxes and must not rely on the attribute nsh v0.3.0 cannot
set). Same lifecycle ownership as `catalog-visual.mts`; exit 0 only when
every assertion held.

```sh
node tools/probe-buttons-a11y.mts   # SKIP_BUILD=1 reuses the packaged build
```

Env overrides:

- `SKIP_BUILD=1` — reuse the existing packaged web build instead of running
  `nsh package playground/App.tsx --target web`.
- `CHROME_PATH=/path/to/chrome` — use a specific Chrome/Chromium binary.

The script cleans up after itself on success, failure, SIGINT and SIGTERM:
Chrome and its process group are stopped, the temp profile is removed, and
the static server is closed. It never attaches to, restarts or kills the
user's regular browser.

---

## probe-menu-a11y.mts — the Menu family's accessibility tree, live

`probe-menu-a11y.mts` verifies the **Menu** family's (and the related **FAB
menu**'s) accessibility contract
against the REAL DOM the nsh web runtime produces (what the headless suite
cannot read: `nsh/test` has no `accessibilityState` accessor, and
`setAccessibilityFocus` is a platform command — on the web the runtime maps it
to `element.focus()`). It asserts the live attributes of the catalog's Menus
entry: the panel is `role="menu"`; a row carrying `selected` is a
`menuitemradio` with `aria-checked` true/false and the label as its name; a
submenu trigger is a `menuitem` whose `aria-expanded` appears when its panel
opens; an open menu moves the DOM focus to its FIRST row
(menus/accessibility.md §Focus: "When a menu opens, focus should be placed on
the first menu item") without cascading the first row's submenu open (focus is
not the person opening it — Enter/Space, hover or Left/Right do); the exposed
dropdown's labelled `combobox` reports `aria-expanded`; and the EDITABLE
autocomplete keeps the focus in its input while the menu filters
(`focusOnOpen={false}`), so typing continues after the menu opened
(menus/guidelines.md §Filtering). Same lifecycle ownership as the other
probes; exit 0 only when every assertion held.

That pointer-moved row also shows NO focus ring, and the first key after it
paints one: the ring is the KEYBOARD focus indicator
(`foundations/interaction/states/applying-states.md` §Focused › Keyboard focus
indicator), and the engine reports `focus-visible` only for a focus the
keyboard moved. The check reads the row's computed DOM `outline` — the
regression gate for the "aggressive" focus state the rows used to paint in the
resting style (so every mouse-opened menu framed its first item).

The focus-cascade case is why this probe exists: the headless suite sees the
open pass do nothing (a platform command), while the web runtime's
`a11yFocus` -> `focus()` fires the first row's `onFocus` — which used to open
that row's submenu on menu open. The row now opens a submenu on hover and
press only, and the probe pins both halves (closed on open, open on Enter).

The same run covers the **FAB menu** entry: its close button is a named
`role=button` toggle reporting `aria-expanded`; the open pass focuses that
close button (fab-menu/accessibility.md §Initial focus: "initial focus remains
on the close button"), Tab then walks the `menuitem` rows from the top
down, the disabled row keeps `aria-disabled`, and Escape returns the focus to
the close button. The FAB menu's Android mapping (rows as Buttons) is pinned
by the headless suite, which can open the app with `platform: 'android'`.

It also covers the **Dialogs** entry: the card is the named `group` (the
headline; nsh has no dialog/alertdialog role) while the scrim is
`aria-hidden` and out of the Tab order, and the open pass focuses the first
interactive element (dialogs/accessibility.md §Initial focus): the first
action, the form field the caller names with `initialFocus`, or the
full-screen dialog's header close button.

**Known red lines (2026-11-18, pre-existing).** The run still exits 1 on
assertions that went stale as the catalog and the components moved on, none of
them about the ring: the submenu trigger now reports `aria-expanded="false"`
when closed (correct ARIA; the probe wanted the attribute absent), the exposed
dropdown's test id/role moved, the FAB anchor is named "Create", the FAB menu
focuses its first row on the WEB by design (the web FAB is the baseline menu's
trigger, so the Menu's own open pass owns the focus — the close-button rule is
the native one), the dialog cards now carry `alertdialog`/`dialog` roles
instead of `group`, and the form dialog's initial focus lands on the inner
`INPUT` rather than the field wrapper. Re-baselining them is its own change;
the ring assertions above pass and are the ones this probe gates today.

```sh
node tools/probe-menu-a11y.mts   # SKIP_BUILD=1 reuses the packaged build
```

Env overrides: `SKIP_BUILD=1` and `CHROME_PATH`, as the Button probe.

---

## probe-bottom-sheet-entrance.mts — the modal sheet's entrance, live

`probe-bottom-sheet-entrance.mts` verifies the modal bottom sheet's entrance
spring against the REAL web geometry (the check neither the headless suite nor
a static screenshot can run: both see frames, not an animation's peak). The
entrance rides the expressive default spatial spring (stiffness 380, ζ 0.8),
whose overshoot carries the sheet PAST its rest position; androidx keeps that
bounce and compensates with `SheetDefaults.kt`'s `verticalScaleUp` /
`verticalScaleDown` (the Surface stretches down from its top edge, the content
column shrinks by the reciprocal). Without the compensation the card's whole
bottom lifted off the frame edge for the overshoot frames (~6pt on the catalog's
first example).

It opens the catalog's first bottom-sheet example at 420×900 and samples the
DOM every painted frame through the entrance: the card must never lift off the
frame's bottom edge (≤ 0.5pt), it must still stretch past its rest height
(≥ 2pt) WITHOUT raising its top edge (≤ 0.5pt — the offset is clamped at the
rest and the stretch grows downward, past the frame's edge), the counter-scaled
content column must keep its size (≤ 1pt), and the sheet must settle. Measured
on nsh 0.6.0: the expressive 380/0.8 spring overshoots 1.5% of the travel,
3.76pt at 420×900. Like the probes above it owns the build, the static server, the fresh
headless Chrome and its cleanup; exit 0 only when every assertion held.

```sh
node tools/probe-bottom-sheet-entrance.mts   # SKIP_BUILD=1 reuses the packaged build
```

Same env overrides (`SKIP_BUILD`, `CHROME_PATH`) and lifecycle as
`probe-buttons-a11y.mts`. Boundary: the web host is a real DOM renderer, not
AppKit/GTK; the native transform path (nsh applies `transformOrigin` +
`scaleY` per platform) stays review + the shared renderer contract there.

---

## probe-navigation-drawer-edge.mts — the drawer's leading edge under drag

`probe-navigation-drawer-edge.mts` verifies the modal navigation drawer's edge
anchor in the REAL web geometry (also invisible to the headless suite: it sees
frames, not a live drag's stretch). The drawer's panel is docked on the screen's
leading edge (`left: 0`) and its drag settle rides the same expressive default
spatial spring — a rightward drag past the open position (or the spring's
undershoot after a closing drag) used to move the whole panel inward, leaving a
strip of scrim at the screen edge. androidx compensates with
`NavigationDrawer.kt`'s `horizontalScaleUp`/`horizontalScaleDown` (the Surface
stretches inward from its trailing edge; the content column shrinks by the
reciprocal).

The probe opens the catalog's modal drawer example, drags the open panel +80pt
rightward and holds it, then releases it, sampling the DOM every painted frame:
the leading edge never moves inward off the frame's edge, the panel's rendered
width grows with the drag (≥ 40pt — a plain translate would fail both), the
counter-scaled content column keeps its width (≤ 1pt), and the settle returns
the panel to its rest width and edge. Same build/server/Chrome lifecycle and
env overrides as the probes above; exit 0 only when every assertion held.

```sh
node tools/probe-navigation-drawer-edge.mts   # SKIP_BUILD=1 reuses the packaged build
```

Boundary: the web host is a real DOM renderer, not AppKit/GTK; the native
transform path stays review + the shared renderer contract there. The drawer is
LTR-only today (its own `endShape` note), so the compensation's origin and
clamp are LTR; an RTL mirroring flips them.

---

## typeface-motion-probe.mts — the typeface chain and a motion style, live

`typeface-motion-probe.mts` closes two evidence gaps the headless suite cannot
read. It packages `playground/tests/fixtures/typeface-motion-probe.tsx` for the web
target, serves it, drives it over CDP, and reads the REAL DOM:

- **Typeface.** Two Texts spread `md.sys.type.displayLarge()` (brand slot) and
  `md.sys.type.bodyLarge()` (plain slot), forced to the same size / line
  height / tracking. With a provider override of `ref.typeface.{brand,plain}`
  to installed faces of different metrics (Times New Roman / Courier New), the
  probe asserts the DOM's computed `font-family` (brand on the display row,
  plain on the body row, no leak between them), the rendered text width via a
  `Range`, and that the width matches a canvas measurement of the SAME computed
  font shorthand — so the change is glyph metrics, not just a CSS string. It
  reads the SAME element nodes before/after, toggles the override after mount,
  and toggles back to the host face. The before/after screenshots visibly show
  the serif/monospace faces.
- **Motion style.** The same fixture mounts a FloatingToolbar, whose container
  style spreads `springTransition(springFrom(md, "fastSpatial"))` in JSX. The
  probe asserts the computed `transition-duration`/timing function before
  (0.24 s, expressive stiffness 800 / ζ 0.6), after a
  `sys.motion.spring.fast.spatial` override (0.29 s at stiffness 400 / ζ 1.0),
  and after toggling back (0.24 s again). A body-cached projection would keep
  one value.

```sh
node tools/typeface-motion-probe.mts   # SKIP_BUILD=1 reuses the packaged build
```

Outputs `artifacts/w16/typeface-motion-probe.json` plus `before`/`after` PNGs
(local-only). Boundary: the web platform host is a real DOM renderer, but NOT
AppKit/GTK; native font selection and a pixel-level face comparison there stay
unverified. The report records that boundary explicitly.

---

## The suite gate is `pnpm test` — `nsh test`, no pool

The suite runs on `nsh test` itself (`nsh-testing`): one test file per engine,
the files of a run `--jobs` at a time (the default is the machine's parallelism
— the tests are mostly waiting on the engine's settle window, so
oversubscription pays). `pnpm test` runs `nsh test` once per test-owning
directory (`packages/native-shell-material`, then `playground`), so `open()`
entries are relative to the test file. Suites
are `*.test.ts(x)`, the filter is `--filter NAME`, and there is no watch mode.
Two predecessor runners are retired and recoverable from git history:
`test-par.mts` (hand-rolled parallel wrapper, retired 2026-11-04) and
`@teages/vitest-native-shell` (a Vitest custom pool that drove `nsh test`
under Vitest's CLI, retired 2026-11-26). `artifacts/test-par/` is no longer
written.

---

## CDP driving gotchas

Both browser scripts above encode these; they are the durable lessons from
the retired per-milestone probes (deleted 2026-11-01, recoverable from
git history if a specific technique is needed):

- **Headless Chrome only paints when something forces a capture.** Every poll
  loop pumps a tiny 10×10 clip screenshot between condition checks, otherwise
  `waitFor` can hang on a condition that would have become true.
- **Read coordinates after scrolling, never before.** Clicks call
  `scrollIntoView({ block: 'center' })` and then a fresh
  `getBoundingClientRect()`, clamped into the viewport; stale rects miss.
- **Send real input.** Keypresses go through `Input.dispatchKeyEvent` (key
  down + up, correct VK code) so they traverse the app's own bindings, and
  presses are real mouse down/up at the widget's coordinates.
- **Computed styles cannot read everything.** Canvas-drawn content (icons,
  outlined text-field borders) is off-DOM: assert the resolver/geometry, not
  the pixels. Record such a limit as a boundary instead of a passing check.
- **One real action, then side-effect-free polling.** Never retry a mutating
  press until it turns green; an assert that fails after one press plus a
  reasonable wait is a finding, reported with the observed value.
- **Own the browser lifecycle.** Package, serve on an ephemeral 127.0.0.1
  port, launch a throwaway profile, and tear all of it down on success,
  failure, SIGINT and SIGTERM — never attach to or kill the user's Chrome.
