# tools/ — verification & test tooling

## catalog-visual.mjs — current acceptance evidence

`catalog-visual.mjs` produces reproducible visual evidence for the **current**
catalog (`App.tsx` → `playground/shell.tsx`). It owns its processes end to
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
`src/foundation/theme/tokens/color.json`, so token ↔ pixel cannot drift). Each
state shot writes the full screenshot plus one crop per sampled state and
records every observed `#rrggbb` in the manifest (`captures[].pixels`,
`captures[].crops`), so a reviewer can read the value as well as look at it.

Boundaries this evidence does NOT cover: glyph/type rendering (text is read
through `nsh/test` spans; `typeface-motion-probe.mjs` covers the typeface
chain on the web host), canvas-drawn icons, and anything below the sampled
region. A state shot samples the MODE color of a region, not a single pixel:
an antialiased glyph edge cannot flake the check.

Prerequisites: **Node 24+** (built-in WebSocket/fetch, zero dependencies) and
a system Google Chrome/Chromium.

```sh
node tools/catalog-visual.mjs
```

Outputs `artifacts/catalog/*.png` plus `artifacts/catalog/manifest.json`
(ISO timestamp, per-shot file/size/scheme/page/asserted test ids, and a
top-level `pass`). `artifacts/` is local-only output (gitignored): the
baseline for conformance is the pinned Google spec + the headless suite —
regenerate this evidence on demand with the command above; PNGs are
viewport captures at `deviceScaleFactor: 1`.

---

## probe-buttons-a11y.mjs — Button toggle a11y in the live web DOM

`probe-buttons-a11y.mjs` verifies the **Button** toggle accessibility fix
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
set). Same lifecycle ownership as `catalog-visual.mjs`; exit 0 only when
every assertion held.

```sh
node tools/probe-buttons-a11y.mjs   # SKIP_BUILD=1 reuses the packaged build
```

Env overrides:

- `SKIP_BUILD=1` — reuse the existing packaged web build instead of running
  `nsh package App.tsx --target web`.
- `CHROME_PATH=/path/to/chrome` — use a specific Chrome/Chromium binary.

The script cleans up after itself on success, failure, SIGINT and SIGTERM:
Chrome and its process group are stopped, the temp profile is removed, and
the static server is closed. It never attaches to, restarts or kills the
user's regular browser.

---

## typeface-motion-probe.mjs — the typeface chain and a motion style, live

`typeface-motion-probe.mjs` closes two evidence gaps the headless suite cannot
read. It packages `playground/fixtures/typeface-motion-probe.tsx` for the web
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
node tools/typeface-motion-probe.mjs   # SKIP_BUILD=1 reuses the packaged build
```

Outputs `artifacts/w16/typeface-motion-probe.json` plus `before`/`after` PNGs
(local-only). Boundary: the web platform host is a real DOM renderer, but NOT
AppKit/GTK; native font selection and a pixel-level face comparison there stay
unverified. The report records that boundary explicitly.

---

## test-par.sh — parallel headless suite

`test-par.sh` runs every `*.test.ts(x)` file in parallel workers and fails if
any file fails; it prints the file/test totals and wall time (currently ~90s at
8 jobs on this machine). Logs land in
`artifacts/test-par/` (never `.nsh/`: each `nsh test` refreshes that generated
directory, so concurrent jobs would delete each other's logs). This is the
repo's required full-suite gate (see AGENTS.md); use `nsh test <file>` /
`nsh test <file> --filter NAME` for single-file iteration instead of bare
`nsh test`. `pnpm test` is the same runner; both paths gate on the layout
check.

Count a run by summing each per-file line with the `tests?` regex: some files
run exactly ONE test (`✓ 1 test:`), so a plural-only `tests` regex undercounts.
Logs land in `artifacts/test-par/`.

---

## pack-smoke.sh — the artifact npm users actually get

`pnpm test` proves the library against its own checkout; it says nothing about
the packed tarball resolved through `package.json`. `pack-smoke.sh` packs the
package with `pnpm pack`, extracts it into a throwaway app's `node_modules`,
then runs `nsh check` (the tarball's sources against that app's `.nsh/types`),
`nsh test` (a themed Button must render from the installed copy) and a bundle
budget (~165 KB of JS for a themed Button app, measured; the budget is 200 KB,
`BUDGET_KB` overrides it). No network, no package manager, ~5s.

It is **on demand**, not part of `pnpm test`: run it when the package.json,
the barrel or anything an app imports changes, and before
`pnpm --filter @teages/native-shell-material publish`. It is the gate that
catches the failure modes a green in-repo suite hides:

- **`files`/`exports` drift** — a module the barrel imports but the tarball
does not ship fails at `nsh check` in the throwaway app.
- **A lost `sideEffects` list** — the same themed Button app bundles ~555 KB
  instead of ~165 KB (measured 2026-11), because `export *` leaves the whole
  barrel — the dynamic-color stack and every family's tokens — shakeable only
  when the package says its modules are side-effect free.
- **`sideEffects` gone too far** — listing anything but the test files makes
  `nsh test` inside this repo report `0 tests` in the package: the runner
  imports each test file for its side effects, so a fully side-effect-free
  package lets the bundler drop it. `tools/check-structure.mjs` pins the exact
  list (`**/*.test.ts`, `**/*.test.tsx`).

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
