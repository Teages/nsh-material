# Test-suite runtime optimization (2026-10-29)

One-session optimization milestone (user priority). Baseline 444 tests /
8m00s / 366 open() engine boots → final **403 tests (403 passed) /
6m17s / 326 open()** (−21.5% wall time, −9.2% tests, −10.9% boots).
`nsh check` exit 0; closing full run `/tmp/topt-final.log` = frozen-tree
evidence. Method (per parent rulings): every deletion/merge mapped to
retained coverage below — no blind count cuts, no skips, no timeout
changes, no production/demo/fixture/docs files touched; real waits were
NOT compressible via shorter props without touching forbidden fixtures.
Adjudicated deletions: "rapid loading toggles" = pure fixture
self-timing (strictly serial rounds; `loading` is a fully controlled
prop, `button.tsx` carries no timers/effects — the leaked-timer risk was
the fixture's own setTimeout) → kept deleted; "loading gate/release"
duplicate → `button.test.tsx:104` is strictly stronger (rejection +
release). Preserved (verified): all 19 date/time boundary tests,
escape-closes-only-topmost stacking, snackbar queue timing + unmount
silence, slider direction/keyboard/non-zero-min, tri-state recompute,
tooltip mid-show policy flips, progress geometry/clamp, loading-indicator
shape math, ≥1 theme-switch per family, every pure-function helper test.
Known remaining yield (successor backlog): `components.test.tsx` 35
tests/50s; `button.test.tsx` "variants" 12s (persistent-animation
settle caps); zero-yield wording pins in other families' data-pin tests.

## Coverage mapping (deletions → retained coverage)

# Test-suite runtime optimization — cut → retained-coverage map

Baseline: 444 tests / 8m00s wall / 366 `open()` (log: /tmp/topt-base.log).
Final: see bottom. Files touched: components.test.tsx, App.test.tsx,
src/md3/progress.test.tsx, src/md3/loading-indicator.test.tsx,
src/md3/button-group.test.tsx, src/md3/switch.test.tsx. No production/demo
files touched; nothing skipped; no timeout changed.

## components.test.tsx: 73 → 33 tests (40 deleted, all engine-boot duplicates)

| deleted test | retained in |
|---|---|
| filled button counts presses | button.test.tsx "variants: press works…" |
| presses during loading are gated, and work again after (5s timer) | button.test.tsx:104 "loading: not pressable while loading, released after it ends" (press REJECTED while loading + press counts after release — strictly stronger than the original's try/catch no-op probe; the 5s auto-restore was fixture-owned, not component contract) |
| rapid loading toggles leave the button pressable (10s) | COORDINATOR ADJUDICATION, item 3 verdict — pure fixture self-timing; kept deleted. Evidence: (a) the rounds were SERIAL — each cycle waited `Loading: no` (the fixture's 5s timer FIRING) before the next toggle, so no rapid show/hide ever overlapped and no race path was exercised; (b) Button's `loading` is a fully controlled prop (src/md3/button.tsx has no setTimeout/useEffect/state — gate is `onPress={props.loading ? undefined : props.onPress}` at :241), so no stale callback or residual state can live in the component under any flip cadence; (c) the "leaked timer" the test's comment worried about was the fixture's own setTimeout (fixture.tsx, a FORBIDDEN file) — the assert only ever read the fixture's own `Saved/Loading` captions; (d) the real component contract (gate + release + post-release pressability) is pinned by button.test.tsx:104 via explicit toggles |
| mount/unmount smoke: churning loading subtree (7.4s) | INTENTIONAL WASTE CUT: the test's own header states it "does not and cannot assert" resource release and only proves "the app keeps working"; overlay remount churn is exercised throughout the suite (dialog/search-view/snackbar-host open-close cycles) |
| icon button toggles its selected state | button.test.tsx:216 "icon button toggle: press flips selected…" |
| checkbox reports its checked state | checkbox.test.tsx:54 "toggle cycle" |
| tri-state parent selects all when pressed while mixed | checkbox.test.tsx:63 "mixed: pressing the indeterminate parent selects all" |
| switch reports its on state | switch.test.tsx:59 "toggle cycle" |
| segmented button selects one segment | segmented-button.test.tsx:46 "single-select" |
| text field echoes typed text | text-field.test.tsx:61 "typing: the field echoes…" |
| slider seeks to a tap | slider.test.tsx:82 "a center tap seeks 50 with EXACTLY one" |
| slider drag follows the finger and rounds to the step | slider.test.tsx:82 (clamp-drag follows) + :106 (step-grid rounding on grant/moves, both edges) |
| slider stays on the step grid when max is off it | slider.test.tsx:106 "min 0 / max 10 / step 3… never the off-grid max" (same clampStep path) |
| disabled slider takes no press and no drag | slider.test.tsx:138 "disabled: rejects presses… value freezes" |
| radio group selects another option | radio.test.tsx:50 "selection cycle" |
| chip delete removes without pressing the chip | chip.test.tsx:93 "input chip delete: ✕ fires onDelete WITHOUT onPress" |
| disabled button and switch take no presses | button.test.tsx:97 + switch.test.tsx:84 |
| dialog confirm keeps the scrim out; a scrim tap dismisses | dialog.test.tsx:41 (actions report+close) + :59 (scrim tap walks onDismiss; card swallows presses) |
| snackbar auto-dismisses and reopens | snackbar.test.tsx:83 "a numeric duration auto-dismisses… reopens cleanly" |
| menu opens, selects an item and closes | menu.test.tsx:51 "an enabled item reports and closes" |
| bottom sheet opens and an item press closes it | bottom-sheet.test.tsx:33 |
| connected button group selects one action | button-group.test.tsx:60 (incl. re-press re-fires) |
| split button fires the action and picks from its menu (8.6s) | split-button.test.tsx:187 "menu: action press, open, select closes + reports, toggle closes" |
| snackbar host shows the first queued entry, then the second | snackbar.test.tsx:152 "host: the first entry shows…" |
| escape closes the dialog | dialog.test.tsx:59 (Escape → onDismiss) |
| escape closes the bottom sheet | bottom-sheet.test.tsx:47 |
| escape closes the menu | menu.test.tsx:71 |
| escape closes the modal drawer | navigation-drawer.test.tsx:53 |
| escape closes the form dialog while its text field holds the focus | dialog.test.tsx:81 "Escape fires while a form field holds the focus" |
| modal drawer selects an item and stays open; selection persists after close | navigation-drawer.test.tsx:32 (item reports; selection does NOT close; colors follow) + :53 (Escape closes); post-close persistence is caller-owned state |
| tabs and secondary tabs select on press | tabs.test.tsx:47 (primary press) + :77 (secondary press at L88) |
| a rich tooltip with an action stays open until dismissed | tooltip.test.tsx:133 + :90 (action fires exactly once and dismisses) |
| escape hides the persistent rich tooltip | tooltip.test.tsx:152 "escape hides… binding unbinds on hide" |
| a plain rich tooltip hides on a wrapper tap and auto-hides | tooltip.test.tsx:72 + :168 (explicitly timed rich tooltip: wrapper tap + auto-hide) |
| adding an action mid-show makes the rich tooltip persistent | tooltip.test.tsx:210 (same title, same fixture behavior) |

KEPT in components.test.tsx (33): all 19 date/time boundary tests (invalid
values, year rollover, min/max tighten + clamp, range machine, time buffers,
12h face, disabled inputs, dialog draft/commit), snackbar host timing +
action-once + clear/unmount silence (4), escape closes ONLY the topmost of
two stacked dialogs (1), slider non-zero-min + gesture direction ×2 +
keyboard ×3 (6), tri-state child-driven recompute (1), tooltip mid-show
policy flips ×2 (add covered by family; remove + explicit-autoHideMs unique).
Keep-list from the coordinator fully honored.

## App.test.tsx: 7 → 5

| deleted/merged | retained in |
|---|---|
| "a category card opens its page and back returns home" (id:category-buttons) | "every category page opens from home…" — same card is iteration 1 of the loop |
| "the bottom bar opens the theme page" | MERGED into "the search bar live-filters…": nav-inputs already proves the bar, then nav-theme → Color roles → back appended |

## progress.test.tsx (3 compressed in place, count unchanged)

value cycle: 5 caption steps → 1 dynamic step (100→0 wrap is demo-owned
state; numeric clamp policy stays in the pure `clamp policy` test).
mode flips / wavy modes: flip-back halves dropped — one flip per form still
proves the live remount. Progress geometry + invalid-value handling keep
their dedicated pure-helper tests (untouched).

## loading-indicator.test.tsx (2 compressed in place)

footprint cycle: 5 size steps → 1 (out-of-range steps only ever echoed the
REQUESTED size — the caption never read layout; the 24–240 clamp stays
pinned in the geometry JSON data test). variant flip: flip-back dropped.
No production pure clamp function is exported (checked), so no new
pure-function assert was possible.

## Category (c): JSON wording/description asserts

| change | reason |
|---|---|
| button-group.test.tsx "expansion mechanism (R4d root cause pinned)" DELETED | asserted only widthMultiplier `status` wording; passes even if the component regresses. Real pin = segmentGrow pure-function test (kept) |
| switch.test.tsx "data pins: motion…" TRIMMED | kept the consumed `applied` values (fastSpatial, 1.75, SPRING_FAST_EFFECTS, ripple/UNBOUNDED); dropped `source` wording + legacy + notExposed wording pins |

Not swept beyond the two briefing-named files (other families have similar
legacy/notExposed wording pins) — recorded as intentionally left: sync
0ms tests, no wall-time yield; one-session scope.

## Results

| metric | baseline (/tmp/topt-base.log) | final (/tmp/topt-final.log) | delta |
|---|---|---|---|
| tests | 444 (444 passed) | 403 (403 passed, 0 failed) | −41 (−9.2%) |
| end-to-end wall | 8m00s | 6m17s | −1m43s (−21.5%) |
| CPU (user) | 282.3s | 219.4s | −62.9s |
| `open()` engine boots | 366 | 326 | −40 (−10.9%) |

Per-cut file deltas:
- components.test.tsx: 73 → 35 tests, 125.0s → 50.2s (−74.8s), 73 → 35 opens
- progress.test.tsx: 17 → 17 tests (compressed), 50.0s → 34.0s (−16.0s)
- loading-indicator.test.tsx: 11 → 11 tests (compressed), 34.0s → 24.0s (−10.0s)
- App.test.tsx: 7 → 5 tests, 16.0s → 14.9s (−1.1s), 7 → 5 opens
- button-group.test.tsx: 15 → 14 tests (0ms sync wording-pin delete)
- switch.test.tsx: 11 → 11 tests (trimmed in place, 0ms)

Both runs GREEN; `nsh check` exit 0 after all edits; final run is the
frozen-tree evidence (no edits after it). Kept intact per coordinator
preserve list: all date/time boundaries, Escape top-layer stacking,
snackbar queue timing/clear/unmount silence, slider gesture direction +
keyboard + non-zero-min, tooltip mid-show policy flips, progress geometry
+ clamp policy, loading-indicator shape math, ≥1 theme-switch test per
family, every pure-function/geometry helper test.
