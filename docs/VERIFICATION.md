# Delivery verification record

How the MD3 Expressive library + showcase app was verified for delivery:
the command battery, what the 80-test suite covers (and deliberately does
not), where the visual evidence comes from, and framework issues discovered
along the way. Reproduce the visual battery with `tools/cdp-smoke.mjs`
(see `tools/README.md`).

## (a) Final command battery

Run all four from the repo root, in this order, and record each exit code.
**Pipefail note:** if you pipe any command (e.g. `nsh test 2>&1 | tee run.log`),
first `set -o pipefail` — otherwise the recorded exit code is the pipe's last
command (e.g. `tee`), not nsh's, and a failing step would look green.

| Command | Purpose | Exit code / result |
|---|---|---|
| `nsh check` | TypeScript type check over `**/*.ts,tsx` | 0 |
| `nsh test` | headless suite — `App.test.tsx` + `components.test.tsx` (80 tests) | 0 — 80 passed, 0 failed (1m 30s) |
| `nsh build` | bundle + compile to QuickJS bytecode | 0 — 198.5 KB js / 704.8 KB bytecode |
| `nsh package App.tsx --target web` | produce `.nsh/out/nsh-md3e` for the CDP smoke | 0 — 13.2 MB site |

Recorded from the last TS-affecting change; subsequent edits were docs-only
(.md). An independent verification run is appended below when available.

Visual smoke on the packaged build (requires the static server and Chrome
setup from `tools/README.md`):

```sh
node tools/cdp-smoke.mjs              # light
SCHEME=dark node tools/cdp-smoke.mjs  # dark
```

Exit 0 = all six steps passed; screenshots land in `artifacts/`.

## (b) Test coverage summary

80 tests: 73 in `components.test.tsx` (driving `fixture.tsx`, which mounts
the components **through the public barrel**) + 7 in `App.test.tsx`
(shell/showcase smoke). Per component family:

| Family | Covered by tests | Not covered by tests |
|---|---|---|
| Foundation | `Icon` rendered everywhere as fixture chrome (no dedicated behavioral test) | icon glyph geometry; `motion` presets only as animation config, never as timing asserts |
| Buttons | filled-button press counting; `loading` gating (3 tests incl. rapid toggles); disabled gating; `IconButton` toggle; `SegmentedButton`; `ConnectedButtonGroup`; `SplitButton` (action + menu) | `Fab`/`FAB` and `FabMenu` (showcase + CDP smoke only) |
| Selection | `Checkbox` state + tri-state parent (select-all/mixed, 3 tests); `Switch`; `RadioGroup`; `Slider` — tap seek, drag follow + step rounding, off-grid max, non-zero min, disabled, vertical-drag rejection, horizontal-intent capture (7 tests) | standalone `Radio` (exercised via `RadioGroup` only) |
| Containers | `Chip` input delete (no chip press leak) | `Card`, `Badge`, `LinearProgress`, `CircularProgress`, `WavyLinearProgress`, `CircularWavyProgress`, `LoadingIndicator`, `ContainedLoadingIndicator`, `Divider` — presence via showcase + CDP smoke only |
| Inputs | `TextField` echo; `SearchView` type/clear/submit/escape/back-arrow (3); `DatePicker` invalid values, month rollover, min clamp, boundary inertness (4); `DateRangePicker` completion across month/year, same-day clear, min/max endpoint blocking, external re-anchor (5); `TimeInput`/`TimePickerDialog` minuteStep, 12h gating, out-of-range confirm gating, half-filled draft, external reseed, disabled, invalid dismissal (8) | `SearchBar` standalone (driven via the App search test) |
| Navigation & lists | `Tabs` press + keyboard (4); `NavigationDrawer` modal select/persist (1); `List`/`ListItem` as fixture substrate | `FloatingToolbar` (showcase only); `TopAppBar`/`NavigationBar`/`NavigationRail` driven indirectly by the 7 App shell tests (`nav-*`/`rail-*` destinations) |
| Overlays | `Dialog` confirm/scrim-tap/Escape/stacked top-most (4); Escape closes bottom sheet, menu, modal drawer, search view, rich tooltip (5 more); `BottomSheet` item press; `Menu` open/select/close; `Snackbar` auto-dismiss/reopen (2); `SnackbarHost` queue/timer/action/unmount (5); `RichTooltip` persistent/escape/wrapper-tap/auto-hide/action-mutations (6) | — |
| Shell/App | home grid, category card open/back, bottom-bar → theme page, every category open/back, live search filter, narrow↔wide chrome swap, wide-from-start rail (7) | actual pixel layout of the adaptive chrome |

**Not covered anywhere (accepted gaps):**

- **Native pixel rendering** — macOS screen capture is blocked by TCC
  (`screencapture` fails with "could not create image from display"), so no
  native-frame screenshots exist; native correctness rests on the tests above
  plus the web visual evidence (see (c)).
- **Screen-reader behavior** — roles, `accessibilityState` and labels are set
  and some are asserted as props, but nothing drives an actual assistive-tech
  announcement path.
- **Drag inertia** — slider drag tests verify follow/step behavior, not fling
  momentum or rubber-banding.
- **RTL** — no right-to-left layout pass was run; mirroring behavior is unknown.

## (c) Evidence boundary

**Web (Chrome CDP) screenshots are the visual evidence base.** Pages were
verified in an emulated 390×844 viewport (`Emulation.setEmulatedMedia` for
appearance) with strict testID-scoped caption reads and viewport-bounds
asserts. Coverage differs by page and appearance, so it is stated as a
per-page × appearance matrix rather than a blanket claim:

| Page / view | Light | Dark |
|---|---|---|
| Home | saved (final build) | verified in earlier round (pre-final-fix build); not re-captured |
| Buttons | saved (final build) | saved (final build) |
| Selection | saved (final build) | saved (final build) |
| Overlays — dialog open + Escape-closed states | saved, both states (final build) | saved, both states (final build) |
| Containers | saved (final build) | saved (final build) |
| Inputs — incl. TimePicker dialog open + DateRange selection | viewed only (earlier rounds, some pre-final-fix builds) | not captured |
| Navigation — incl. drawer open/selected, vertical toolbar | viewed only (earlier rounds, some pre-final-fix builds) | not captured |
| Lists | viewed only (earlier rounds) | not captured |
| Theme | viewed only (earlier rounds) | not captured |
| Motion | viewed only (earlier rounds) | not captured |

Reading the matrix plainly:

- **Both-appearance saved screenshots** (`artifacts/`, smoke tool, final
  build): Home, Buttons, Selection, Overlays (dialog open + Escape-closed
  states), Containers — 5 pages (6 view-states counting Overlays' two) ×
  light+dark = 12 shots.
- **Light only, viewed in earlier rounds** (some against pre-final-fix
  builds, not re-saved post-final-fix): Inputs — including TimePicker dialog
  open and DateRange selection — Navigation — including drawer open/selected
  and vertical toolbar — Lists, Theme, Motion.
- **Dark beyond the smoke 5:** Home was verified in an earlier round against
  a pre-final-fix build; the remaining dark views were **not** saved after
  the final fixes.
- **Native macOS is verified as launch + process + clean logs only.** The app
  was launched on the native (AppKit) host and its startup/runtime logs
  reviewed; pixel verification is blocked by TCC (`screencapture` fails with
  "could not create image from display"), so no native screenshots exist.
  Do not claim native pixel correctness — the claim is: boots, renders, logs
  clean, all 80 headless tests pass against the same source.

Summary: every category page has been rendered and interaction-verified at
least once in light; dark coverage is complete for the 5 smoke views;
remaining dark views not re-captured after the final fixes.

The consolidated, rerunnable smoke is `tools/cdp-smoke.mjs`; its six
screenshots per scheme land in `artifacts/`.

## (d) Known framework issues (documented, local only)

Observed against the nsh toolchain vendored in this checkout (skill-pinned
v0.3.0). Recorded so future work avoids the traps; nothing here is filed
upstream.

1. **`keymap.rs` `edits_text` catch-all vs `.d.ts` doc contradiction.** The
   native keymap treats editing keys with a catch-all that contradicts the
   TypeScript declaration file's documentation of which keys reach text
   inputs; Escape handling was verified empirically (dispatch a real
   Escape `Input.dispatchKeyEvent` down/up, VK 27) rather than from the docs.
2. **Custom `fontSize` `[size, px]` tuples → `size × lineHeight` view heights
   on web.** Defining type-scale entries as tuples makes the web renderer size
   text views to `fontSize × lineHeight`, inflating row heights. Size text
   through the provided `text-md-*` classes and avoid bespoke tuples.
3. **CSS grid classes are no-ops.** The layout engine is flex-only;
   `grid`/`grid-cols-*` classes compile but do nothing. Use
   `flex-row`/`flex-col` with gap/wrap.
4. **Text-color `/N` opacity modifier unsupported.** `text-md-on-surface/60`
   doesn't work — express text alpha with `opacity-*` classes instead
   (e.g. `text-md-on-surface opacity-38`). Background/container tokens do
   support `/N`.
5. **Absolutely-positioned children measure against the anchor width.**
   Overlay panels (menus, tooltips) laid out with `absolute` size themselves
   against the anchor's width; a panel that needs its own intrinsic width
   must be given a fixed width (`w-64` etc.), not left to auto-size.

## Appendix: README component-row audit (barrel check)

Checked every public export of `src/md3/index.ts` (48 names / 36 components)
for a README Components-table row and a showcase demo usage
(`src/showcase/pages/*`). The intermediate audit found three exports without
README rows; all three rows have since been added — **result: closed, no
remaining gaps.**

- **`DatePicker`, `DatePickerDialog`** — rows added to the README Inputs
  table, directly after `DateRangePicker` (previously only name-dropped in
  prose inside the `DateRangePicker` / `TimePickerDialog` rows).
- **`FloatingToolbar`** — row added to the Navigation & lists table, directly
  after `NavigationDrawer` (previously exported and demoed on the Navigation
  page without a row).

All 48 barrel exports now have both a README row and a showcase demo. Not
gaps from the start: `Fab` is demoed via its `FAB` alias; standalone `Radio`
is demoed via `RadioGroup`.

## Independent verification (appended by reviewer)

**Verified independently by the review supervisor, 2026-10-27 ~22:44Z (2026-10-28 ~06:44 Asia/Hong_Kong):**

| Command | Exit | Result |
|---|---|---|
| `nsh check` | 0 | clean |
| `nsh test` | 0 | 80 passed, 0 failed (1m 43s) — log: `/tmp/md3e-supervisor-test.log` |
| `nsh build` | 0 | 369.2 KB js / 1.1 MB bytecode |

Pixel spot-checks on the saved artifacts: Home (light), Containers (dark), and the post-fix Date picker / Time picker / Rich tooltip renders — reviewed and accepted. Known limitations (native pixel capture blocked by TCC; remaining fast-follow components) acknowledged.

**Joint confirmation: the current delivery is accepted as complete.** No further component expansion within this engagement window.
