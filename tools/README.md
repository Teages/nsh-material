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

```sh
node tools/probe-menu-a11y.mts   # SKIP_BUILD=1 reuses the packaged build
```

Env overrides: `SKIP_BUILD=1` and `CHROME_PATH`, as the Button probe.

---

## probe-bottom-sheet-detents.mts — the modal sheet's M3 anchors, live

`probe-bottom-sheet-detents.mts` verifies the modal bottom sheet's anchor model
against the REAL web geometry (nothing the headless suite can read: it exposes
no bounds). The modal surface is `nsh/base`'s `Sheet` (nsh 0.6.0), which owns
the modal layer, the detent drag and the motion; the family declares the
detents — `"medium"` is the hub's 50%-of-the-window cap (guidelines.md §Modal)
and the largest is the content's height under the house 80% cap.

It drives the catalog's scrolling-sheet example at two viewport heights and
asserts: at 420×900 (one anchor) the card rests on the window's bottom edge, is
as tall as its content inside the 80% cap, the md scrim (`#000000` @ 0.32)
covers the window, and a downward drag on the card dismisses it through the
platform's own pan; at 420×480 (two anchors) it opens with its panel top at
window − 50%, the handle expands it to window − min(content, 80%), a dismissal
request at the expanded anchor only collapses it (androidx `settleToDismiss`),
and a second one closes it.

```sh
node tools/probe-bottom-sheet-detents.mts   # SKIP_BUILD=1 reuses the packaged build
```

Same env overrides (`SKIP_BUILD`, `CHROME_PATH`) and lifecycle as
`probe-buttons-a11y.mts`. Boundary: the web host is a real DOM renderer, not
AppKit/GTK; platform drag physics and the modal presentation stay review +
the platform's own suite there.

### Retired: probe-bottom-sheet-entrance.mts

The sheet used to play androidx's entrance compensation itself — the
expressive spatial spring (380/0.8) overshoots, so the card stretched down from
its top edge (`verticalScaleUp`) with the content column counter-scaled
(`verticalScaleDown`) to stay on the screen edge; a plain `translateY` lifted
the bottom edge ~6pt for the overshoot frames. That probe sampled the DOM every
painted frame and asserted the bottom edge stayed put, the overshoot still
stretched the card, and the column kept its size. The mechanism left with the
base `Sheet` migration (its own detent spring is damped 0.9 and lands without
bounce), so the probe is retired; the durable lesson — a translated card plus an
overshooting spring lifts the resting edge unless something compensates — is
what the CDP frame sampling was there to catch.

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

## The suite gate is `pnpm test` — Vitest via the nsh pool

`test-par.mts` (the former hand-rolled parallel `nsh test` wrapper, deleted
2026-11-04, recoverable from git history) is superseded by `pnpm test`:
Vitest runs every `*.spec.ts(x)` through `@teages/vitest-native-shell`, which
generates a boot file per batch and executes it with `nsh test` in parallel
workers, while the Vitest CLI keeps the reporters, `-t` filtering, watch mode
and CI exit codes. The engine's settle-window notes still apply (the manual
clock and the mostly-waiting lanes are why worker oversubscription pays);
`artifacts/test-par/` is no longer written.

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
