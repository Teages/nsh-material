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
| R7c | fast | `src/md3/search-view.tsx`, `tokens/search-view.json`, `search-view.test.tsx` | ✅ CLOSED 2026-10-31 — 10 headless failures fixed by root-sibling demo rehost (fixture defect, no production change); R7 CLOSED in docs/verification-r7.md |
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
| R12a | fast | `src/md3/date-picker.tsx`, `tokens/date-picker.json`, `date-picker.test.tsx` | ⬜ |
| R12b | fast | `src/md3/date-range-picker.tsx`, `tokens/date-range-picker.json`, `date-range-picker.test.tsx` | ⬜ |
| R12c | fast | `src/md3/time-picker.tsx`, `tokens/time-picker.json`, `time-picker.test.tsx` | ⬜ |
| R13 | fast | retire `src/md3/tokens.ts` + `src/md3/shape.ts` review, final `CONVENTIONS.md`/`index.ts` pass, showcase sweep | ⬜ |

⏳ = in flight · 🔧 = landed, fix in flight · ✅ = landed + coordinator-verified (`nsh check` + tests green)

## Handoff state (living — update at every wave boundary; coordinator-only)

Session handoff protocol: this file (not chat history) is the source of
truth. A successor coordinator reads AGENTS.md + this file + docs/tokens.md,
verifies the tree state, and continues (nsh runs belong to the verification
owner, not the coordinator).

- **Coordinator (outgoing 2026-10-29):** d0e04c73-1998-4820-be51-ffaa1cf27228
  (serverId srv_5OqbfOYbFywY, workspace wks_5bf4656d6f69b43d; succeeded
  f873f0c5 ← 6ce716ac ← 94df4b25). Rotated out at the 200k context line
  per parent policy. **Operating regime (supersedes earlier "coordinator
  runs nsh" text):** coordinator owns architecture, splitting, briefs,
  rulings, doc updates ONLY. Investigation / implementation / verification /
  commits go to worker-fast agents (pi / zai-coding-cn/glm-5.3-flashx,
  thinking high), ≤3 concurrent, file-disjoint clusters. Exactly ONE
  verification owner at a time is the only agent running nsh, serially.
  ONE designated fast — 707eeb98 — is the sole Git owner (serialized;
  pre-flight exact-status + diff --check + staged-scope review; short
  imperative subjects; NO push; commit at every verified milestone).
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
- **CURRENT STATE (2026-10-29, handoff):** R1–R11 ALL CLOSED + COMMITTED;
  tree CLEAN at **b019db4** (ahead 10, never pushed). Session commits:
  7682ffc R7 closure · 9940fdc geo plan · 18c3e1a geo-m1 official shape
  set · 6098451 geo-m2 rotating wavy arc · 5f52c55 R8 navigation family ·
  46b2550 R9 drawer/tabs/list · 1482b10 R10 dialog/sheet/snackbar ·
  b019db4 R11 menu/tooltips (earlier: 102835f checkpoint, 5a2cb81 skill
  snapshot). Final suite **444/444**, check clean (PIPESTATUS exit 0);
  probe boards ×2 schemes all green: smoke 6 · button 36 · actions 55 ·
  selection 74 · inputs 46 · navigation 53 · r9 44 · r10 34 · r11 28.
  Evidence pointers: docs/tokens.md per-wave sections — R8/R9/R10/R11
  carry VERIFIER ENGINE FINDINGS that BIND future test/probe briefs;
  docs/verification-r7.md (R7 CLOSED); docs/expressive-geometry-plan.md
  §6 (geo rulings); artifacts/geo-m1-* · geo-m2-* · r7-notch-*;
  /tmp/r{7h,8v,9v,10v,11v}* logs + geom1/geom2 summaries (volatile).
- **In flight: NONE.** **URGENT INSERT (user priority, 2026-10-29):
  test-suite runtime optimization — DONE, committed separately:**
  444→403 tests, 8m00s→**6m17s** (−21.5%), open() 366→326; full
  mapping + method + remaining yield in
  docs/test-suite-optimization.md (new suite baseline = 403/403,
  ~6m17s). Implementer 98519936 (first zcode/GLM-5.3-Flash fast,
  build mode); R12 still NOT started. R11 implementers archived (e1fab698, 5bb07c33);
  verifier e493e4bc archived at handoff. Idle retainers with LARGE
  contexts (prefer fresh fasts; archive rather than reuse): 91801856
  (R7 fixer), f2089ceb (R7 verifier), 300112b4 (geo research). Sole Git
  owner for hire: 707eeb98 (healthy). No session-owned processes; the
  user's nsh run/dev PIDs are not ours — never touch.
- **NEXT (do NOT start — parent opens the successor coordinator on the
  worker profile):** R12 batch — R12a date-picker · R12b date-range-picker
  · R12c time-picker (3 parallel implementation fasts, no nsh, no
  showcase, no index/theme edits; grep the picker showcase host first;
  src/md3/calendar.ts is a SHARED helper — freeze or single-owner it) →
  ONE verification fast (capture-once; real picker-family probe coverage
  ×2 + 9-probe regression ×2) → commit. **Then R13 final wave:** retire
  src/md3/tokens.ts (7 importers retired across R10/R11 — verify ZERO
  remaining importers, then delete) + shape.ts review + final
  CONVENTIONS.md/index.ts pass + showcase/docs sweep + backlog rulings.
- **Open issues / backlog (verify scope at R13; nothing silent):**
  LINEAR indeterminate segmentWidth=0 web hairline — UNVERIFIED
  hypothesis (controlled alpha0-vs-width0 pixel comparison on a packaged
  build; confirmed → small fix + independent commit); overlay HOST layer
  not window-wide at 900px web (cosmetic, phone pixel-exact — R13 sweep);
  switch.tsx:392 transitionProperty "width" silently dropped (engine
  limit; next switch touch or R13); split-button.tsx stale header
  comment (inherits R11a menu rebuild); R8b navigation-bar icon slots
  may now widen to name|element (unblocked by R9a drawer — R13 polish);
  IconButton 5-size/shape API (transcribed not exposed); FAB 80dp
  medium + plain color styles (fab.json notExposed); expressive-matrix
  Button-row staleness; containers.tsx progress captions; headless
  spanStyle.backgroundColor does not populate (encoded-probe Text
  workaround stands); Android native-ripple device verification pending
  (all waves); RTL mirroring framework gap; sys focus-indicator values
  UNPUBLISHED (transcribed-not-applied); text-field/snackbar/tooltip
  live-region + role gaps (framework limits; androidx parity recorded);
  androidx.graphics.shapes vendoring conditional (geo Option B only);
  wavy-ring Option 1 closed-loop fallback documented if perf ever busts;
  deprecated-shape 90-vertex fallback documented (Cookie4Sided passed at
  72 — unused).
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
