# Token-stack rebuild — wave plan & progress

The 2026-10 rebuild architecture (CONVENTIONS.md top note) migrates every
component from class-based internals to the token-data stack:
**L1** `src/md3/tokens/<family>.json` (design data, sources cited) →
**L2** `src/md3/theme.ts` (resolution helpers; coordinator-owned) →
**L3** nsh press machinery + single ripple strategy (Android native /
ported `./ripple` ink elsewhere, no overlay children for interaction
states) → **L4** thin structured-style renderers (`button.tsx`'s `Button`
is the reference implementation).

**Status:** Button + ripple = accepted baseline (2026-10-30). Split-button /
button-group carry interim style-based state layers (bug fixes); their full
token-stack rebuild happens in their wave below. `IconButton` inside
`button.tsx` is legacy and rebuilds first.

## Rules

- One worker-fast agent per FILE CLUSTER; clusters never share files.
- `src/md3/theme.ts`, `docs/tokens.md`, this file: coordinator-only.
- Batch implementers never run `nsh`; exactly ONE verification-owner
  fast at a time runs `nsh check`/`nsh test` serially after a wave
  lands (see Handoff state — operating regime).
- APIs stay backward compatible unless the spec demands otherwise; new
  capabilities follow the Button precedents (icon `name | element` slots,
  `shape`-style config props).
- Per component: transcribe tokens (hub wins over androidx; deltas in
  `androidxDelta`), rebuild renderer, wire ripple strategy, extend the
  family's headless tests, report deviations. Showcase demo updates land
  with the wave when new states/props need them.
- Legacy `src/md3/tokens.ts` (ELEVATION/rippleColor) loses importers wave
  by wave; deleted in the final wave.

## Waves (order = MD3E_PLAN family order; Actions first)

| Wave | Agent | Files | Status |
|---|---|---|---|
| R1a | fast | `src/md3/button.tsx` (IconButton), `src/md3/tokens/icon-button.json`, `src/md3/button.test.tsx` | ✅ check + 20/20 targeted (2026-10-30) |
| R1b | fast | `src/md3/fab.tsx`, `src/md3/tokens/fab.json`, `src/md3/fab.test.tsx` (new) | ✅ check clean + 8/8 fab tests (2026-10-30) |
| R2a | fast | `src/md3/segmented-button.tsx`, `tokens/segmented-button.json`, `segmented-button.test.tsx` | ✅ check + 145/145 suite (2026-10-30) |
| R2b | fast | `src/md3/split-button.tsx` (full), `tokens/split-button.json`, `split-button.test.tsx` | ✅ check + 145/145 suite (2026-10-30) |
| R2c | fast | `src/md3/button-group.tsx` (full), `tokens/button-group.json`, `button-group.test.tsx` | ✅ check + 145/145 suite, geometry correction applied (2026-10-30) |
| R3a | fast | `src/md3/fab-menu.tsx`, `tokens/fab-menu.json`, `fab-menu.test.tsx` | ✅ check + 172/172 suite (2026-10-30; scroll-clip root cause fixed, alpha spring restored) |
| R3b | fast | `src/md3/floating-toolbar.tsx`, `tokens/floating-toolbar.json`, `floating-toolbar.test.tsx` | ✅ check + suite green (2026-10-30) |
| R3c | fast | `src/showcase/pages/buttons.tsx` demo consolidation (R1–R3 states) | ✅ check + suite green (2026-10-30) |
| R4a | fast | `src/md3/checkbox.tsx`, `tokens/checkbox.json`, `checkbox.test.tsx` (+ root `checkbox.demo.tsx`) | ✅ check + 12/12 (2026-10-30; coordinator wired the missing onPress + test-rule fixes) |
| R4b | fast | `src/md3/radio.tsx`, `tokens/radio.json`, `radio.test.tsx` (+ root `radio.demo.tsx`) | ✅ check + 11/11 (2026-10-30) |
| R4c | fast | `src/md3/switch.tsx`, `tokens/switch.json`, `switch.test.tsx` (+ root `switch.demo.tsx`) | ✅ check + 11/11 (2026-10-30; coordinator field-wise test fix + demo probe key) |
| R5a | fast | `src/md3/slider.tsx`, `tokens/slider.json`, `slider.test.tsx` (+ root `slider.demo.tsx`) | ✅ check + 11/11 slider + full suite **244/244** (2026-10-31; range-mode grab race fixed by fast e9430b43 per the coordinator's trace, androidx delta corrected in the JSON) |
| R5b | fast | `src/md3/card.tsx` + `src/md3/divider.tsx`, `tokens/card.json` (+divider rows), `card.test.tsx` | ✅ check + 11/11 (2026-10-30; surfaceVariant ruling applied) |
| R5c | fast | `src/md3/chip.tsx` + `src/md3/badge.tsx`, `tokens/chip.json` (+badge rows), `chip.test.tsx` | ✅ check + 16/16 (2026-10-30; coordinator string/TS fixes) |
| R6a | fast | `src/md3/progress.tsx`, `tokens/progress.json`, `progress.test.tsx` | ✅ check + full 270/270 + 4-probe ×2-scheme green (2026-10-31) |
| R6b | fast | `src/md3/loading-indicator.tsx`, `tokens/loading-indicator.json`, `loading-indicator.test.tsx` | ✅ check + full 270/270 + 4-probe ×2-scheme green (2026-10-31) |
| R7a | fast | `src/md3/text-field.tsx`, `tokens/text-field.json`, `text-field.test.tsx` | ✅ CLOSED 2026-10-31 (runtime visual + headless via R7c closure; 312/312 full) |
| R7b | fast | `src/md3/search-bar.tsx`, `tokens/search-bar.json`, `search-bar.test.tsx` | ✅ CLOSED 2026-10-31 (keep-focus ruling; inputs 46/46×2 re-verified) |
| R7c | fast | `src/md3/search-view.tsx`, `tokens/search-view.json`, `search-view.test.tsx` | ✅ CLOSED 2026-10-31 — 10 headless failures fixed by root-sibling demo rehost (fixture defect, no production change); R7 CLOSED in docs/records/verification-r7.md |
| R8a | fast | `src/md3/top-app-bar.tsx`, `tokens/top-app-bar.json`, `top-app-bar.test.tsx` | ✅ CLOSED 2026-10-31 (batch + verify: 347/347, nav probe 53/53×2) |
| R8b | fast | `src/md3/navigation-bar.tsx`, `tokens/navigation-bar.json`, `navigation-bar.test.tsx` | ✅ CLOSED 2026-10-31 (active label secondary; indicator center-expansion) |
| R8c | fast | `src/md3/navigation-rail.tsx` (+drawer shared rows), `tokens/navigation-rail.json`, `navigation-rail.test.tsx` | ✅ CLOSED 2026-10-31 (sharedDrawerMenuItem block for R9a; modal modalColor fix at verify) |
| R9a | fast | `src/md3/navigation-drawer.tsx` (full), `tokens/navigation-drawer.json`, `navigation-drawer.test.tsx` | ✅ CLOSED 2026-10-29 (standard/dismissible API shift; 384/384; probe-r9 44/44×2) |
| R9b | fast | `src/md3/tabs.tsx`, `tokens/tabs.json`, `tabs.test.tsx` | ✅ CLOSED 2026-10-29 (secondary active on-surface fix; sliding indicator) |
| R9c | fast | `src/md3/list.tsx`, `tokens/list.json`, `list.test.tsx` | ✅ CLOSED 2026-10-29 (API byte-compatible; shape ladder; R7 watch green) |
| R10a | fast | `src/md3/dialog.tsx`, `tokens/dialog.json`, `dialog.test.tsx` | ✅ CLOSED 2026-10-29 (418/418; probe-r10 34/34×2) |
| R10b | fast | `src/md3/bottom-sheet.tsx`, `tokens/bottom-sheet.json`, `bottom-sheet.test.tsx` | ✅ CLOSED 2026-10-29 (real drag dismiss/settle stable) |
| R10c | fast | `src/md3/snackbar.tsx` + `src/md3/snackbar-host.tsx`, `tokens/snackbar.json`, `snackbar.test.tsx` | ✅ CLOSED 2026-10-29 (actioned=indefinite default; live-region gap recorded) |
| R11a | fast | `src/md3/menu.tsx`, `tokens/menu.json`, `menu.test.tsx` | ✅ CLOSED 2026-10-29 (444/444; probe-r11 28/28×2; anchoring verified) |
| R11b | fast | `src/md3/tooltip.tsx` + `src/md3/rich-tooltip.tsx`, `tokens/tooltip.json`, `tooltip.test.tsx` | ✅ CLOSED 2026-10-29 (long-press CDP-proven; 3 real defects fixed at verify) |
| R12a | fast | `src/md3/date-picker.tsx`, `tokens/date-picker.json`, `date-picker.test.tsx`, `calendar.ts` (sole owner — untouched in the end) | ✅ CLOSED 2026-10-29 (docked 360×456 + modal 524 dialog; datePickerDayColors/datePickerColors; full 426/426; probe-r12 light 74+8 rotated / dark 81/81) |
| R12b | fast | `src/md3/date-range-picker.tsx`, `tokens/date-range-picker.json`, `date-range-picker.test.tsx` (calendar.ts read-only, zero overlap) | ✅ CLOSED 2026-10-29 (band→secondary-container; dateRangePickerColors; harness-only rotated FAILs re-verified green) |
| R12c | fast | `src/md3/time-picker.tsx`, `tokens/time-picker.json`, `time-picker.test.tsx`, `time.ts` (untouched) | ✅ CLOSED 2026-10-29 (96×72 filled fields + radio AM/PM selector; timeInputColors; dial set not-applied; editing machinery byte-identical) |
| R13 | fast | retire `src/md3/tokens.ts` + `src/md3/shape.ts` review, final `CONVENTIONS.md`/`index.ts` pass, showcase sweep | ✅ CLOSED 2026-10-29 (81665d5e; tokens.ts deleted zero-importer; shape.ts kept, deprecated built-ins retired with coverage mapping; CONVENTIONS 2 factual fixes; barrel 37/37 verified; sweep clean; check 0 + full 426/426 zero-delta) |

⏳ = in flight · 🔧 = landed, fix in flight · ✅ = landed + coordinator-verified (`nsh check` + tests green)

## Handoff state (living — update at every wave boundary; coordinator-only)

Session handoff protocol: this file (not chat history) is the source of
truth. A successor coordinator reads AGENTS.md + this file + docs/tokens.md,
verifies the tree state, and continues (nsh runs belong to the verification
owner, not the coordinator).

- **Coordinator (2026-10-29, current):** df6a8b48-a9ca-4d56-90e9-bfb401569d16
  (zcode GLM-5.3, serverId srv_5OqbfOYbFywY, workspace wks_5bf4656d6f69b43d;
  succeeded 13c28419 ← d0e04c73 ← f873f0c5 ← 6ce716ac ← 94df4b25; parent
  supervisor 60f03860). **Operating regime (supersedes earlier "coordinator
  runs nsh" text):** coordinator owns architecture, splitting, briefs,
  rulings, doc updates ONLY. Investigation / implementation / verification /
  commits go to worker-fast agents — per refreshed profiles (2026-10-29):
  zcode / account:bigmodel-team-coding-plan/GLM-5.3-Flash, modeId yolo,
  thinking high (the old pi zai glm-5.3-flashx model is RETIRED — do not
  spawn it). ≤3 concurrent, file-disjoint clusters. Exactly ONE
  verification owner at a time is the only agent running nsh, serially.
  Git owner: 707eeb98 (pi, healthy, reusable) OR a fresh worker-fast fast
  designated at commit time — serialized either way; short imperative
  subjects; NO push; commit at every verified milestone.
  **Cost/verification rules that BIND (parent rulings):** capture-once
  (ONE tee'd full run; extract failures via rg on that log; targeted
  file/--filter runs otherwise; NEVER a full re-run for grep; closing
  sequence = check green → targeted green → ONE final tee'd full);
  evidence reuse on frozen unchanged trees; rotate any fast past 200k
  context at a safe boundary (distilled /tmp summary + process cleanup +
  experiment restore first); perf claims must state WHAT was measured
  (wall-time delta ≠ JS budget ≠ frame/first-record cost); "platform
  unreachable" claims need real-interaction evidence (e.g. CDP
  press-hold-release with during-hold sampling) or primitive-level
  grounds — else record an explicit UNVERIFIED scope; walkthrough
  artifacts 01-06 are tracked evidence (restore to HEAD if pipelines
  overwrite; new captures under artifacts/<wave>-*).
- **CURRENT STATE (2026-10-29, coordinator 13c28419 at rotation):**
  R1–R13 ALL CLOSED + COMMITTED — the MD3E_PLAN token-stack migration
  is COMPLETE. Tree CLEAN at **43a050e** (ahead 14, never pushed).
  Session commits: 7682ffc R7 closure · 9940fdc geo plan · 18c3e1a
  geo-m1 · 6098451 geo-m2 · 5f52c55 R8 navigation · 46b2550 R9
  drawer/tabs/list · 1482b10 R10 dialog/sheet/snackbar · b019db4 R11
  menu/tooltips · 6f489b4 handoff refresh · 4a583c6 test-suite
  optimization · 8393be1 R12 pickers (35 files +4439/−634) · 43a050e
  R13 retirement/finalize (11 files +772/−267 incl. evidence; earlier:
  102835f checkpoint, 5a2cb81 skill snapshot). **Suite baseline
  426/426** (re-verified zero-delta at R13, 6m30s; /tmp/r13v-*.log +
  artifacts/r13-final/). Probe boards: smoke 6 · button 36 · actions
  55 · selection 74 · inputs 46 (re-verified ×2 at R12) · navigation
  53 · r9 44 · r10 34 · r11 28 · r12 light 74+8 rotated / dark 81
  (frozen-tree evidence reuse; R13 had zero consumer-visible
  production change). Evidence pointers: docs/tokens.md per-wave
  sections (R12/R13 carry the newest verifier engine findings that
  BIND successor briefs); docs/records/verification-r7.md;
  docs/expressive-geometry-plan.md §6; artifacts/geo-* · r7-notch-* ·
  r12-style/* · r13-final/.
- **In flight: NONE — coordinator rotation boundary (2026-10-29).**
  R13 committed **43a050e** via sole git owner 6c4a482e (pre-flight
  exact-match, explicit staging incl. the deletion, no push; then this
  handoff-refresh commit). R12 committed 8393be1 via the same owner.
  R13 CLOSED green (81665d5e, implementer+sole-nsh-owner): tokens.ts
  DELETED on a zero-importer repo-wide sweep; shape.ts KEPT (production
  importer loading-indicator) with audit-era deprecated built-ins
  retired under coverage mapping; CONVENTIONS.md 2 factual fixes;
  index.ts barrel verified 37/37 (comment-only change); showcase sweep
  clean; 900px overlay-host scope documented (backlog item 2).
  Verification: check exit 0 · targeted loading-indicator 11/11 · full
  **426/426 zero-delta** (6m30s; /tmp/r13v-*.log + artifacts/r13-final/
  = closing evidence; no probe board re-runs — removed exports had zero
  consumers, active tables byte-identical). The R13 milestone commit
  landed via 6c4a482e (idle/reused — NOT archived; one commit, no
  push); this handoff-refresh commit records the final SHA. R12 git
  history: 8393be1 via 6c4a482e. Fast roster:
  archived 7618fbc4/a39ef131/84d2161a (R12 implementers), fb9fcf1b
  (first R12 verifier, loop rotation); idle 1d081c3d (R12 verifier 2,
  small ctx), 81665d5e (R13a), 98519936 (test-perf), 707eeb98 (old pi
  git owner, healthy). Frozen probe processes alive for the successor:
  :8798 pid 25376, :8799 pid 25378, CDP :9222 pid 25380. Previous
  coordinator d0e04c73 formally exited. The user's nsh run/dev PIDs
  are not ours — never touch.
- **NEXT (successor coordinator — opened by parent 60f03860 at the
  13c28419 rotation; 13c28419 stops writing at this boundary):**
  1. Record the R13 commit SHA + final tree state (the handoff-refresh
     commit below carries it). 2. Backlog execution per the adjudicated
     list above — SMALL, evidence-first tasks only: item 1 (LINEAR
     hairline experiment, frozen probes alive) and item 2 decision
     (defer vs schedule) first; items 5–7 optional polish; item 8
     upstream-notes additions (word-box aria-label, Cmd+A) are cheap
     docs tasks. 3. Nothing in the backlog was auto-passed: R1–R13
     waves are CLOSED with evidence; the backlog items above remain
     OPEN with explicit owners/next tasks. Phase completion (R13a) ≠
     whole-task completion — the whole task ends when the parent and
     successor jointly confirm the final report.
- **Backlog execution COMPLETE (2026-10-29, coordinator df6a8b48 —
  supersedes the CURRENT STATE / NEXT blocks above):** HEAD **703e4fd**,
  tree clean, never pushed. Session stack: 1d4775d (docs staleness
  fixes + backlog rulings: expressive-matrix Button rows, upstream
  notes word-box/Cmd+A, overlay DEFERRED ruling) → 2216349 (linear
  hairline CLOSED CONFIRMED + FIXED: 6 width gates → globalAlpha,
  artifacts/linear-hairline/ evidence + re-runnable mechanism diagnostic
  probes (manual interpretation required), linear-gate-replay.demo.tsx
  carrier) → 703e4fd (containers captions:
  rotating wavy arc, official seven-shape morph). Verification on the
  final frozen tree (= 703e4fd): `nsh check` exit 0 · targeted
  progress 17/17 · full **426/426 exit 0** (6m31s,
  /tmp/linhair-full.log; docs-only 1d4775d rode the frozen ec424cd
  evidence per the docs-only precedent). Replication evidence
  boundary: component-level replay used a 14/14-verified copy of the
  production draw closures (production exports imported where
  possible; `linePositionNode` replaced by its exact value model) —
  mapping table + per-phase gate states in artifacts/linear-hairline/
  EVIDENCE.md layer 3; the replay probe is mechanism-level coverage,
  not a headless-suite claim. Fast roster at closure: 81665d5e
  ARCHIVED (213k rotation after HANDOFF-EXP3.md); idle 8dcd10ff
  (exp3+fix, sole nsh owner), 1d081c3d (docs/captions; owner of the
  R12 probe processes :8798/:8799/:9222 — cleanup at closure),
  6c4a482e (git owner, 4 session commits). Remaining backlog below is
  documented-only (deferred/framework-limited/awaiting demand) — no
  open work items in this session's scope.
- **Open issues / backlog (post-R13 adjudication by coordinator 13c28419;
  R13a evidence incorporated; nothing silently passed):**
  1. LINEAR indeterminate segmentWidth=0 web hairline — CLOSED
     CONFIRMED + FIXED (2026-10-29, fasts 81665d5e → 8dcd10ff at the
     213k-ctx rotation): engine-level controlled A/B (width gate → 0
     leaves a 1px full-strength hairline, 804 px bit-identical; alpha
     gate 0 px; same-frame lineWidth=0 assignment ignored, redrawn at
     the previous width) + component-level deterministic fixed-phase
     replay (12 phases × flat/wavy × width-vs-alpha, 599 leaked px
     confined to provably-closed gate intervals, 0 diff in open
     intervals, 14/14 replication mapping verified against
     progress.tsx). Fix: all six width gates → globalAlpha gates with
     post-stroke reset; evidence + a re-runnable mechanism diagnostic
     under artifacts/linear-hairline/ (execution commands + coverage
     boundary in EVIDENCE.md; manual interpretation required — NOT an
     automated regression gate; no wording-keyword pins).
  2. Overlay HOST layer not window-wide at 900px web — SCOPE NOW
     DOCUMENTED (R13a): scrim is parent-relative absolute
     (dialog.tsx:283); nsh has NO portal primitive; fix = app-root
     window-anchored host + hoisted state for UNANCHORED overlays
     (menus/tooltips are trigger-anchored, need coordinate translation).
     Coordinator ruling (df6a8b48, 2026-10-29): DEFERRED as
     architecture follow-up — out of token-migration scope, no new
     cross-library overlay refactor started. No minimal in-scope
     compat fix exists: any correctness fix rehosts overlay rendering
     at the app root (context + state hoisting across every overlay
     family) on a portal-like primitive nsh lacks; trigger-anchored
     menus/tooltips additionally need coordinate translation into the
     host space. DEFERRED ≠ fixed: phone-scope pixel evidence does
     not cover desktop window widths (>900px panes).
  3. switch.tsx:392 transitionProperty "width" silently dropped —
     engine limit; next switch touch.
  4. split-button.tsx stale header — RESOLVED at R13 (false positive:
     header documents the R11 menu integration accurately).
  5. R8b navigation-bar icon slots widen to name|element — polish
     item, NOT done at R13 (out of sweep scope); successor optional.
  6. API extensions transcribed-not-exposed (await user demand):
     IconButton 5-size/shape API; FAB 80dp medium + plain color styles;
     DateRangePickerDialog modal chrome (R12 transcribed-not-applied).
  7. Showcase/docs polish: expressive-matrix Button-row staleness;
     containers.tsx progress captions; expressive-geometry-plan §4.1
     historical wording (deliberately untouched).
  8. Framework gaps recorded (no action possible in-repo): headless
     spanStyle.backgroundColor; Android native-ripple device
     verification (needs real device); RTL mirroring; sys
     focus-indicator UNPUBLISHED; live-region/role gaps;
     switch width-transition; R12 word-box caption collapse (aria-label
     mirrors collapsed text — candidate for docs/nsh-upstream-
     proposals.md, successor small task); Cmd+A dead in packaged web
     input; time-dialog steppers wrap (recorded, expected).
  9. Conditional/documented (no action unless triggered):
     androidx.graphics.shapes vendoring (geo Option B); wavy-ring
     closed-loop fallback; deprecated-shape 90-vertex fallback.
- **Accepted baseline (do not reopen):** Button + ripple (user-accepted
  2026-10-30); R1–R11 closed waves per the table above; SCROLL-CLIP
  fixture rule; hub>androidx source hierarchy; 15% button-group
  expansion (real 14.8%, harness-verified); slider range-mode documented
  androidx divergence; SearchView demo root-sibling rehost (R7 closure).

## Verification evidence boundaries (coordinator rulings)

- Headless color probes bound to resolver outputs (`iconButtonColors()`, JSON data
  pins) verify the RESOLVER and data, not the real component nodes' rendered
  visuals (Canvas icons + View containers are unreadable by `spanStyle`). Icon
  visuals are pending the Actions showcase/CDP runtime verification wave (R3c).
- Android native-ripple appearance remains unverified on a real device (strategy
  engine-documented and code-gated; headless android branch renders + presses).
