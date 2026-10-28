# tools/ — CDP smoke driver

`cdp-smoke.mjs` drives the **packaged web build** of the showcase
(`.nsh/out/nsh-md3e`) through the Chrome DevTools Protocol and proves the
gallery's main flows still work end-to-end: boot, the Buttons / Selection /
Containers pages, and the full dialog open → scrim → Escape close cycle.
Screenshots for every step land in `artifacts/` at the repo root.

`probe-button-morph.mjs` is a focused runtime probe built on the same
drivers: it holds a real CDP mouse press on the lg Button and samples
`border-radius` over time, proving the pressed corner-morph interpolates
(`transition-all duration-150`). Same prerequisites and environment as the
smoke (run it after `cdp-smoke.mjs` against the same Chrome/server); it
prints `ANIMATED` / `NOT ANIMATED` and the sampled curve.

It is a single Node script with **zero dependencies** — Node 24+ supplies the
WebSocket client. It never launches or kills browsers: you start Chrome
yourself, the script only attaches to the existing remote-debugging endpoint.

## Prerequisites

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
| 3 | Selection | back → home → `category-selection`; `"Checkbox"` section + `demo-checkbox-1` present |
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
