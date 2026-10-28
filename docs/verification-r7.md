# R7 verification round — verification owner (2026-10-28, FINAL)

## CLOSING VERIFICATION on the fixer tree (HEAD 102835f + demo rehost) — VERDICT: R7 CLOSED

Scope of this pass: only the changed runtime surface was re-verified;
per the evidence-reuse ruling (parent, 2026-10-31) the green check +
full-suite results on THIS tree are REUSED, not re-run.

- Headless (reused, this tree): `nsh check` clean (/tmp/r7h-check2.log);
  full suite ONCE **312/312, 0 failed** (/tmp/r7h-full.log) — the fixer
  (91801856) closed all 10 search-view headless failures.
- `nsh package App.tsx --target web` — OK, 13.7 MB (/tmp/r7i-package.log).
  Fresh :8799 server (PID 47382) + dedicated headless Chrome :9222
  (/tmp/r7-verify-profile, PID 47386); both killed at the end; 8799/9222
  verified released; the user's nsh run/dev processes untouched.
- probe-inputs-style.mjs on the REHOSTED demo (SearchView surfaces as
  root siblings per the fixture.tsx:783 overlay precedent, static fs
  results rows, identical testIDs/props): **light 46/46 PASS**
  (/tmp/r7i-inputs-light.log), **dark 46/46 PASS**
  (/tmp/r7i-inputs-dark.log) — §7 SearchView flows (open, focus, typed
  echo, clear, Escape exit, reopen with preserved query, back closes,
  docked scrim-close, divided style) all green on the new host. No probe
  edits this round.
- Carried provenance: button/actions/selection/smoke probes (36+55+74+6
  per scheme) and the 10 canvas-notch screenshots ride the checkpoint
  round — text-field.tsx / search-bar.tsx / search-view.tsx sources are
  unchanged since, so those results stand.

Root cause of the closed headless failures (3 lines): the demo's
press-batch synchronously mounted the SearchView surface including its
Each→ListItem result list deep inside a clipped Scroll host, blowing the
headless engine's 2000 ms per-call JS budget so the commit was discarded
(the surface never showed). Fix: rehost the surfaces as ROOT SIBLINGS
(overlay precedent fixture.tsx:783) with static fs result rows — no
production component change. No assertions were weakened; the two stale
data pins were re-pointed to the current data.

**R7 CLOSED.**

---

## Closing round (pre-fix, aborted by budget throws) — BLOCKED record
## CLOSING ROUND (search-view.demo Button triggers + memoized ActionTarget) — VERDICT: BLOCKED

Protocol: check clean → full test ONCE → STOP on failure (no iteration,
per directive). Log: /tmp/r7c-test-full.log.

- `nsh check` — CLEAN (/tmp/r7c-check.log).
- Full `nsh test` ONCE — **312 tests: 302 passed, 10 failed**. The 10
  headless search-view failures PERSIST with a NEW symptom — no longer a
  5 s "showing never happened" timeout but a hard throw:

  8/10 fail with `the app threw: the script was interrupted: a call into
  JS exceeded its budget of 2000 ms`, interrupt stack:

  ```
  Error: interrupted
      at <anonymous> (native)
      at bindProp (native)
      at <anonymous> (src/md3/list.tsx:77:5)
      at ListItem (src/md3/list.tsx:121:11)
      at component (native)
      at <anonymous> (search-view.demo.tsx:108:19)
      at <anonymous> (native)
      at each (native)
      at get children (search-view.demo.tsx:106:25)
      at <anonymous> (src/md3/list.tsx:47:8)
  ```

  i.e. the demo's Each→ListItem result-list mount exceeds the headless
  JS budget in list.tsx bindProp — the render got SLOWER than the
  pre-Button-trigger build (which timed out waiting instead of throwing).
  Failing: closed-renders / submit-stays-open / back-closes /
  escape-closes / results-press / divided-style (2.4–2.7 s each) + the
  docked/trailing/platform trio at 6.5 s.

  The 10th (data pins, search-view.test.tsx:393) fails on a data read:
  `expected null to contain "fastEffects"` — the pinned row now resolves
  null (motion row moved/renamed in the demo/component rework).

- STOP per directive: no package, no probes, no defer-enter iteration.
  The packaged-build side still stood as of the previous round (inputs
  46/46 ×2 incl. all SearchView flows) — the defect is confined to the
  headless path (demo list mount budget) + one stale data pin.
- No processes started this round; ports were clear; nothing to clean.

**R7 BLOCKED on R7c**: (1) search-view.demo.tsx result-list mount blows
the headless 2000 ms JS budget (list.tsx:77 bindProp under Each —
pending the coordinator's defer-enter/one-commit-after-mount ruling);
(2) search-view.test.tsx:393 data pin reads null where "fastEffects" is
expected. Everything else (check, the other 302 tests, packaged-build
probe board incl. §7 flows) is green as of the previous round.

---

## Previous final round (pre-closing) — ROUND PASS record
## VERDICT: RUNTIME VISUAL PASS — OVERALL VERIFICATION NOT CLOSED (packaged-build probe/visual/screenshot board fully green; 10 headless search-view suite failures unresolved, routed to R7c; full-suite 302/312. No half-green total PASS.)

Final protocol run on the post-fix tree (per-corner keys, notch pin,
search-bar keep-focus ruling, SearchView mount rebuild). Logs:
/tmp/r7f-*.log. Artifacts: artifacts/r7-notch-*.png (10).

## Environment & pipeline

1. Held PIDs 4245/5197 killed first; 8799/9222 verified released before
   starting.
2. `nsh check` — CLEAN (/tmp/r7f-check.log).
3. Full `nsh test` ONCE — **312 tests: 302 passed, 10 failed**
   (/tmp/r7f-test-full.log). All 10 failures are in
   src/md3/search-view.test.tsx (R7c f9e9d0ec) with ONE root cause: the
   demo's "Open fs" trigger press never opens the surface —
   `` `id:fs` showing never happened in 5000 ms; on screen: ["fs open:no",
   ... ] `` (all demo controls render). The earlier text-field notch pin
   (68≠60) is FIXED. ROUTED to R7c, not retried.
4. `nsh package App.tsx --target web` — OK 13.7 MB
   (/tmp/r7f-package.log). Fresh http.server :8799 (PID 46415) +
   dedicated headless Chrome :9222 (/tmp/r7-verify-profile, PID 46590).
   Both KILLED at the end; ports verified released; no system nsh
   processes touched.

## Five probes, light + dark (packaged build)

| Probe | Light | Dark |
|---|---|---|
| probe-button-style.mjs | **36/36 PASS** | **36/36 PASS** |
| probe-actions-style.mjs | **55/55 PASS** | **55/55 PASS** |
| probe-selection-style.mjs | **74/74 PASS** | **74/74 PASS** |
| cdp-smoke.mjs | **6/6 steps PASS** | **6/6 steps PASS** |
| probe-inputs-style.mjs | **46/46 PASS** | **46/46 PASS** |

The inputs probe's 46/46×2 closes both routed items from the frozen
round: F1/F2 per-corner asserts now pass (the renamed
`borderTopLeftRadius`-family keys render), and the clear-keeps-focus
assert passes per the R7b ruling (`onChange("")` + input.focus() — the
affordance clears the query and KEEPS the field focused; the probe now
asserts exactly that).

SearchView flows (addendum item 2) are covered by inputs-style §7 on the
packaged build, both schemes: trigger opens, embedded input focuses,
typed query echoes, clear empties + affordance unmounts, real Escape
key unmounts (exit animation settles), reopen remounts with the
caller-owned query preserved, back affordance closes — plus the docked
scrim-close and divided-style asserts in the probe body. No separate
SearchView demo asserts were needed beyond §7; the showcase surface
exists (demo-searchview-open trigger).

## Probe-file changes this round (measurement fixes, documented in-code)

tools/probe-inputs-style.mjs (frozen round, kept):
(a) label color read from the per-character SPAN leaf, not the wrapper
DIV; (b) margin morph measured as the bar's inset from the parent
content box + width growth (the web engine consumes margin into the
absolute frame — computed marginLeft is always 0px); (c) input
value/color read from the native <input> inside the testid wrapper;
(d) blur via a real click into another field's input (mousedown on a
non-focusable caption cannot move focus on web — browser rule);
(e) focused-with-pointer-inside bar expects the hover pre-blend.
Screenshot driver: /tmp/r7-notch-shots.mjs (two run-script bugs fixed
inline before any evidence was collected; not repo files).

## Canvas-notch SCREENSHOT pass (addendum item 1) — 10/10 PASS

All shots: bounds-checked in the 390×844 viewport before capture, clip =
field canvas + straddle/supporting margins, deviceScaleFactor 2. Files:
artifacts/r7-notch-{rest,focus,populated,error,disabled}-{light,dark}.png.

Per-shot conclusions (visual inspection, both schemes):

- **rest**: continuous 1dp outline-variant stroke, extra-small (4dp)
  corners, placeholder inside, label idle/hidden — no notch at rest is
  the correct idle anatomy. Canvas clearly drawn. ✓ light + dark
- **focus** (empty, real click): stroke visibly thicker (3dp) and
  primary-colored; label floated INTO the top border with a clean notch
  gap exactly where the label sits, ~4dp clearance each side; the stroke
  never crosses or underlaps the label text; caret visible; no reflow.
  ✓ light + dark
- **populated** (typed R7a, blurred): stroke back to 1dp
  outline-variant; label STAYS floated with its notch; input text
  inside; supporting text below. ✓ light + dark
- **error**: continuous 1dp error-colored outline (label idle → no
  notch — correct), lock leading icon + placeholder inside, error
  supporting text below in the error color (dark scheme shows the dark
  error tone). Canvas present. ✓ light + dark
- **disabled**: outlined disabled demo, populated ("EU-West") so the
  38%-alpha label stays floated WITH its notch; outline at the faint
  12% row still clearly traceable (not blank); content @38%. ✓ light +
  dark

No state shows a blank/missing canvas, occlusion, or a stroke crossing
the label. DOM-unreadable canvas content (stroke color/width/gap) is
here evidenced by screenshot; the probe's DOM-level asserts (canvas
mounted, full-bleed, no-reflow) complement it.

## Open routed items (not mine)

- **R7c (f9e9d0ec)**: headless src/md3/search-view.test.tsx — 10 tests
  fail, single root cause: the "Open fs" trigger press never opens the
  surface in the headless harness (`fs open:no` persists; demo controls
  all render). Persists across the mount rebuild. NOTE: the SAME flow
  passes on the packaged web build (probe §7, real CDP clicks) in both
  schemes — the defect is specific to the headless harness path
  (open-signal never flips there), which should narrow the owner's
  search.
- **R7a/R7b**: per-corner keys and notch pin now verified fixed on the
  packaged build (46/46 ×2).

## VERDICT: RUNTIME VISUAL PASS (see header — overall NOT closed while headless failures stand)
