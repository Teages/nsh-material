# tools/ — browser verification drivers

## catalog-visual.mjs — current acceptance evidence

`catalog-visual.mjs` produces reproducible visual evidence for the **current**
catalog (`App.tsx` → `src/catalog/shell.tsx`). It owns its processes end to
end: packages the web target, serves `.nsh/out/nsh-md3e` on an ephemeral
127.0.0.1 port, launches a fresh headless system Chrome with a temporary
profile, and drives the app over CDP at fixed widths and color schemes.

Every capture asserts its expected `data-testid` **before** the screenshot,
so a missing page is a hard failure (exit 1) rather than a silent blank PNG.
It proves: compact/medium/expanded home layouts, light/dark system schemes,
ready detail pages, missing/partial placeholders, both color-role columns at
both schemes, and narrow push → back → pop.

Prerequisites: **Node 24+** (built-in WebSocket/fetch, zero dependencies) and
a system Google Chrome/Chromium.

```sh
node tools/catalog-visual.mjs
```

Outputs `artifacts/catalog/*.png` plus `artifacts/catalog/manifest.json` (git
HEAD, ISO timestamp, per-shot file/size/scheme/page/asserted test ids, and a
top-level `pass`). `artifacts/catalog/` is committed evidence; PNGs are
viewport captures at `deviceScaleFactor: 1`.

---

## probe-buttons-a11y.mjs — Button toggle a11y in the live web DOM

`probe-buttons-a11y.mjs` verifies the **Button** toggle accessibility fix
against the REAL DOM the nsh web runtime produces (what the headless suite
cannot read): it packages the web target, serves the build, launches its own
headless Chrome and asserts the live ARIA attributes of the catalog's Buttons
entry — the toggle renders `role="checkbox"` with `aria-checked="false/true"`
(flip via real mouse press AND keyboard Enter, role stable across the
toggle), the resting-selected toggles report checked, plain buttons keep
`role="button"` with no checked state, and no
`[role="button"][aria-checked]` element remains anywhere on the page (the
invalid combo the fix removed; the page also carries no
`[role="button"][aria-pressed]` — not because that combo is invalid, it is
the W3C APG toggle-button pattern, but because this implementation reports
toggles as checkboxes and must not rely on the attribute nsh v0.3.0 cannot
set). Same lifecycle ownership as `catalog-visual.mjs`; exit 0 only when
every assertion held.

```sh
node tools/probe-buttons-a11y.mjs   # SKIP_BUILD=1 reuses the packaged build
```

Env overrides:

- `SKIP_BUILD=1` — reuse the existing packaged web build instead of running
  `nsh package App.tsx --target web`.
- `CHROME_PATH=/path/to/chrome` — use a specific Chrome/Chromium binary.

The script cleans up after itself on success, failure, SIGINT and SIGTERM:
Chrome and its process group are stopped, the temp profile is removed, and
the static server is closed. It never attaches to, restarts or kills the
user's regular browser.

---

## HISTORICAL — do not cite as current acceptance

**`cdp-smoke.mjs` and every `probe-*.mjs` below were written for the deleted
showcase.** The old showcase and old QA entry no longer exist, so these
scripts do not drive the current catalog and their old runs must not be
presented as passing evidence for it. They are kept only as historical
references for their CDP techniques and past findings. Use
`catalog-visual.mjs` for current visual acceptance, and `nsh test` for the
headless suite.

### cdp-smoke.mjs

`cdp-smoke.mjs` drove the **then-current packaged web build** of the showcase
(`.nsh/out/nsh-md3e`) through the Chrome DevTools Protocol and proved the
gallery's main flows still worked end-to-end: boot, the Buttons / Selection /
Containers pages, and the full dialog open → scrim → Escape close cycle.
Screenshots for every step landed in `artifacts/` at the repo root.

`probe-button-morph.mjs` is a focused runtime probe built on the same
drivers: it holds a real CDP mouse press on the lg Button and samples
`border-radius` over time, proving the pressed corner-morph interpolates
(`transition-all duration-150`). Same prerequisites and environment as the
smoke (run it after `cdp-smoke.mjs` against the same Chrome/server); it
prints `ANIMATED` / `NOT ANIMATED` and the sampled curve. (Written for the
pre-rebuild class-based button; kept as the historical reference — the
rebuilt style-based button is verified by `probe-button-style.mjs`.)

`probe-button-style.mjs` verifies the REBUILT token-stack Button on the
packaged web build: rest radii per size, round/square shapes, the outlined
border (on the web renderer's `.nsh-border` overlay child), elevation,
the exact hover state-layer blend, the press corner morph with
intermediates (md round 28→12, lg square 28→16), the PORTED ink ripple
(expands from the exact press point at the pressed alpha, fades on
release), release restoration, the disabled container/content opacities,
plus regressions for the split-button hover capsule and the button-group
press tint — the held press is settle-sampled (stable ×2): the settled
own-bg carries the 0.08 hover layer while the pressed 0.10 rides the
ink child, per the single-ripple architecture; on web the group's +15%
press-expansion weights are inert under `display:block`, so the probe
temporarily pins the observed web gain (≈+4/108 vs the +15% token
contract — open defect, see docs/rebuild-waves.md backlog) and prints
the delta — 32
assertions from live computed styles; supports `SCHEME=dark` (per-scheme
expected table from /theme.json cssVars). Same runbook as the smoke.

`probe-actions-style.mjs` verifies the REBUILT Actions FAMILY (R1–R3:
IconButton, FAB, SegmentedButton, ConnectedButtonGroup, SplitButton,
FabMenu — and FloatingToolbar once the showcase exposes it) on the
packaged web build: per-variant/selected containers, the outlined border
overlay, FAB colorways/sizes/L3/press-squash, segmented selection flips,
the connected 2dp gap + per-segment corners + press expansion, split
inner-corner geometry + the menu cycle, and the FabMenu anchor transform,
item colors/typescale, staggered entrances and disabled label — from live
computed styles + real mouse input. `SCHEME=dark` reruns every assertion
against the dark scheme (theme switching has real visual effect). Same
runbook as the smoke; same engine-source rulings as the headless suite
(e.g. canvas icon content stays unreadable — resolver-level only).

It is a single Node script with **zero dependencies** — Node 24+ supplies the
WebSocket client. It never launches or kills browsers: you start Chrome
yourself, the script only attaches to the existing remote-debugging endpoint.

### Historical prerequisites

1. **Node 24+** (built-in `WebSocket`, no npm install).
2. **The packaged web build** served on port 8799:
   ```sh
   nsh package App.tsx --target web
   cd .nsh/out/nsh-md3e
   python3 -m http.server 8799
   ```
   Re-run `nsh package …` after any source change — the tool tests the
   packaged artifact, not your working tree.
3. **Chrome already listening on the CDP port.** Start it separately, e.g.:
   ```sh
   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
     --headless=new --remote-debugging-port=9222 \
     --user-data-dir=/tmp/cdp-smoke-profile about:blank
   ```
   The script expects Chrome at `--remote-debugging-port=9222` and does
   **not** pkill or restart it. If port 9222 is busy with another Chrome,
   quit that instance first; to use another port, pass `CDP_PORT=<port>`.

## Run

From the repo root (Chrome + static server must already be up):

```sh
node tools/cdp-smoke.mjs                 # light scheme (default)
SCHEME=dark node tools/cdp-smoke.mjs     # emulated prefers-color-scheme: dark
```

Optional env overrides: `CDP_PORT` (default `9222`),
`APP_URL` (default `http://127.0.0.1:8799/`).

## What the smoke asserts

| # | Step | Asserts |
|---|------|---------|
| 1 | Boot | gallery home renders (`"Component gallery"` text within 20 s) |
| 2 | Buttons | `category-buttons` opens the `"Common buttons"` page |
| 3 | Selection | back → home → `category-selection`; `"Checkbox"` section + `demo-checkbox-basic` present |
| 4 | Overlays | `demo-dialog-open` opens the dialog; `demo-dialog-scrim` enters the DOM **and wins an `elementFromPoint` hit-test at its own center** |
| 5 | Escape | a real `Input.dispatchKeyEvent` Escape (down+up, VK 27) removes `demo-dialog-scrim`; the trigger is back |
| 6 | Containers | `category-containers` shows the `"Wavy ring"` section with `demo-circularwavy` |

Each step also captures a viewport screenshot with a **bounds assert** (the
target's rect must sit inside the 390×844 emulated viewport — the same
`scrollIntoView` → `getBoundingClientRect` → `captureScreenshot` discipline
used during visual verification).

## Expected output

```text
[  412ms] navigate http://127.0.0.1:8799/ (scheme=light)
[  1987ms] shot /path/to/repo/artifacts/01-home-light.png
[  2410ms] PASS 1/6 boot: gallery home rendered ('Component gallery')
…
[ 14210ms] PASS 6/6 containers: 'Wavy ring' section with the circular wavy demo
SMOKE OK — 6/6 steps passed, 6 screenshots (scheme=light, artifacts=/path/to/repo/artifacts)
```

Exit code `0` only when every assert passes; `1` on the first failed step
(the failing step number and reason are printed), `2` for a bad `SCHEME`.

## Artifacts

Screenshots are written to `artifacts/` (created automatically), named
`NN-step-<scheme>.png`, so light and dark runs coexist:

```
artifacts/01-home-light.png
artifacts/04-dialog-open-dark.png
…
```

`artifacts/` is disposable output — safe to delete, and gitignore it if you
don't want captures in version control.

## Why these waits look the way they do

Headless Chrome only produces frames when something forces a capture, so
every poll loop "pumps" a tiny 10×10 clip screenshot between condition
checks. Clicks scroll the target into view first (`scrollIntoView`) and read
fresh coordinates from `getBoundingClientRect` (clamped into the viewport)
instead of trusting stale positions. Escape is delivered as a real key event
so it traverses the app's key bindings exactly like a user's keypress — this
is the same sequence that verified Escape-closes-dialog during delivery.
