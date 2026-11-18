#!/usr/bin/env node
/**
 * probe-bottom-sheet-entrance.mts — REAL Web geometry for the modal bottom
 * sheet's entrance spring (the check neither the headless suite nor a static
 * screenshot can run: both see frames, not an animation's peak).
 *
 * History: the entrance rides the expressive default spatial spring
 * (stiffness 380, ζ 0.8), whose overshoot carries the sheet PAST its rest
 * position. A plain `translateY` then lifted the whole card off the bottom
 * edge of its container for the overshoot frames (~6pt on the catalog's
 * first example at 420×900). androidx's implementation keeps the bounce and
 * compensates (SheetDefaults.kt `verticalScaleUp`/`verticalScaleDown`): the
 * Surface stretches DOWN by the overflow from its top edge, so its bottom
 * stays pinned, and the content column shrinks by the reciprocal so the
 * rows keep their size.
 *
 * The family's applied offset is clamped at the open rest, so the overshoot
 * never lifts the card; the stretch shows as the surface growing DOWNWARD past
 * the frame's bottom edge, where the frame clips it (measured at 420×900: the
 * expressive 380/0.8 spring overshoots 1.5% of the travel, 3.76pt on the
 * catalog's first example).
 *
 * This script packages `playground/App.tsx` for the web target, serves the
 * build, launches a fresh headless Chrome, opens the catalog's first bottom
 * sheet example and samples the DOM every painted frame through its
 * entrance:
 *   1. the card never lifts off the frame's bottom edge (≤ 0.5pt) — the clamp
 *      holds from the first landed frame to the rest
 *   2. the expressive overshoot still plays: the card's rendered height grows
 *      past its rest height (≥ 2pt)
 *   3. the overshoot does not raise the card's top edge (≤ 0.5pt): it is a
 *      downward stretch, not a translation past the target
 *   4. the content column keeps its size through the stretch (the
 *      counter-scale): its rendered height does not change with the card's
 *   5. everything settles back: the card's final height and bottom edge are
 *      the rest ones
 *
 * Same lifecycle ownership as catalog-visual.mts: it packages, serves on
 * an ephemeral 127.0.0.1 port, launches its own headless Chrome with a
 * temporary profile and cleans everything up. Exit 0 only when every
 * assertion held; exit 1 on the first failed assertion (with the observed
 * frames printed).
 *
 * Env: SKIP_BUILD=1  reuse the existing packaged web build
 *      CHROME_PATH=/path/to/chrome
 *
 * Requirements: Node 24+ (built-in WebSocket/fetch) and a system
 * Chrome/Chromium.
 */

import type { ChildProcess } from 'node:child_process'
import type { Server } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(REPO, '.nsh', 'out', 'nsh-md3e')
const SKIP_BUILD = process.env.SKIP_BUILD === '1'

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

let server: Server | null = null
let chrome: ChildProcess | null = null
let profileDir: string | null = null
let ws: WebSocket | null = null
let cleaned = false
const chromeErr: string[] = []

async function cleanup() {
  if (cleaned)
    return
  cleaned = true
  if (ws) {
    try { ws.close() }
    catch {} ws = null
  }
  if (server) {
    const s = server
    server = null
    try { s.closeAllConnections?.() }
    catch {}
    await new Promise<void>((r) => {
      try { s.close(() => r()) }
      catch { r() }
    })
  }
  if (chrome && chrome.pid) {
    const pid = chrome.pid
    const alive = () => {
      try { process.kill(pid, 0); return true }
      catch { return false }
    }
    try { process.kill(-pid, 'SIGTERM') }
    catch {
      try { chrome.kill('SIGTERM') }
      catch {}
    }
    for (let i = 0; i < 50 && alive(); i++) await sleep(100)
    if (alive()) {
      try { process.kill(-pid, 'SIGKILL') }
      catch {
        try { chrome.kill('SIGKILL') }
        catch {}
      }
      for (let i = 0; i < 30 && alive(); i++) await sleep(100)
    }
    chrome = null
  }
  if (profileDir) {
    const dir = profileDir
    profileDir = null
    try {
      rmSync(dir, {
        recursive: true,
        force: true,
        maxRetries: 3,
        retryDelay: 100,
      })
    }
    catch {}
  }
}

function onSignal(code: number) { void cleanup().then(() => process.exit(code)) }
process.on('SIGINT', () => onSignal(130))
process.on('SIGTERM', () => onSignal(143))
process.on('exit', () => {
  if (chrome?.pid) {
    try { process.kill(-chrome.pid, 'SIGKILL') }
    catch {}
  }
  if (profileDir) {
    try { rmSync(profileDir, { recursive: true, force: true }) }
    catch {}
  }
  if (server) {
    try { server.closeAllConnections?.(); server.close() }
    catch {}
  }
})

// ---------------------------------------------------------------------------
// Build + static server (same as catalog-visual.mts)
// ---------------------------------------------------------------------------

function packageWeb() {
  if (SKIP_BUILD) {
    console.log('SKIP_BUILD=1 — reusing the existing packaged web build')
  }
  else {
    console.log('packaging playground/App.tsx --target web …')
    const r = spawnSync('nsh', [
      'package',
      'playground/App.tsx',
      '--target',
      'web',
    ], { cwd: REPO, stdio: 'inherit' })
    if (r.error)
      throw new Error(`could not run nsh: ${r.error.message}`)
    if (r.status !== 0)
      throw new Error(`nsh package failed with exit ${r.status}`)
  }
  if (!existsSync(join(OUT_DIR, 'index.html'))) {
    throw new Error(`packaged web build missing: ${join(OUT_DIR, 'index.html')}`)
  }
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.nshc': 'application/octet-stream',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}

async function startServer() {
  server = createServer((req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
      const rel = pathname === '/'
        ? 'index.html'
        : pathname.replace(/^\/+/, '')
      const file = resolve(OUT_DIR, rel)
      if (file !== OUT_DIR && !file.startsWith(OUT_DIR + sep)) {
        res.writeHead(403).end('forbidden')
        return
      }
      if (!existsSync(file) || !statSync(file).isFile()) {
        res.writeHead(404, { 'content-type': 'text/plain' }).end('not found')
        return
      }
      res.writeHead(200, {
        'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
        'content-length': statSync(file).size,
        'cache-control': 'no-store',
      })
      createReadStream(file).on('error', () => res.destroy()).pipe(res)
    }
    catch (err) {
      const message = err instanceof Error
        ? err.message
        : String(err)
      res.writeHead(500).end(message)
    }
  })
  const s = server
  await new Promise<void>((res, rej) => {
    s.once('error', rej)
    s.listen(0, '127.0.0.1', res)
  })
  const addr = s.address()
  if (!addr || typeof addr === 'string')
    throw new Error('server has no port')
  return `http://127.0.0.1:${addr.port}/`
}

// ---------------------------------------------------------------------------
// Headless Chrome (fresh profile, never the user's browser)
// ---------------------------------------------------------------------------

function findChrome() {
  if (process.env.CHROME_PATH)
    return process.env.CHROME_PATH
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate))
      return candidate
  }
  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) {
    const r = spawnSync('which', [name], { encoding: 'utf8' })
    if (r.status === 0)
      return r.stdout.trim()
  }
  throw new Error('no Chrome/Chromium found — set CHROME_PATH')
}

function launchChrome() {
  const exe = findChrome()
  profileDir = mkdtempSync(join(tmpdir(), 'nsh-sheet-entrance-'))
  chrome = spawn(exe, [
    '--headless=new',
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-gpu',
    '--mute-audio',
    '--window-size=420,900',
    'about:blank',
  ], {
    detached: true,
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  chrome.stderr?.on('data', (chunk: Buffer) => {
    chromeErr.push(chunk.toString())
    if (chromeErr.length > 40)
      chromeErr.shift()
  })
  return {
    portFile: join(profileDir, 'DevToolsActivePort'),
  }
}

async function waitChromePort(portFile: string) {
  const deadline = Date.now() + 20000
  while (Date.now() < deadline) {
    if (chrome && chrome.exitCode !== null) {
      throw new Error(`Chrome exited before CDP was ready (${chrome.exitCode}):\n${chromeErr.join('').slice(-2000)}`)
    }
    if (existsSync(portFile)) {
      const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/)
      if (lines[0] && /^\d+$/.test(lines[0]))
        return Number(lines[0])
    }
    await sleep(100)
  }
  throw new Error(`Chrome did not write DevToolsActivePort:\n${chromeErr.join('').slice(-2000)}`)
}

async function pageWebSocketUrl(port: number) {
  const base = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 10000
  while (Date.now() < deadline) {
    try {
      const targets = (await (await fetch(`${base}/json/list`)).json()) as Array<{ type: string, webSocketDebuggerUrl?: string }>
      const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl)
      if (page?.webSocketDebuggerUrl)
        return page.webSocketDebuggerUrl
    }
    catch {}
    await sleep(150)
  }
  throw new Error('Chrome has no page target')
}

// ---------------------------------------------------------------------------
// CDP helpers (same as catalog-visual.mts)
// ---------------------------------------------------------------------------

let nextId = 0
const pending = new Map<number, { resolve: (v: any) => void, reject: (e: Error) => void }>()
function send(method: string, params: Record<string, unknown> = {}): Promise<any> {
  return new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, { resolve, reject })
    ws!.send(JSON.stringify({ id, method, params }))
  })
}

async function connect(wsUrl: string) {
  const sock = new WebSocket(wsUrl)
  ws = sock
  await new Promise<void>((res, rej) => {
    sock.onopen = () => res()
    sock.onerror = () => rej(new Error('CDP WebSocket failed'))
  })
  sock.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data))
    if (!msg.id || !pending.has(msg.id))
      return
    const { resolve, reject } = pending.get(msg.id)!
    pending.delete(msg.id)
    if (msg.error)
      reject(new Error(`${msg.error.message ?? 'CDP error'} (${msg.error.code})`))
    else resolve(msg.result)
  }
  await send('Page.enable')
  await send('Runtime.enable')
}

async function evalJs(expression: string) {
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  })
  if (r.exceptionDetails) {
    throw new Error(`page eval failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? ''}`)
  }
  return r.result?.value
}

async function pump() {
  try {
    await send('Page.captureScreenshot', {
      format: 'png',
      clip: {
        x: 0,
        y: 0,
        width: 10,
        height: 10,
        scale: 1,
      },
    })
  }
  catch {}
}

async function waitFor(expression: string, timeout = 15000, label: string = expression) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      if (await evalJs(expression))
        return
    }
    catch {}
    await pump()
    await sleep(200)
  }
  throw new Error(`timeout waiting for ${label}`)
}

const tidExists = (tid: string) => `!!document.querySelector('[data-testid="${tid}"]')`

async function clickTestId(tid: string) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center', inline:'nearest'})`)
  await pump()
  await sleep(180)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    return JSON.stringify({
      x: Math.max(1, Math.min(b.x + b.width / 2, innerWidth - 2)),
      y: Math.max(1, Math.min(b.y + b.height / 2, innerHeight - 2)),
    });
  })()`))
  if (!rect)
    throw new Error(`cannot click missing test id ${tid}`)
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await sleep(250)
}

/**
 * A press that HOLDS before releasing (catalog-visual.mts `pressTestId`): a
 * press inside a scroll view only starts after ~130 ms, so a fast click's
 * release can arrive first and press nothing.
 */
async function pressTestId(tid: string) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center', inline:'nearest'})`)
  await pump()
  await sleep(180)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    return JSON.stringify({
      x: Math.max(1, Math.min(b.x + b.width / 2, innerWidth - 2)),
      y: Math.max(1, Math.min(b.y + b.height / 2, innerHeight - 2)),
    });
  })()`))
  if (!rect)
    throw new Error(`cannot press missing test id ${tid}`)
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  })
  await sleep(320)
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  })
  await pump()
}

// ---------------------------------------------------------------------------
// Assertions
// ---------------------------------------------------------------------------

let failed = 0
function check(name: string, ok: boolean, actual?: unknown) {
  if (ok) {
    console.log(`  ✓ ${name}`)
  }
  else {
    failed++
    console.error(`  ✗ ${name}\n    actual: ${JSON.stringify(actual)}`)
  }
}

interface Frame {
  t: number
  cardTop: number
  cardBottom: number
  cardHeight: number
  /** The demo frame's bottom, for the card's offset inside it. */
  frameBottom: number
  /** The card's content column (the counter-scaled one), rendered height. */
  columnHeight: number
}

function summary(frames: Frame[]) {
  const last = frames[frames.length - 1]
  return {
    samples: frames.length,
    frames: frames.map(f => ({
      t: Math.round(f.t),
      bottomOffset: Number((f.frameBottom - f.cardBottom).toFixed(2)),
      cardHeight: Number(f.cardHeight.toFixed(2)),
      columnHeight: Number(f.columnHeight.toFixed(2)),
    })),
    rest: last
      ? {
          height: Number(last.cardHeight.toFixed(2)),
          bottomOffset: Number((last.frameBottom - last.cardBottom).toFixed(2)),
          columnHeight: Number(last.columnHeight.toFixed(2)),
        }
      : null,
  }
}

async function main() {
  packageWeb()
  const url = await startServer()
  const { portFile } = launchChrome()
  const port = await waitChromePort(portFile)
  await connect(await pageWebSocketUrl(port))

  await send('Emulation.setDeviceMetricsOverride', {
    width: 420,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
    screenWidth: 420,
    screenHeight: 900,
  })
  await send('Page.navigate', { url })
  await waitFor(tidExists('index-page'), 30000, 'Components index')
  await sleep(400)
  await clickTestId('entry-bottom-sheets')
  await waitFor(tidExists('detail-page'), 15000, 'Bottom sheets detail page')
  await waitFor(tidExists('demo-sheet-modal-open'), 15000, 'modal demo trigger')
  await sleep(600)

  // Sample every painted frame: the card's rect, its offset from the demo
  // frame's bottom (the edge it rests on, whatever the frame's decoration
  // adds) and the content column's rect (the counter-scaled child of the
  // card). The card only mounts on the press, so every lookup is per frame.
  await evalJs(`(() => {
    window.__sheetFrames = [];
    window.__sheetSampling = true;
    const t0 = performance.now();
    function tick() {
      if (!window.__sheetSampling) return;
      const card = document.querySelector('[data-testid="demo-sheet-modal"]');
      const frame = card && card.parentElement;
      if (card && frame) {
        const c = card.getBoundingClientRect();
        const column = card.firstElementChild;
        window.__sheetFrames.push({
          t: performance.now() - t0,
          cardTop: c.top,
          cardBottom: c.bottom,
          cardHeight: c.height,
          frameBottom: frame.getBoundingClientRect().bottom,
          columnHeight: column ? column.getBoundingClientRect().height : null,
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return true;
  })()`)

  await pressTestId('demo-sheet-modal-open')
  // The entrance spring (380/0.8) settles well inside this window; the tail
  // is the rest state the assertions compare against.
  await sleep(1400)

  const raw = await evalJs(`(() => {
    window.__sheetSampling = false;
    return JSON.stringify(window.__sheetFrames);
  })()`)
  const frames = JSON.parse(raw) as Frame[]

  // Frames the user could see: part of the card is inside the frame (the
  // park is 400pt below the frame; its rect is still polled there).
  const visible = frames.filter(f => f.cardTop < f.frameBottom - 1 && f.cardBottom > f.cardTop)
  const rest = visible[visible.length - 1]
  if (!rest || visible.length < 10) {
    console.error(`\nFAIL: the entrance produced only ${visible.length} visible sampled frames`)
    console.error(JSON.stringify(summary(visible), null, 2))
    await cleanup()
    process.exit(1)
  }
  // The LANDED frames: from the moment the card's bottom reaches the frame's
  // edge (before that it is still sliding up from its park, below the frame).
  const columns = visible.map(f => f.columnHeight)
  const settleFrames = visible.slice(-10)

  console.log('\nModal bottom sheet entrance — live web geometry (420×900):')

  // 1. The card never lifts off the edge it rests on: the offset is clamped at
  //    the open rest (an upward drag cannot raise the card above it either), so
  //    no frame puts a gap under the card at the frame's bottom edge.
  const lifts = visible.map(f => f.frameBottom - f.cardBottom)
  const maxLift = Math.max(...lifts)
  check('the card never lifts off the frame edge (≤ 0.5pt)', maxLift <= 0.5, {
    maxLift: Number(maxLift.toFixed(2)),
    min: Number(Math.min(...lifts).toFixed(2)),
  })

  // 2. The expressive overshoot still plays: the surface stretches past its
  //    rest height (downward, past the frame's edge, where the frame clips it),
  //    which is androidx's `verticalScaleUp` without a lift.
  const heights = visible.map(f => f.cardHeight)
  const stretch = Math.max(...heights) - rest.cardHeight
  check('the expressive overshoot still stretches the card past its rest height (≥ 2pt)', stretch >= 2, {
    stretch: Number(stretch.toFixed(2)),
    restHeight: Number(rest.cardHeight.toFixed(2)),
    maxHeight: Number(Math.max(...heights).toFixed(2)),
  })
  check('the overshoot does not raise the card\'s top edge (≤ 0.5pt)', Math.max(...visible.map(f => rest.cardTop - f.cardTop)) <= 0.5, {
    restTop: Number(rest.cardTop.toFixed(2)),
    minTop: Number(Math.min(...visible.map(f => f.cardTop)).toFixed(2)),
  })

  // 3. The content keeps its size: the column counter-scales exactly, so the
  //    rows do not stretch with the surface.
  const columnSwing = Math.max(...columns) - Math.min(...columns)
  check('the content column keeps its size through the stretch (swing ≤ 1pt)', columnSwing <= 1, {
    swing: Number(columnSwing.toFixed(2)),
    min: Number(Math.min(...columns).toFixed(2)),
    max: Number(Math.max(...columns).toFixed(2)),
  })

  // 4. It settles: the tail is the rest geometry, not a frame mid-animation.
  check('the sheet settles (the last 10 frames hold one height and one bottom edge)', settleFrames.every(f => Math.abs(f.cardHeight - rest.cardHeight) <= 0.5 && Math.abs((f.frameBottom - f.cardBottom) - (rest.frameBottom - rest.cardBottom)) <= 0.5), {
    settleFrames: settleFrames.map(f => Number(f.cardHeight.toFixed(2))),
  })

  console.log(JSON.stringify({
    visibleFrames: visible.length,
    maxLift: Number(maxLift.toFixed(2)),
    stretch: Number(stretch.toFixed(2)),
    columnSwing: Number(columnSwing.toFixed(2)),
    rest: {
      height: Number(rest.cardHeight.toFixed(2)),
      columnHeight: Number(rest.columnHeight.toFixed(2)),
    },
  }, null, 2))

  if (failed > 0)
    console.error(JSON.stringify(summary(visible), null, 2))

  console.log(`\n${failed === 0
    ? 'PASS'
    : 'FAIL'}: ${failed === 0
    ? 'the entrance keeps the sheet on the frame edge, stretches it and keeps the content at size'
    : `${failed} assertion(s) failed`}`)
  await cleanup()
  process.exit(failed === 0
    ? 0
    : 1)
}

main().catch(async (err) => {
  console.error(err)
  await cleanup()
  process.exit(1)
})
