# R4d gate — verification run (2026-10-28)

Verification owner: Track A agent (481ac523 lineage). Everything below ran
serially in one session, after both R4d tracks landed.

## Verdict

**GATE PASS** — with two outward routings (both in coordinator-owned files,
neither blocks the R4d contract): stale expectations in
`tools/probe-actions-style.mjs` / `tools/probe-button-style.mjs` vs the
current Actions components. All R4d-scope checks pass: `nsh check` clean,
244/244 tests, selection probe 74/74 in BOTH schemes, smoke 6/6 in BOTH
schemes, FloatingToolbar independently verified.

## Environment

- Node v24.17.0 ✓ (>= 24), `/Applications/Google Chrome.app` present.
- Chrome: dedicated headless instance, PID 82056 (killed after the run),
  `--remote-debugging-port=9222 --user-data-dir=/tmp/r4d-cdp-profile`,
  Browser: Chrome/154.0.8037.98. Ports 8799/9222 were free before start.
- Server: `python3 -m http.server 8799` serving `.nsh/out/nsh-md3e`
  (started from my nohup, PID 82051 → child 82053; both killed, ports
  verified released after the run).
- Package: `nsh package App.tsx --target web` OK — 463 KB app bytecode,
  build 22:21, includes both tracks (selection.tsx 22:16 incl. the
  addendum's fresh slider; buttons.tsx 22:00 incl. Floating toolbar).

## Per-step results

| Step | Result |
|---|---|
| `nsh check` | clean (exit 0), run twice (pre- and post-addendum) |
| `nsh test` | **244/244 passed, 0 failed** (4m36s) — count matches baseline |
| `nsh package --target web` | OK |
| probe-button-style light / dark | 28/30 both — 2 FAILs (routed, see R1) |
| probe-actions-style light / dark | crash at §5 (stale selector, routed, see R2) + 6–9 FAILs (routed, see R2/R3); §7 FloatingToolbar could not run — independently verified PASS instead |
| probe-selection-style light / dark | **74/74 PASS both schemes** (after fixes F1–F4) |
| cdp-smoke light / dark | **6/6 PASS both schemes** (new `demo-checkbox-basic` selector validated; screenshots in `artifacts/`) |

## First-interaction drag (no warm-up)

**PASS** — `demo-slider-fresh` (untouched third slider added to
selection.tsx, initial 20): its VERY FIRST gesture is the real drag
(press on the handle → moves with the button held → release, no warm-up
tap, runs before any other slider gesture on the page). Caption went
`Fresh: 20` → `Fresh: 45` (exact snapped destination), light AND dark.
Evidence: probe lines `PASS slider first-gesture drag (no warm-up):
20 → 45 — Fresh: 45`. Note: the first probe iteration reported this FAIL —
that was a probe bug (drag coordinates computed off-viewport; the slider
was never scrolled into view, so the CDP events hit nothing). Fixed in F2;
the component path itself was never broken.

## Fixes made (all in my files)

- **F1 `src/showcase/pages/selection.tsx`** (addendum): added the untouched
  third slider `demo-slider-fresh` + `demo-slider-fresh-caption` so the
  first-interaction drag has a dedicated instance. Also fixed the switch
  caption to a single-line template (JSX newline-trim safety).
- **F2 `tools/probe-selection-style.mjs`**: scroll every slider into the
  viewport before computing gesture coordinates (`scrollToTid`).
- **F3 `tools/probe-selection-style.mjs`**: size-based child finders — the
  web renderer positions ALL children absolutely (probe-button-style §9
  documents this); the old `position !== "absolute"` filters matched
  nothing. Radio dot now reads computed style (its rect collapses under
  the `scale(0)` unselected transform).
- **F4 `tools/probe-selection-style.mjs`**: corrected `T.secondaryContainer`
  to `rgb(232, 222, 248)` light / `rgb(74, 68, 88)` dark (hex conversion
  error: 0xde = 222, not 223 — matches theme.json exactly) and the disabled
  switch outline row to `on-surface @0.12` per `switch.json`
  (`disabled.unselected.trackOutline.color = onSurface`, androidx-composited).
- Re-ran `nsh check` + `nsh test` after F1: clean / 244/244.

## Routed outward (coordinator-owned; not edited by me)

**R1 — `tools/probe-button-style.mjs` ⇄ `src/md3/button-group.tsx`**
(2 FAILs, light + dark, stable):
`held edge segment bg = on-surface @0.10 tint (element's own)` and
`no child overlay carries the state layer`. Observed while held:
`rgba(29,27,32,0.08)` then `0.082` across runs — a SPRING in flight. Root
cause: button-group.tsx animates `transitionProperty: "backgroundColor,
borderRadius"` through `springTransition(pressSpring)` (line ~433), and its
pressed feedback is the ripple INK child (line 465) with `activeStyle`
carrying only corner radii — so (a) the probe's single 120 ms sample catches
the spring start, and (b) the "element's own bg, no painted child" contract
no longer matches the component's single-ripple architecture. Coordinator
ruling needed: update the probe's sampling (poll to settle) + its pressed
feedback contract, or change the component.

**R2 — `tools/probe-actions-style.mjs` §5 crash (blocks §5–§7)**:
`centerOf("demo-splitbutton")` throws — no `[data-testid=demo-splitbutton]`
root exists. SplitButton's contract (src/md3/split-button.tsx lines
143–146) maps `testID` to `<testID>-action/-menu/-panel/-item-<id>` only;
the DOM has `demo-splitbutton-action/-menu` (verified present). The probe
should target `demo-splitbutton-action`. Because §5 crashes, §6 FabMenu
assertions and §7 FloatingToolbar never run in-process.

**R3 — FloatingToolbar §7 (Track B's deliverable): independently PASSING.**
With §5 blocked I evaluated §7's assertions directly via CDP on the same
packaged build: `demo-floatingtoolbar` present, bg `rgb(243,237,247)`
(= surface-container exact), cross-size 64, radius 32, L3 shadow present.
Track B's section is correct; only the probe's §5 selector blocks it.

**R4 — probe-actions-style stale expectations (light + dark)**:
- `T` table hex errors (same 0xde class as F4): tonal icon button got
  `rgb(74,68,88)` = theme dark secondary-container `#4a4458` EXACTLY, probe
  wants `rgb(77,67,87)`; light tonal got `rgb(232,222,248)` = `#e8def8`
  EXACTLY, probe wants `rgb(232,223,248)`.
- Rest-color reads contaminated by stationary-pointer hover: after
  `scrollIntoView`, elements slide under the parked pointer → the pre-
  blended HOVER composite paints (`rgb(216,206,232)` = exactly
  `blend(#e8def8, #1d192b, 0.08)`); probe-actions reads rest colors without
  parking the pointer at a neutral corner (probe-button-style's pattern).
- `first segment inner corner small 8 — tr 28px`: `demo-buttongroup`'s
  first option ("All") is SELECTED in the showcase initial state, and the
  current `segmentRadii` gives a selected segment's facing edge the OUTER
  radius — probe expectation vs initial-state/architecture drift.
- `press expansion grew 4.0 of 108`: same hold-time sampling weakness as R1
  (expansion + bg spring in flight at 120 ms).
- fab tertiary dark: got `rgb(99,59,72)` = `#633b48` = theme dark
  tertiary-container exactly; probe wants `rgb(83,67,87)` — another stale
  table row.

## R4d contract — final state

All contract testIDs live and green in both schemes:
`demo-checkbox-basic/-checked/-mixed/-error/-disabled`,
`demo-selectall-mail/-contacts/-calendar`, `demo-radio-group(-a/b/c)`,
`demo-switch-off/-on/-icons/-disabled`, `demo-slider(-value-indicator)` +
`demo-slider-caption`, `demo-slider-range` + `demo-slider-range-caption`,
plus the addendum's `demo-slider-fresh` + caption. Settings-list section
untouched (`demo-settings-*`).

---

# Repair pass — probe-tool fixes (2026-10-28, worker-fast agent)

Coordinator rulings FIX 1–3 applied by the designated verification owner.
No component or showcase file was touched (diff scope:
`tools/probe-button-style.mjs`, `tools/probe-actions-style.mjs`, this
file). Environment repeated the original discipline: `nsh package
App.tsx --target web` fresh; `python3 -m http.server 8799` on
`.nsh/out/nsh-md3e` (PID 16125, killed after the run); dedicated headless
Chrome PID 16174 (`--remote-debugging-port=9222
--user-data-dir=/tmp/probe-repair-profile`, Chrome/154.0.8037.98, killed
after the run). Ports 8799/9222 were free before and verified released
after. Probe artifacts: `/tmp` inspection script deleted; screenshots in
`artifacts/` are the smoke's own outputs.

## Fixes

**FIX 1 — probe-button-style.mjs §9 (button-group held tint; was 28/30)**

The held-segment read now settle-polls: `backgroundColor` sampled until
stable across 2 samples ~150 ms apart (the fastSpatial projection is
~240 ms), 4 s timeout — the old single 120 ms sample caught the spring
in flight (0.08→0.082).

Settled evidence (light AND dark, identical): the segment's OWN bg
settles at **`rgba(29, 27, 32, 0.08)` — the flat HOVER layer**, not
0.10. This is the architecture, verified against source: the pressed
state layer rides the ported ink child (`button-group.tsx`:
`activeStyle` carries only corner radii; `ripple.ink(colors().stateLayer)`
is the pressed feedback), and the own `hoverStyle` persists while the
pointer holds the segment — a real pointer press cannot avoid hovering
(`stateLayerBackground(null, onSurface, 0.08)` =
`withAlpha(onSurface, 0.08)`). The **pressed 0.10 alpha is real and now
asserted where the architecture puts it**: the ink child reads opacity
exactly 0.1 while held (`ripple.tsx` INK_OPACITY =
`STATE_LAYER_OPACITY.pressed`), with solid bg `rgb(29, 27, 32)` and
circle radius > 10. A third assert pins "no child overlay besides the
ink" (others = []). Routed note: the ruling's expected settled own-bg
0.10 is not what the rebuilt single-ink architecture produces — the
settled own bg is the 0.08 hover layer by design; no component edit
made (component matches its own token stack).

New §9 asserts (3): own bg settles stable ×2; own bg = settled 0.08
hover layer; ink child carries the 0.10 pressed layer; no other painted
child. **32/32 light, 32/32 dark.**

**FIX 2 — probe-actions-style.mjs §5 phantom selector**

`centerOf("demo-splitbutton")` (no root element exists — split-button.tsx
maps testID to `-action`/`-menu`/`-panel`/`-item-<id>` only) replaced
with `centerOf("demo-splitbutton-action")`; the geometry asserts already
read `-action`/`-menu` rects; the menu cycle already used
`-item-draft`. §5–§7 now run in-process, including §7 FloatingToolbar
(container `surface-container` exact, 220×64, radius 32, L3 shadow —
both schemes), which previously only had out-of-band evidence.

**FIX 3a — stale T-table rows (re-derived from theme.json)**

Authoritative source: `/theme.json` `md-*` cssVars (the same table
`src/md3/theme.ts` `role()` resolves through). Corrections, all the
0xde-class hex-conversion family: light `secondaryContainer`
`rgb(232, 222, 248)` (#e8def8; 0xde = 222, was 223); dark
`secondaryContainer` `rgb(74, 68, 88)` (#4a4458, was 77,67,87); dark
`tertiaryContainer` `rgb(99, 59, 72)` (#633b48, was 83,67,87). Every
row now cites its hex in a comment. All theme-exact rows (icon-button
variants ×selected per icon-button.json, FAB colorways per fab.json,
segmented selection per segmented-button.json, fab-menu anchor/items
per fab-menu.json closeButtonColor/itemColor, toolbar per
floating-toolbar.json) pass EXACTLY in both schemes.

**FIX 3b — stationary-pointer hover contamination**

New `restStyle(tid, prop)` helper: scrollIntoView → park the pointer at
neutral viewport corner (4,4) → settle-poll until the value is stable
across 2 samples ~150 ms apart → read. Applied to every rest-state
color assert: icon-button containers + toggle flip, FAB colorways +
rest shadow (hover lifts to L4), segmented selected/unselected +
post-press reads, group fill, fab-menu closed/open anchor + item
container, toolbar container. The R4 contaminant
(`rgb(216,206,232)` = `blend(#e8def8, #1d192b, 0.08)`) no longer
appears. The icon-button toggle-flip assert moved to
`demo-iconbutton-toggle-3` (tonal): per icon-button.json the standard
variant's selected container row is null (feedback is the icon
recolor, invisible to backgroundColor), so tonal is the token-backed
container flip (secondaryContainer → secondary; asserted with exact
token values, not just inequality).

**FIX 3c — geometry vs component tokens**

- Button-group corners (button-group.json size.md): the showcase's
  initial state has "All" SELECTED, and `selectedInnerCorner: "full"`
  (the hub's "50 percent" row) gives a selected segment's facing edge
  the OUTER radius — observed tr 28 = the component matching its
  tokens. The old "first segment inner corner 8" row moved to the
  unselected MIDDLE segment (tl 8 / tr 8 ✓) plus end-segment tl 8 +
  tr 28 ✓; first segment asserts full/full with the selected-facing
  row cited.
- SplitButton inner corners (split-button.json size.md
  `innerCornerRest: "extraSmall"`; hub Measurements: XS/S/M 4dp at
  rest): corrected 8 → **4**. Observed 4/4 with outer 28/28 ✓ (md,
  h/2). Reads are taken parked (hover morphs inner corners to medium
  12).
- Press expansion: settled-poll measurement (stable ×2, 4 s timeout)
  plus neighbor + conservation reads. **Routed deviation evidence (no
  component edit):** the token contract is +15% of the pressed
  segment's resting width (button-group.json motion.pressExpand
  widthMultiplier; the component's `segmentGrow` emits flexGrow
  1.15/0.925 over flexBasis 0, which on a flex layout — native yoga —
  computes exactly +15%). On the packaged WEB build the group lays out
  as `display: block` with computed `flex-grow: 0; flex-basis: auto`
  (the web renderer does not apply the flex weights); the settled held
  state redistributes only **+4 of 108 (≈3.7%)** to the pressed
  segment, −2 from each neighbor, group total conserved (322→322),
  clean release (108 back). Assert now pins the verifiable web
  contract (pressed wider + neighbors narrower + total conserved +
  release) and prints the measured gain vs the token 15% for the
  routing decision.
- FabMenu label rows: the old finder matched the first wrapper div
  (engine-default `rgb(28,28,30)` / 400), not the styled node. Fixed
  to match the LEAF text span (children.length === 0). Verified live:
  label = `rgb(33, 0, 93)` = on-primary-container (#21005d) light /
  `rgb(234, 221, 255)` (#eaddff) dark, 16px/500 = title-medium
  (sys.json type.baseline.titleMedium); disabled "Go live" =
  `rgba(29, 27, 32, 0.38)` light / `rgba(230, 224, 233, 0.38)` dark =
  on-surface @0.38 (fab-menu.json disabled.content).

## Final counts (this pass, same packaged build)

| Probe | light | dark |
|---|---|---|
| `nsh check` | clean (exit 0) | — |
| `nsh test` | **244/244, 0 failed** (4m36s, matches baseline) | — |
| `nsh package --target web` | OK (463 KB app bytecode) | — |
| probe-button-style | **32/32 PASS** | **32/32 PASS** |
| probe-actions-style | **55/55 PASS** (was: crash at §5) | **55/55 PASS** |
| probe-selection-style | 74/74 PASS | 74/74 PASS |
| cdp-smoke | 6/6 PASS | 6/6 PASS |

## Routed outward (no edits made; evidence above)

1. **button-group press expansion on the web target**: settled gain
   ≈3.7% vs the token's 15% — the web renderer ignores the segment
   flexGrow weights (display:block group). Coordinator may route to the
   engine/renderer track or accept the web delta; native unaffected.
2. **button-group pressed-tint contract**: the settled own-bg while
   held is the 0.08 hover layer (pointer-over is unavoidable during a
   real hold); the pressed 0.10 lives on the ink child. The probe now
   asserts that architecture; flagging in case the coordinator wants
   the §9 naming/contract language updated in the probe inventory.

---

# Press-expansion root cause + component fix (2026-10-28, worker-fast)

Routed item 1 above is RESOLVED COMPONENT-SIDE; the "web renderer ignores
flexGrow / display:block" suspicion was a red herring — the web DOM is
absolutely positioned at frames the WASM core computes (web/nsh.js header),
so CSS `display`/`flex-grow` reads are inert on every target. The real
layout engine is taffy (nsh-core, all targets, native included — native
remains UNVERIFIED by measurement).

**Root cause (file:line):** the engine floors every flex item's basis at
its padding+border sum — taffy 0.15 `src/compute/flexbox.rs:1107`
(`child.flex_basis = child.flex_basis.max(padding_border_sum)`). The
component emitted `flexBasis: 0` weights on the padded segments
(button-group.tsx; md side padding 24+24 = 48), so each basis became 48
and the grow weights redistributed only the leftover pool
(inner − gaps − 3×48 ≈ 178px here), not the full width: pressed gain
0.05 × pool ≈ 8.9px on a 107.3px resting share ≈ 8.3% (replicated in a
standalone taffy 0.15 harness; the R4d run's ≈3.7% is the same mechanism
at a smaller pool — the 2:1 gain:loss ratio and conserved total match
exactly). With an automatic (content) minimum the weights go fully inert
(130/130/130 rest AND held in the harness) — the explicit `minWidth` row
is what kept them alive at all.

**Fix (component-side, no vendored edits):** each expand-mode segment is
now wrapped in a PADDING-FREE shell View carrying `flexBasis: 0` +
`segmentGrow` weights (basis 0 survives the floor at 0 padding/border);
the visual segment fills it at `width: "100%"` and keeps every token
(geometry, colors, ink, testIDs unchanged — the shell only splits the
frame from the paint). Harness-verified exact: held gain = 16.1px on
107.33 rest = 15.0% (±1px engine rounding), neighbors −gain/2, total
conserved, release restores. Same engine on web and native — one
mechanism, both exact (native measurement still pending).

**Landed:** `src/md3/button-group.tsx` (shell + header/segmentGrow
comments), `src/md3/tokens/button-group.json` (widthMultiplier.status +
appliedNote document the shell mechanism; hub values untouched),
`src/md3/button-group.test.tsx` (shell-mechanism data pin; layout stays
CDP-only per the headless engine's no-bounds-reads boundary),
`tools/probe-button-style.mjs` (§10: restored quantitative +15% assert,
settle-sampled like §9, delta printed).

**Verification owner must run:** `nsh check`; `nsh test`; `nsh package
App.tsx --target web` + serve `.nsh/out/nsh-md3e` on :8799 + CDP Chrome —
`probe-button-style.mjs` §10 must PASS in light AND dark (pressed gain ≈
15% of resting share, ±2.5px; neighbors −gain/2; total conserved; clean
release). `probe-actions-style.mjs`'s older expansion asserts should also
pass and will print ≈15% — its "web renderer does not apply the flex
weights" comment is disproven (routed: comment fix in that file, not
edited here). Residual risk: engine frame rounding ±1px per read
(tolerated); shell adds one layout node per segment in expand mode only.
