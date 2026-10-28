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
| R7a | fast | `src/md3/text-field.tsx`, `tokens/text-field.json`, `text-field.test.tsx` | 🔧 landed + runtime-verified (packaged 46/46×2, notch shots 10/10); headless suite pending R7c closure |
| R7b | fast | `src/md3/search-bar.tsx`, `tokens/search-bar.json`, `search-bar.test.tsx` | 🔧 landed + runtime-verified (keep-focus ruling applied); headless suite pending R7c closure |
| R7c | fast | `src/md3/search-view.tsx`, `tokens/search-view.json`, `search-view.test.tsx` | 🔧 landed + runtime-verified (§7 flows 46/46×2); **10 headless failures OPEN** — see CURRENT STATE |
| R8a | fast | `src/md3/top-app-bar.tsx`, `tokens/top-app-bar.json`, `top-app-bar.test.tsx` | ⬜ |
| R8b | fast | `src/md3/navigation-bar.tsx`, `tokens/navigation-bar.json`, `navigation-bar.test.tsx` | ⬜ |
| R8c | fast | `src/md3/navigation-rail.tsx` (+drawer shared rows), `tokens/navigation-rail.json`, `navigation-rail.test.tsx` | ⬜ |
| R9a | fast | `src/md3/navigation-drawer.tsx` (full), `tokens/navigation-drawer.json`, `navigation-drawer.test.tsx` | ⬜ |
| R9b | fast | `src/md3/tabs.tsx`, `tokens/tabs.json`, `tabs.test.tsx` | ⬜ |
| R9c | fast | `src/md3/list.tsx`, `tokens/list.json`, `list.test.tsx` | ⬜ |
| R10a | fast | `src/md3/dialog.tsx`, `tokens/dialog.json`, `dialog.test.tsx` | ⬜ |
| R10b | fast | `src/md3/bottom-sheet.tsx`, `tokens/bottom-sheet.json`, `bottom-sheet.test.tsx` | ⬜ |
| R10c | fast | `src/md3/snackbar.tsx` + `src/md3/snackbar-host.tsx`, `tokens/snackbar.json`, `snackbar.test.tsx` | ⬜ |
| R11a | fast | `src/md3/menu.tsx`, `tokens/menu.json`, `menu.test.tsx` | ⬜ |
| R11b | fast | `src/md3/tooltip.tsx` + `src/md3/rich-tooltip.tsx`, `tokens/tooltip.json`, `tooltip.test.tsx` | ⬜ |
| R12a | fast | `src/md3/date-picker.tsx`, `tokens/date-picker.json`, `date-picker.test.tsx` | ⬜ |
| R12b | fast | `src/md3/date-range-picker.tsx`, `tokens/date-range-picker.json`, `date-range-picker.test.tsx` | ⬜ |
| R12c | fast | `src/md3/time-picker.tsx`, `tokens/time-picker.json`, `time-picker.test.tsx` | ⬜ |
| R13 | fast | retire `src/md3/tokens.ts` + `src/md3/shape.ts` review, final `CONVENTIONS.md`/`index.ts` pass, showcase sweep | ⬜ |

⏳ = in flight · 🔧 = landed, fix in flight · ✅ = landed + coordinator-verified (`nsh check` + tests green)

## Handoff state (living — update at every wave boundary; coordinator-only)

Session handoff protocol: this file (not chat history) is the source of
truth. A successor coordinator reads AGENTS.md + MD3E_PLAN.md + this file
+ docs/tokens.md, verifies with `nsh check` + `nsh test`, and continues.

- **Coordinator (current):** f873f0c5-9156-43eb-80f7-e3e0f73032d8
  (Paseo serverId srv_5OqbfOYbFywY, workspace wks_5bf4656d6f69b43d;
  successor of 6ce716ac ← 94df4b25). **Role discipline (parent ruling,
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
- **CURRENT STATE (2026-10-31, session handoff):** R1–R6 CLOSED (check
  clean, 270/270 at R6). **COMMIT CHECKPOINT (2026-10-31):** the R1–R7
  landed work + reference-skill swap are committed as a checkpoint with
  the 10 search-view failures still open (user-authorized); from the
  NEXT session on, commit at every verified milestone per AGENTS.md Git.
  **R7 = RUNTIME VISUAL PASS, HEADLESS NOT
  CLOSED** (verdict wording per parent ruling — no half-green PASS):
  packaged-build board fully green — five probes light+dark (button
  36/36, actions 55/55, selection 74/74, smoke 6/6, inputs 46/46),
  canvas-notch screenshots 10/10 visually confirmed
  (artifacts/r7-notch-*), per-corner + clear-keeps-focus verified.
  Full suite **302/312 — 10 search-view.test.tsx failures OPEN**:
  8 hard-throw "JS budget 2000 ms exceeded" at the DEMO's
  Each→ListItem result-list mount (search-view.demo.tsx:106-108 →
  list.tsx:47/:77/:121; the demo is a TEST FIXTURE — shrinking its
  result data is legitimate fixture engineering, NOT the forbidden
  test-env-specific production behavior of CONVENTIONS ruling 5);
  1 stale data pin (search-view.test.tsx:393 expects "fastEffects",
  resolves null after the motion rework); failing set + timings in
  docs/verification-r7.md (closing section). Two fix attempts
  already landed (createMotion/play mount rebuild; Button triggers +
  memoized ActionTarget binds + overflow:hidden) — do NOT repeat
  them; the packaged-build flows pass throughout. SUCCESSOR NEXT
  STEPS: (1) fast fixes the stale pin + investigates the demo
  list-mount budget (fixture data reduction first; engine-level
  Each/ListItem bind-cost evidence only if that is insufficient);
  the GENERAL defer-enter option stays available but requires
  minimal engine repro/mount-event evidence + real-platform
  first-frame verification (ruling 5); (2) closing verification:
  check → full suite (312/312 target) → package → inputs §7 ×2;
  (3) then the expressive-geometry wave, then R8 per the table.
- **In flight: NONE** (2026-10-31 session handoff — all fasts idle,
  no session-owned processes; the closing round ran clean with no
  servers/Chrome left up). R7 history + full fix ledger:
  docs/verification-r7.md.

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
