# Acceptance report — closing all partially-implemented Material 3 components

Date: 2026-10-30/31 · Repo: `nsh-md3e` · Branch `main` (unpushed) · Baseline HEAD at start: `39089d8`
(partial queue fixed at `776c3c2`) · Final HEAD: this commit.

This file is the standalone acceptance record. It is self-contained: every claim cites code,
test, spec source, or a gate log under `/tmp/nsh-md3e-*.log`. `docs/records/` is untouched.

## 1. Verdict

- **All 25 baseline partial entries are closed**: 56/56 listed gaps have real library behavior
  + a real catalog demo. Mechanical check: 287 examples in `playground/entries/**`, 21 without a
  Demo — all 21 belong to **fully-missing** components (carousel, pull-to-refresh, scroll-field,
  scrollbar, side-sheets, navigation-suite, dynamic-color, custom-brand-color, spacing), which the
  brief explicitly allowed skipping.
- The queue itself had **one omission**: `chips/corner-morphing` had no demo and no library API
  despite being a partial entry. It is now implemented (§4) — the closure of the other 24 entries
  alone would not have closed the goal.
- Every commit below was gated with `nsh check` **and** `tools/test-par.sh` on that commit's
  **exact tree** (B2–B9 pre-commit, via a candidate worktree + `git write-tree` equality;
  B1 is the one disclosed exception, see §2).
- Unpushed, no `nsh.json` version/build bump, `docs/records/` frozen, `.nsh/`/`artifacts/` ignored.

## 2. Commit / gate ledger

Final state: `git status --porcelain` empty · `git worktree list` = main only · `nsh check` exit 0 ·
`tools/test-par.sh` 47 files / 681 tests / 0 failed / 74 s.

| Commit | Batch | Exact tree | Gate evidence |
|---|---|---|---|
| `5867a8c` | W1 seven components | — | predecessor gated (`/tmp/nsh-md3e-wave1-testpar.log` 44/0) |
| `f4b43a3` | W2 four components | — | `nsh-md3e-wave2-testpar.log` 44/0 |
| `1f96f5b` | W3 three components | — | `nsh-md3e-wave3-testpar.log` 44/0 |
| `095e74c` | W4 three components | — | `nsh-md3e-wave4-testpar.log` 45/0, `-commitA-` 44/0 |
| `c6c30d7` | shape library data | — | `nsh-md3e-commitB-testpar.log` 45/0 |
| `5420993` | navigation rail | — | `nsh-md3e-w5-rail-testpar2.log` 45/0 |
| `4944c21` | menus | — | `nsh-md3e-w5-menus-testpar.log` 45/0 |
| `776c3c2` | shape corner smoothing | — | `nsh-md3e-w5-shape-testpar.log` 45/0 |
| `7c5e462` | B1 motion transitions | `bc56e40` | check 0, testpar 0 — `nsh-md3e-w6-b1-testpar.log` **46/0** |
| `ed5085c` | B2 app bars | `ccdfa3a` | pre-commit candidate T1 = tree; `-w6-b2-testpar.log` **46/0** |
| `3e11fa4` | B3 toolbars + docked | `4f0f54b` | pre-commit T1 = tree; `-w6-b3-testpar.log` **47/0** |
| `f01cb1f` | B4 time pickers (dial/vibrant) | `0b73dcd` | pre-commit T1 = tree; `-w6-b4-testpar.log` **47/0** |
| `6725bce` | B5 chip corner morphing | `9ee31ff` | pre-commit T1 = tree; `-w8-chips-testpar.log` **47/0** |
| `c62f869` | B6 tooltip + slider tests | `843c629` | pre-commit T1 = tree; `-w9-b6-testpar.log` **47/0** |
| `ef4691f` | B7 docs + visual matrix | `5e2874c` | pre-commit T1 = tree; `-w9-b7-testpar.log` **47/0** |
| `9e70317` | B8 motion-overview scheme doc | `93a6155` | pre-commit T1 = tree; `-w10-b8-testpar.log` **47/0** |
| B9 | States · Dragged correction + this acceptance record | `git rev-parse HEAD^{tree}` | pre-commit candidate T1 == committed tree; `-w11-b9-testpar.log` 47/0 |

`nsh check` prints nothing on success; the `*-check.log` files are 0 bytes by design and the
recorded exit codes were 0. Trees for W1–W5 were not re-derived here; their gate logs are the
predecessor's and are still on disk (counts above).

**B1 process deviation (not hidden):** `7c5e462` was created *before* its gate ran (the
"gate before commit" correction arrived mid-gate). Its exact tree then gated green (46/0), the
commit was not rewritten, and it is not claimed as pre-commit verified.

**Final visual matrix** (`tools/catalog-visual.mjs`, 24 captures incl. the chips corner-morph
step that presses the chip and requires the caption to read “selected”): exit 0,
`artifacts/catalog/manifest.json` `pass=true`, `gitDirty=false` (24/24).
Logs: `/tmp/nsh-md3e-catalog-visual.log`, `-rerun.log`, `-final2.log`.

## 3. The 25 baseline entries, gap by gap

| Entry | Baseline gap | Conclusion + evidence |
|---|---|---|
| divider | vertical | `divider.tsx:72` `orientation`; `divider.test.tsx:36` |
| snackbar | custom | `snackbar.tsx:422` `children`; `snackbar.test.tsx:137` |
| split-button | icon-only | optional `label` `split-button.tsx:132`; test `:245` |
| checkbox | rounded-strokes | `roundedStrokes`, `CHECKBOX_ROUNDED_STROKES` (`checkbox.tsx:142,233`); tests `:320,340,359` — **geometry UNVERIFIED** (androidx sample body not vendored) |
| tabs | custom-indicator | `tabs.tsx:206` slot; `tabs.test.tsx:284` |
| chips | filter-with-trailing-icon | `trailingIcon` + token rows; `chip.test.tsx:106,446` |
| chips | **corner-morphing** | **was missing** → §4 (`6725bce`) |
| text-fields | password / connected-fields | `SecureTextField` (masked + label-flipping toggle), `ConnectedTextFields` (shared Canvas outline); `text-field.test.tsx:117` |
| fab / extended-fab | animated / text-only / expand-collapse | implemented in `fab.tsx`/extended form; fixture + tests |
| dialogs / date-pickers | full-screen / date-input | full-screen dialog; `DatePickerInputDialog` (`date-picker.tsx`) |
| button-groups | custom-item / vertical | `button-group.tsx` slot + `orientation`; tests |
| icon-buttons | tinted / width×3 / 5 sizes | `button.tsx:457-492`; README row refreshed |
| loading-indicator | determinate / determinate-contained | `progress` + progressbar value (`loading-indicator.tsx:107-175`) |
| navigation-bar | short / short-with-horizontal-items | 64 dp short bar + `arrangement` + `iconPosition` (`navigation-bar.tsx:115-157`) |
| sliders | custom slots / track icons / centered / vertical | `thumb`/`track` slots, `insetIcon`, `centered`, `orientation`; **track icons split**: first-class `insetIcon` is the only pinned spec config, both-ends/at-thumb are caller compositions (no androidx `trackIcons` API) — disclosed in `expressive-matrix.md`; inset-icon test added in `c62f869` |
| tooltips | manual invocation / carets×5 | caret placements + `trigger:"controlled"` on both tooltips; controlled-rich test added in `c62f869` (mutation-checked) |
| lists | expansion / long-press mode change / swipe-to-dismiss | expansion + `onLongPress` (selection semantics = caller per pinned pattern) + SwipeToDismissBox port; **swipe reset while mid-drag disabled UNVERIFIED** |
| navigation-rail | dismissible-modal / responsive / bottom / horizontal | `5420993` + tokens |
| menus | cascading / scrollable / dropdowns / multi-autocomplete | `4944c21`: `Menu.submenu`/`scrollable`, `ExposedDropdown`, `AutocompleteField`, `MultiAutocompleteField` |
| shape library | 28 shapes | 35 shapes rendered (`c6c30d7`, `776c3c2`) |
| motion transitions | container transform / shared axis fwd+lateral / enter-exit / skeleton | `7c5e462` `transition.tsx`: `createPageTransition` (cancellation-safe), `createPresence`, `ContainerTransform`, `Skeleton`; 11 tests incl. stop/replay |
| app bars | adaptive actions / pinned / enter-always / medium+large flexible / two rows | `ed5085c`: measured overflow, `scrollBehavior`, `secondRow`, 112/136/120/152 heights |
| toolbars | floating overflow/scroll ×2 axes + docked ×6 | `3e11fa4`: measured overflow menu or scroll, new `docked-toolbar.tsx` (site-spec-only; Compose ships none) |
| time-pickers | dial / switchable / vibrant ×4 / uncontained | `f01cb1f`: `TimePicker` (24h two-ring, 12h AM/PM, tap+drag, auto hour→minute), `SwitchableTimePicker`, `TimeScroll`, vibrant/uncontained on every form; 28 tests + 8 captures |

## 4. The gap the queue missed: chips corner morphing (`6725bce`)

The hub is **silent** on morphing (one static 8 dp corner: `chips/specs.md:115,231,465,504,547`,
`guidelines.md:153`). AndroidX is not: `ChipShapes(shape, selectedShape, pressedShape = selectedShape)`
(`Chip.kt:4208-4221`), selectable variants only (`:734/:1009/:1302`), defaults
`UnselectedShape=CornerMedium` (12 dp) / `SelectedShape=CornerFull` (16 dp) / `PressedShape=CornerSmall`
(8 dp) (`ChipsTokens.kt:57-102`), precedence `pressed > selected > rest` (`:4268-4282`), animated via
`rememberAnimatedShape` on FastSpatial (`:3312`).

Implementation: opt-in `shapes?: ChipShapes` + `CHIP_SHAPES`, pure `chipShape` / `chipCornerRadius` /
`chipShapeMotion`, `borderRadius` in the nsh SHAPE transition (`nsh-core style.rs:2167-2169`,
`transition.rs:711-725,770-785`), `reduceMotion()` zeroes the duration, the hub's static 8 dp stays
the default so no earlier demo changed. Demo: filter + elevated filter + input chips with a caption
showing the resolved target radius. Tests: resolver 12/16/8, pressed-over-selected, custom ladder,
`full = height/2`, variant gating, transition metadata, real press 12→16→12 on a fixture and on the
catalog demo. Visual: `artifacts/catalog/1200-light-detail-chips-corner-morph.png`.

## 5. Spec sources used

- Pinned hub mirror `.agents/skills/material-3/references/md3-reference-hub/docs/**`
  (`components/{chips,time-pickers,app-bars,toolbars,sliders,lists,tooltips,menus,navigation-*}/`,
  `styles/{motion,shape,typography}/`, `foundations/interaction/selection.md`).
- Pinned AndroidX snapshot `references/androidx-material3/**`: `Chip.kt`, `ChipsTokens.kt`,
  `ShapeTokens.kt`, `Shapes.kt`, `internal/AnimatedShape.kt`, `TimePicker.kt`, `FloatingToolbar.kt`,
  `AppBar.kt`, `Slider.kt`, `Tooltip.kt`, `ListItem.kt`, `Menu.kt`, `ExposedDropdownMenu.kt`,
  `NavigationRail.kt`, `LoadingIndicator.kt`, `Button.kt`, `Checkbox.kt`.
- nsh mechanics from `.agents/skills/nsh-development/source-code/**` (`nsh-core style.rs`,
  `transition.rs`, `website/docs/animation.md`, `testing-and-trace.md`).

## 6. Evidence boundaries (do not over-read)

`nsh/test` reads text spans and frames reported through `onLayout`/callbacks; it cannot sample
in-flight interpolated styles or hold a finger down between down/up.

- Chip: the resolved ladder is proven, the **pressed 8 dp frame and mid-morph radius are visual-only**.
- Slider: the rendered 24 dp **name-icon** and its 6 dp inset are visual-only; the element
  inset-icon path is proven geometrically by a probe (`c62f869`).
- Checkbox rounded-strokes: the path constants reconstruct an unvendored androidx sample.
- Time picker: dial drags are driven by mouse/pan in tests; **native-scroll contention and
  cross-platform pixels UNVERIFIED**; no landscape/horizontal period selector; `TimeScroll` has no
  fling inertia.
- App bars: collapse is a phase flip (no continuous `heightOffset`, no fling/snap); `enterAlways`
  derives direction from a scalar offset.
- Docked toolbar: no Compose counterpart — 200 ms exit and FAB 8 dp gap are house projections;
  overflow capacity is measured (56 dp only as a pre-measurement fallback).
- Lists: swipe-to-dismiss reset after mid-drag disable cannot be stepped headlessly.
- Menus are wrapper-relative (not measured popups); overlays are in-tree.

## 7. Docs and visual matrix brought in line (`ef4691f`, `9e70317`, B9)

- `README.md`: removed both “no clock dial” claims; added `TimePicker`, `SwitchableTimePicker`,
  `TimeScroll`, `DockedToolbar`; refreshed the component table against source (IconButton, Slider,
  Chip, LoadingIndicator, Divider, TopAppBar, NavigationBar/Rail/Drawer, Tabs, Menu + dropdown
  family, Tooltip/RichTooltip, Dialog/BottomSheet/Snackbar, progressbar a11y, touch targets) and the
  honest limitations.
- `docs/catalog-rebuild.md`: every stale ✗ corrected (tooltips carets, lists segmented/expansion/
  long-press/swipe, app-bar flexible/two-rows, docked toolbars, menus, sliders vertical/centered,
  time pickers, motion transitions, **emphasized type**, **canonical layouts supporting pane/feed**,
  **States · Dragged**); remaining ✗ are whole-entry missing items only. Card's `dragged`
  state-layer token stays `notExposed` (`card.test.tsx:316-323`) — a Card-specific boundary, not a
  catalog gap.
- `docs/expressive-matrix.md`: chips corner-morph row, motion-transitions/MotionScheme row (global
  theme-level scheme switch still missing), Sliders track-icon composition split.
- `tools/catalog-visual.mjs`: four stale `partial` steps re-baselined to `ready` (buttons desktop +
  narrow, motion transitions, app bars) with the app-bars step now asserting the real
  `example-app-bars-adaptive-actions`/`demo-appbar-adaptive`, plus a chips corner-morph capture.
  No assertion was loosened: `ready` still requires zero `not-implemented*` elements.

## 8. Reproduce

```sh
nsh check                    # exit 0, silent on success
tools/test-par.sh            # 47 files / 681 tests / 0 failed (~75 s)
node tools/catalog-visual.mjs  # 24 captures, exit 0, manifest pass=true
git log --oneline 39089d8..HEAD
```

Per-commit gate logs: `/tmp/nsh-md3e-{wave1..wave4,commitA,commitB,w5-*,w6-b*,w8-chips,w9-b6,w9-b7,w10-b8,w11-b9}-{check,testpar}.log`.

## 9. Terminal state

- Implementation/verification agents all idle; the git owner (`a397058f`) performed every git write,
  serialized, and nothing was pushed.
- No Chrome/headless/catalog server left by the visual runs (each ended with `cleanup complete`); no
  extra git worktrees remain.
- Pre-existing processes from earlier sessions (not started by this run, left untouched):
  `nsh run --target web playground` (pid 91039) and `nsh dev playground` (pid 5755).
- Pending separate authorization: `git push`, any `nsh.json` version/build bump.
