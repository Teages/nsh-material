---

# TRUE STATE at stand-down (worker agent, 2026-10-28)

Steps run this round, in order (evidence: /tmp/r6-*.log,
artifacts/expansion-6b1e778e-notes.md):

| Step | Result |
|---|---|
| nsh check (pre-fix state) | ✗ 14 TS errors — ALL in R6a/R6b files (routed; owners fixed them) |
| nsh test full (pre-fix state) | 270 tests: 269 passed, 1 failed — the 1 = R6a progress.test.tsx data-pin string drift ("expected … to contain \"sample configuration\"" at progress.test.tsx:329); ROUTED, not mine, not fixed |
| Targeted: progress / loading-indicator / button-group | 14/15 (R6a drift) / 10/10 / 15/15 |
| nsh check (after MY call-site fix) | clean |
| Targeted button-group after fix | 15/15 |
| nsh package App.tsx --target web | OK (13.6 MB) |
| probe-button-style LIGHT (post-fix) | **36/36 PASS — §10 +15% quantitative assert PASSES: rest 108.0 → held 124.0 (+16.0 = 14.8% vs token 15%, ±2.5px tolerance), neighbors −8.0 each, total conserved 322→322, release to 108** |
| probe-button-style DARK | ABORTED mid-run (stand-down) — never completed |
| probe-actions-style / probe-selection-style / cdp-smoke | NEVER RUN this round |
| Full nsh test after MY call-site fix | NOT RE-RUN (only check + button-group targeted) |

Root cause of the §10 failure chain (measured, evidence in
artifacts/expansion-6b1e778e-notes.md): the shell's per-row call
`segmentGrow(count, pressed() === o().id ? index() : null, index())` could
only ever activate the PRESSED branch — the neighbor compression branch
(`1 − ratio/(count−1)`) was unreachable, so runtime weights were
(1.15, 1, 1) ≈ +9.3% instead of (1.15, 0.925, 0.925) = +15%. FIXED in
src/md3/button-group.tsx (shared `pressedIndex` computed passed by every
row); the packaged build then measured +16.0 of 108 (14.8%, within the
assert's tolerance of the 15% token) in the one scheme that ran.

NOTE for the next agent: the component fix + probe pass are real but
INCOMPLETE verification — dark scheme, probe-actions/selection/smoke, and
a post-fix full nsh test have not run. Token file is at formal values
(percent 15, ratio 0.15, springDamping 0.9, springDurationMs 250 —
verified in file).

Processes: dedicated http.server (:8799, PID 2132→child 2134) and headless
Chrome (:9222, PID 2138, --user-data-dir=/tmp/r6-verify-profile) KILLED;
8799 and 9222 verified released. No system nsh processes touched.

---

# FINAL VERIFICATION — R6 closure run (verification owner, 2026-10-28)

Ran to completion after the stand-down, on the fresh tree (token restores
+ R6a data-pin fix both landed). Evidence: /tmp/r6v2-*.log.

## Setup

- `nsh package App.tsx --target web` — OK, 13.6 MB
  (.nsh/out/nsh-md3e freshly built 23:44; /tmp/r6v2-package.log).
- Dedicated http.server :8799 (PID 22558, log /tmp/r6v2-http.log) and
  dedicated headless Chrome :9222 --user-data-dir=/tmp/r6v2-profile
  (PID 22722, log /tmp/r6v2-chrome.log). Both KILLED at the end; 8799 and
  9222 verified released; no system nsh/dev processes touched.
- Token file re-verified at formal values before packaging: percent 15,
  ratio 0.15, springDamping 0.9, springDurationMs 250 (src/md3/tokens/
  button-group.json motion.pressExpand).

## Probe results (packaged build, per probe per scheme)

| Probe | Light | Dark |
|---|---|---|
| probe-button-style.mjs | **36/36 PASS** | **36/36 PASS** |
| probe-actions-style.mjs | **55/55 PASS** | **55/55 PASS** |
| probe-selection-style.mjs | **74/74 PASS** | **74/74 PASS** |
| cdp-smoke.mjs | **6/6 steps PASS** | **6/6 steps PASS** |

## §10 press expansion (the quantitative +15% token contract) — BOTH SCHEMES

Identical numbers in light and dark, on the fresh packaged build
(/tmp/r6v2-button-light.log, /tmp/r6v2-button-dark.log):

- pressed segment: rest 108.0 → held 124.0 (**+16.0 = 14.8%** vs the 15%
  token, within the assert's ±2.5px frame-rounding tolerance)
- neighbors fund proportionally: 107.0 → 99.0 each (**−8.0**, = gain/2)
- group width conserved: 322 → 322; clean release back to 108.0

The R6a press-expansion defect (unreachable neighbor-compression branch,
call-site fixed in src/md3/button-group.tsx by the predecessor) is
CLOSED in both color schemes.

## Compiler + full suite

- `nsh check` — clean (/tmp/r6v2-check.log).
- Full `nsh test` — **270 tests: 270 passed, 0 failed**
  (/tmp/r6v2-test-full.log). The previously failing R6a progress
  data-pin drift is fixed upstream (its expected string now exists in
  src/md3/tokens/progress.json) and the suite is fully green.

## Probe-file change this round (measurement scaffolding, no assertion
semantics changed)

tools/probe-button-style.mjs gained `SCHEME=dark` support (it previously
hard-pinned light, so the mandated dark §10 could not run): added the
SCHEME env + a per-scheme expected-values table (authoritative source
/theme.json md-* cssVars — primary/on-primary/on-surface/outline-variant
and the derived hover blend), parameterized the color literals in §3, §5,
§6, §7, §8, §9, kept the scheme-independent geometry asserts as-is, and
labeled the summary line with the scheme. Same pattern as the two sibling
probes. One fix-up during bring-up: the table values are interpolated into
the CDP-evaluated source as string literals (they are out of scope inside
Runtime.evaluate). Reason: closure required button-style §10 under dark;
light behavior byte-identical (36/36 re-confirmed before the dark run).

## VERDICT: ROUND PASS

All remaining R6 items verified: §10 quantitative contract passes BOTH
schemes on a fresh package; actions/selection probes and the smoke pass
both schemes; nsh check clean; full suite 270/270. Component files were
not modified this round; no token tuning; no expansion surprises (zero
pre-registered experiments needed).
