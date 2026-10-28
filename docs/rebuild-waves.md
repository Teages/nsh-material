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
- Agents never run `nsh` commands (shared `.nsh/`); the coordinator runs
  `nsh check` + `nsh test` serially after each wave lands.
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
truth. A successor coordinator reads AGENTS.md + MD3E_PLAN.md + this file
+ docs/tokens.md, verifies with `nsh check` + `nsh test`, and continues.

- **Coordinator (current):** d0e04c73-1998-4820-be51-ffaa1cf27228
  (Paseo serverId srv_5OqbfOYbFywY, workspace wks_5bf4656d6f69b43d;
  successor of f873f0c5 ← 6ce716ac ← 94df4b25). **Role discipline (parent ruling,
  2026-10-31):** the coordinator owns architecture, task splitting,
  briefs, interface/source rulings, wave sequencing, and result review —
  it does NOT debug hands-on. Investigation, repros, fixes, test
  execution, and CDP probe work go to worker-fast agents (pi /
  zai-coding-cn/glm-5.3-flashx, thinking high), ≤3 concurrent,
  file-disjoint ownership. **nsh serialization:** exactly ONE
  designated fast is the verification owner at any time — the only
  agent authorized to run nsh commands and the probes, serially. Fast
  reports stay summary-level; debug logs live in files, never in
  coordinator context.
- **CURRENT STATE (2026-10-31, coordinator d0e04c73):** R1–R7 ALL
  CLOSED. R7 final: check clean + full 312/312 (headless fixed via demo
  fixture rehost — root-sibling surfaces per fixture.tsx:783 precedent;
  the press-batch synchronous mount inside the deep clipped Scroll host
  exceeded the 2000 ms budget and the engine discarded the commit);
  package 13.7 MB; inputs probe 46/46 ×2 re-verified on the rehosted
  demo; R7 CLOSED verdict + root cause in docs/verification-r7.md.
  From this session on: commit at every verified milestone per
  AGENTS.md Git (checkpoint 102835f carried the open failures,
  user-authorized). NEXT: 707eeb98 commits the R7 milestone →
  expressive-geometry wave m1/m2 per docs/expressive-geometry-plan.md
  §6 (sole owner, two verified milestones) → R8 per the table.
- **R7 headless closure — ROOT CAUSE FIXED (2026-10-31, 91801856):**
  check clean + FULL SUITE 312/312 (was 302/312). Root cause (fixture
  defect, class a): the demo hosted its SearchView surfaces in a clipped
  Box deep inside the Scroll; the press-open mount ran synchronously
  inside the press-batch signal write and blew the 2000 ms JS budget →
  engine discarded the commit. Surfaces rehosted as root siblings
  (fixture.tsx:783 overlay precedent; identical testIDs/captions/props)
  → 10 failures become 850–1900 ms passes. E1–E3 falsified query state
  / divided header / props as drivers; dv stale pin re-pointed id:dv →
  id:dv-bar (R7c anatomy). No production code touched; no assertions
  weakened. Logs /tmp/r7h-. **CLOSING ROUND DONE (f2089ceb, same
  tree, evidence-reuse ruling):** package OK 13.7 MB; inputs probe
  46/46 light + 46/46 dark on the rehosted demo; R7 CLOSED section
  appended to docs/verification-r7.md; ports/profiles cleaned.
  91801856 idle for follow-ups; f9e9d0ec archived (context limit).
  **geo-m1 DONE (0a724f9f, 2026-10-31):** check clean + full **313/313**
  (+1 geometry test); 7 shapes deterministic-verified vs an independent
  reference (maxDev ≤ 0.0093; Cookie4Sided passes at 72 — no 90
  fallback); plateau/ramp/hold ≈ 650/474/176 ms verified over 2 cycles.
  Perf claim is bounded: headless demo-open wall-time delta +12 ms
  median-of-5 (2002→2014 ms, 72v vs 24v) — coarse outer signal only,
  NOT a JS-budget/first-record/per-frame measurement.
  Deviations documented in JSON (rotation accumulator +630°/cycle,
  1 JS tick/4550 ms; spring overshoot ≤9.48% next-shape lean).
  Summary /tmp/geom1-summary.md; logs /tmp/geom1-*. **COMMITTED:
  18c3e1a** (0a724f9f archived after handback). **IN FLIGHT: geo-m2 —
  8b286383 (NEW clean fast, sole owner + sole nsh owner): progress.tsx
  wavy Option 2 + progress.json debt retirement per plan §3/§6-6 →
  check + full (baseline 313/313) + perf vs closed loop + deterministic
  screenshots (artifacts/geo-m2-wavy-*) + probe regression → commit via
  707eeb98.** Milestones committed 2026-10-31: 7682ffc (R7 closure),
  9940fdc (geo plan), 18c3e1a (geo m1). **geo-m2 DONE (8b286383,
  2026-10-31):** check clean + full **315/315** (+2 pins); cdp-smoke
  6/6 ×2; rotating wavy arc proven by per-frame angular profiles
  (extent 35°↔318°, rotation, FFT ≈10 cyc/turn); engine finding:
  lineWidth=0 gate web-unsafe → globalAlpha gate (JSON engineFinding).
  NEW BACKLOG (UNVERIFIED hypothesis — not a proven bug): the LINEAR
  indeterminate's segmentWidth=0 trick may expose the same web
  hairline (m2 engineFinding analog; no pixel evidence yet). OWNER/
  WAVE: after R8 verification, in a progress touch-up mini-task —
  controlled alpha0-vs-width0 actual-pixel comparison on the packaged
  web build; if confirmed, small fix + verify + independent commit.
  Do not interrupt R8 for it. Perf labeled per ruling
  (wall-time −1 ms, not per-frame). Summary /tmp/geom2-summary.md.
  **geo wave COMPLETE (2026-10-31):** m2 committed **6098451**;
  8b286383 archived after handback. Committed set: 7682ffc, 9940fdc,
  18c3e1a, 6098451 (ahead 6, no push). **IN FLIGHT: R8 batch — 3
  parallel implementation fasts, NO nsh, NO showcase/index/theme
  edits** (navigation.tsx is shared): R8a 0a9e7072 (top-app-bar trio),
  R8b f992402e (navigation-bar trio), R8c f3376556 (navigation-rail
  trio + sharedWithDrawer rows for R9a). Each writes /tmp/r8x-notes.
  WHEN ALL THREE HAND BACK: dispatch ONE verification fast (sole nsh
  owner): integrate notes (incl. any theme-role/index export needs
  escalated to coordinator), run check + full suite serially, fix
  integration-level defects only, apply navigation.tsx demo deltas as
  sole owner, package + probe regression, then 707eeb98 commits the
  R8 milestone. **R8 IMPLEMENTATION HANDBACK COMPLETE (2026-10-31;
  all three reports in, no nsh run by any of them):** R8a 0a9e7072
  (top-app-bar: large-FLEXIBLE ruling, subtitle additive, no press
  host; scrollValue poll-timer headless risk), R8b f992402e
  (navigation-bar: active label secondary spec-driven, indicator
  center-expansion motion, icon-slot widening deferred to R9a for
  drawer compile), R8c f3376556 (navigation-rail: variant/width/
  alignment additive; ENGINE finding: native transitions have no
  width -> scaleX+fade indicator; sharedDrawerMenuItem block for R9a).
  Root <family>.demo.tsx fixtures accepted (repo convention).
  NEW BACKLOG (latent, pre-existing): switch.tsx:392
  transitionProperty "width" silently dropped (same engine limit) —
  next switch touch/R13, verify + independent commit.
  **R8 CLOSED + COMMITTED 5f52c55 (2026-10-31):** check clean,
  full **347/347** (+32), nav probe 53/53 ×2, regression board exact
  ×2; modal railColor defect fixed at verify; engine findings recorded
  in tokens.md R8 (BIND R9+ briefs). R8 fasts archived (0a9e7072,
  f992402e, f3376556, 935774c3). **R9 PAUSED ON PROVIDER 429
  (2026-10-28 20:29Z):** all three fasts hit the glm-5.3-flashx 5h
  usage cap mid-implementation (ctx 135k/158k/139k preserved;
  updateCount 93/110/97 — near-handback depth; R9a 98aae384 drawer /
  R9b 297e33a5 tabs / R9c 5207cb88 list). Partial work of all three
  clusters sits in the tree (components M + tests/tokens/demos ??;
  resume includes an audit pass for mid-edit breakpoints). Stated
  reset: 2026-10-29 04:43:17 provider time. RESUME PLAN (option A,
  parent pending): hourly heartbeat r9-quota-retry resumes ONE agent
  at a time ('audit partials -> complete only missing -> hand back');
  parent may authorize an alternate profile (B/C) instead. **R9
  IMPLEMENTATION HANDBACK COMPLETE (2026-10-29, post-quota resume;
  r9-quota-retry heartbeat deleted; implementers archived 98aae384 /
  297e33a5 / 5207cb88):** R9a drawer (sharedDrawerMenuItem absorbed;
  inactive.pressed applied-as-written; API shift standard/dismissible/
  open-default-true; icons widened; MUST-FIX navigation.tsx ~L537
  variant change), R9b tabs (secondary active on-surface legacy fix;
  sliding indicator via per-tab onLayout; divider added), R9c list
  (API byte-compatible; shape ladder; selected secondary-container;
  lean mounts). **IN FLIGHT: R9 verification owner a866cbfa (sole
  nsh):** integrate -> check -> targeted green -> ONE tee'd full
  (CRITICAL WATCH: search-view R7 budget at List mounts) -> showcase
  deltas (navigation.tsx MUST-FIX + lists.tsx) -> R9-family probe
  coverage x2 (drawer variants/scrim/escape, tabs indicator motion,
  list layouts) + 6-probe regression x2 -> /tmp/r9v-summary.md ->
  707eeb98 commits after coordinator review. **R9 CLOSED + COMMITTED
  46b2550 (2026-10-29; verifier a866cbfa archived).** Committed set
  now: 7682ffc, 9940fdc, 18c3e1a, 6098451, 5f52c55, 46b2550 (ahead 8,
  no push). **IN FLIGHT: R10 batch — 3 parallel implementation
  fasts, NO nsh, NO showcase (overlays.tsx shared) /index/theme
  edits:** R10a b21f3bca (dialog trio; reuses R9a overlay patterns),
  R10b 93c68d6e (bottom-sheet trio; drag physics recorded honestly),
  R10c 1c178cfd (snackbar+host + snackbar.json; live-region gap =
  whyNotExposed precedent). Each writes /tmp/r10{a,b,c}-notes.md.
  After all three hand back: ONE verification fast (sole nsh;
  capture-once): integrate -> check -> targeted green -> ONE tee'd
  full -> showcase deltas (overlays.tsx etc.) as sole owner ->
  real R10-family probe coverage (dialog scrim/escape/actions,
  sheet handle/detents, snackbar queue/action/duration) ×2 +
  7-probe regression ×2 -> 707eeb98 commits. **R10 IMPLEMENTATION
  HANDBACK COMPLETE (2026-10-29; implementers archived b21f3bca /
  93c68d6e / 1c178cfd):** R10a dialog (hub 45 rows; full-screen
  not-applied; byte-compatible superset), R10b bottom-sheet (handle
  full-alpha visual change; honest detents; inert-handle fix), R10c
  snackbar+host (inverse-primary action layers; actioned=indefinite
  default; Escape; live-region gap recorded). Wave retired FOUR
  tokens.ts importers. MUST-UPDATE: overlays.tsx snackbar captions
  (indefinite default). **IN FLIGHT: R10 verification owner
  acfc382f (sole nsh, capture-once):** integrate -> check -> ONE
  tee'd full -> overlays.tsx updates -> R10-family probe ×2 +
  7-probe regression ×2 -> /tmp/r10v-summary.md -> 707eeb98 commits.
  **R10 CLOSED + COMMITTED 1482b10 (2026-10-29; verifier acfc382f
  archived).** **IN FLIGHT: R11 batch — 2 parallel implementation
  fasts, NO nsh, NO showcase (overlays.tsx/buttons.tsx shared), NO
  split-button.tsx (own interim menu, R13):** R11a e1fab698 (menu
  trio; anchor semantics honest), R11b 5bb07c33 (tooltip +
  rich-tooltip + tooltip.json trio; timing semantics; a11y gap per
  snackbar precedent). Notes /tmp/r11{a,b}-notes.md. After handback:
  ONE verification fast (sole nsh, capture-once): integrate -> check
  -> ONE tee'd full -> showcase deltas -> R11-family probe ×2 (menu
  open/item/dismiss/outside-press, tooltip timing/reveal, rich
  slots/persistence) + 8-probe regression ×2 -> 707eeb98 commits.
  **R11 IMPLEMENTATION HANDBACK COMPLETE (2026-10-29; implementers
  archived e1fab698 / 5bb07c33):** R11a menu (baseline 26 rows;
  Expressive family capture-once applied:false; selected=
  secondary-container; engine limits recorded), R11b tooltip+rich
  (rich palette inverse->surface-container spec-forced; transient
  1500ms; NEW hover reveal per hub; caret not exposed; a11y gap =
  androidx parity b/496338253). Wave retired THREE tokens.ts
  importers. **IN FLIGHT: R11 verification owner e493e4bc (sole nsh,
  capture-once):** integrate -> check -> ONE tee'd full ->
  overlays.tsx polish -> R11-family probe ×2 (menu anchor/dismiss,
  tooltip hover/linger/rich persistence) + 8-probe regression ×2 ->
  /tmp/r11v-summary.md -> 707eeb98 commits.
  R9a 98aae384 (navigation-drawer trio; consumes R8c
  sharedDrawerMenuItem; rules the flagged inactive.pressed hub
  inconsistency; accepts name|element icons), R9b 297e33a5 (tabs trio;
  primary/secondary, indicator motion), R9c 5207cb88 (list trio;
  List/ListItem API byte-compatible — R7 search-view fixtures depend;
  lean per-bind mounts). Each writes /tmp/r9{a,b,c}-notes.md. WHEN ALL
  THREE HAND BACK: ONE verification fast (sole nsh; capture-once
  ruling): integrate -> check -> targeted green -> ONE tee'd full ->
  showcase deltas (navigation.tsx drawer section + lists.tsx) as sole
  owner -> real R9-family probe coverage (drawer variants/scrim/a11y,
  tabs indicator motion/variants, list layouts) ×2 + regression
  board ×2 -> 707eeb98 commits. **Verification-evidence
  reuse (parent ruling, 2026-10-31):** on an unchanged tree with
  complete logs, later owners (closing verifier, commit owner) REUSE
  the green check/full-suite results — re-run only what changed or
  lacks evidence (closing round = package + inputs §7 ×2 only);
  commit owner additionally runs `git diff --check` + scope review
  before committing. (2) Expressive-geometry
  research — 300112b4: drafts docs/expressive-geometry-plan.md; NO nsh,
  NO src edits — DONE 2026-10-31: plan accepted, all 7 open questions
  ruled in docs/expressive-geometry-plan.md §6 (Option A committed;
  material-shapes.json shared L1; ramp+plateau motion; wavy Option 2
  approved as milestone m2 of the SAME sole-owner wave, after m1 commit). Git owner for the next milestone commit: 707eeb98
  (serialized, after closing verification green). R7 history + full fix
  ledger: docs/verification-r7.md.

- **Sequencing from here:** resolve the 10 open headless failures (see CURRENT STATE) → R7 closing verification (full suite 312/312 + package + inputs §7 ×2) →
  expressive-geometry infrastructure wave (shape.ts RoundedPolygon
  support for loading-indicator's 7-shape set + wavy-ring topology
  revisit; sole owner, no concurrent component edits, full suite +
  probe visual regression) → R8–R12 per the table → R13 (retire
  tokens.ts, shape review, final docs/showcase sweep incl.
  containers.tsx progress captions) → Android native-ripple device
  verification (pending, all waves).
- **Durable rulings from closed waves (bind future briefs):**
  - SCROLL-CLIP: headless `shown()` clips a vertical Scroll's content
    above the scroll content origin — fixtures with upward-opening
    overlays need a top spacer (≥184dp; fab-menu precedent). "Headless
    springs never resolve" is DISPROVED — never cite it.
  - Slider: claim-time nearest grab, exact tie → slot 0 held, slot-order
    reports, crossing allowed — deliberate divergence from androidx
    (which clamps — thumbs never cross; tie → right thumb), recorded as
    rangeAndroidxDelta in slider.json.
  - surfaceVariant: md-surface-variant role exists (light #e7e0ec /
    dark #49454f); card disabled-filled applies surfaceVariant@0.38.
  - Test discipline: role() in test code is unthemed even with a
    fixture open (values ride probes only); resolver emits 8-digit hex;
    matcher surface = .nsh/types/nsh/test.d.ts (NO toBeCloseTo —
    epsilon via expect(Math.abs(a-b) <= eps).toBe(true)); field-wise
    toBe over toMatchObject; an unwired onPress yields false-pass
    disabled tests (checkbox precedent — verify positive control
    before testing disabled).
  - VERIFICATION-COST (parent ruling, 2026-10-31 — put in EVERY
    verification brief): capture-once — the authoritative full run is
    logged ONCE via tee; all failure-name/detail extraction via rg on
    THAT log; missing detail -> ONE targeted file/--filter run, NEVER
    a full-suite re-run for grep; closing sequence = check green ->
    targeted green -> exactly ONE final tee'd full run. Cost pattern
    observed and stopped in R8-verify (3 full runs for grep).
  - Token data: hub wins over androidx; divergences in androidxDelta
    with evidence; deprecated sets transcribed-not-applied; verbatim
    hub quotes live in `source` fields, our reasoning in
    whyNotExposed.
- **Open issues / backlog:** expressive-geometry track (shape.ts
  RoundedPolygon cubic-corner support — loading-indicator's official
  7-shape set — plus wavy-ring indeterminate topology revisit): ONE
  infrastructure wave after R7, before R13; containers.tsx
  progress-section captions track the R6a spec deltas at the R13 sweep;
  RTL mirroring: framework gap (no direction signal; upstream nsh);
  IconButton size/shape API extension (data transcribed, not exposed —
  hub 5-size ladder); hub 80dp medium FAB forms + plain color styles
  (fab.json notExposed); headless spanStyle.backgroundColor does not
  populate (container colors asserted as encoded probe Text colors,
  resolver-level only); Android native-ripple device verification
  pending (all waves); md.sys.color.shadow role ruled out (boxShadow
  strings bake it); sys focus-indicator (secondary) thickness/offset
  values UNPUBLISHED by the hub — search-bar rows transcribed-not-
  applied, revisit when a source publishes them. Text-field a11y gap
  (R7a): no alert/live-region channel for defaultErrorSemantics
  (error rides supportingText) — revisit if the nsh framework grows
  the primitive. (The former "no border-notch primitive" gap was
  SUPERSEDED 2026-10-31 by the Canvas segmented-path notch
  implementation.)
- **Accepted baseline (do not reopen):** Button + ripple (user-accepted
  2026-10-30); split-button/button-group interim state-layer fixes
  (superseded by R2b/R2c rebuilds, bug semantics preserved).

## Verification evidence boundaries (coordinator rulings)

- Headless color probes bound to resolver outputs (`iconButtonColors()`, JSON data
  pins) verify the RESOLVER and data, not the real component nodes' rendered
  visuals (Canvas icons + View containers are unreadable by `spanStyle`). Icon
  visuals are pending the Actions showcase/CDP runtime verification wave (R3c).
- Android native-ripple appearance remains unverified on a real device (strategy
  engine-documented and code-gated; headless android branch renders + presses).
