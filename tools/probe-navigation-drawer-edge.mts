#!/usr/bin/env node
/**
 * probe-navigation-drawer-edge.mts — REAL Web geometry for the modal
 * navigation drawer's edge anchor (the check neither the headless suite nor
 * a static screenshot can run: both see frames, not a live drag's stretch).
 *
 * History: the drawer's panel is docked on the screen's leading edge
 * (`left: 0`), and its drag settle rides the expressive default spatial
 * spring (stiffness 380, ζ 0.8). Pushed inward past the open position — a
 * rightward drag, or the spring's overshoot after a closing drag — a plain
 * `translateX` shifted the whole panel and left a strip of scrim at the
 * screen edge. androidx keeps the motion and compensates with
 * NavigationDrawer.kt's `horizontalScaleUp`/`horizontalScaleDown`: the
 * Surface stretches inward from its trailing edge, and the content column
 * shrinks by the reciprocal so the rows keep their width.
 *
 * This script packages `playground/App.tsx` for the web target, serves the
 * build, launches a fresh headless Chrome, opens the catalog's modal drawer
 * example, drags the open panel rightward AND HOLDS it (the stretch at its
 * widest), then releases it, sampling the DOM every painted frame:
 *   1. the held drag really stretches the panel past its rest width
 *   2. the panel's leading edge stays on the frame's edge through the
 *      stretch (no strip of scrim), and
 *   3. the counter-scaled content column keeps its width (no stretched rows)
 *   4. the settle returns the panel to its rest width and edge
 *
 * Same lifecycle ownership as catalog-visual.mts: it packages, serves on an
 * ephemeral 127.0.0.1 port, launches its own headless Chrome with a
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
  profileDir = mkdtempSync(join(tmpdir(), 'nsh-drawer-edge-'))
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
  panelLeft: number
  panelWidth: number
  panelHeight: number
  /** The demo frame's left edge: where the panel's leading edge rests. */
  frameLeft: number
  /** The panel's content column (the counter-scaled one), rendered box. */
  contentWidth: number
  contentHeight: number
}

function summary(frames: Frame[]) {
  const last = frames[frames.length - 1]
  return {
    samples: frames.length,
    frames: frames.map(f => ({
      t: Math.round(f.t),
      leftOffset: Number((f.panelLeft - f.frameLeft).toFixed(2)),
      panelWidth: Number(f.panelWidth.toFixed(2)),
      contentWidth: Number(f.contentWidth.toFixed(2)),
    })),
    rest: last
      ? {
          leftOffset: Number((last.panelLeft - last.frameLeft).toFixed(2)),
          width: Number(last.panelWidth.toFixed(2)),
          height: Number(last.panelHeight.toFixed(2)),
          contentWidth: Number(last.contentWidth.toFixed(2)),
          contentHeight: Number(last.contentHeight.toFixed(2)),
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
  await clickTestId('entry-navigation-drawer')
  await waitFor(tidExists('detail-page'), 15000, 'Navigation drawer detail page')
  await waitFor(tidExists('demo-drawer-modal-open'), 15000, 'modal drawer trigger')
  await sleep(600)

  await pressTestId('demo-drawer-modal-open')
  await waitFor(tidExists('demo-drawer-modal'), 15000, 'modal drawer panel')
  // The enter pairing (a timing keyframe) and the scrim settle inside this.
  await sleep(800)

  // Sample every painted frame: the panel's rect, the demo frame's left edge
  // (the edge it rests on) and the content column's rect (the counter-scaled
  // child of the panel).
  await evalJs(`(() => {
    window.__drawerFrames = [];
    window.__drawerSampling = true;
    const t0 = performance.now();
    function tick() {
      if (!window.__drawerSampling) return;
      const panel = document.querySelector('[data-testid="demo-drawer-modal"]');
      const frame = panel && panel.parentElement;
      if (panel && frame) {
        const p = panel.getBoundingClientRect();
        const f = frame.getBoundingClientRect();
        const content = panel.firstElementChild;
        const c = content && content.getBoundingClientRect();
        window.__drawerFrames.push({
          t: performance.now() - t0,
          panelLeft: p.left,
          panelWidth: p.width,
          panelHeight: p.height,
          frameLeft: f.left,
          contentWidth: c ? c.width : null,
          contentHeight: c ? c.height : null,
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return true;
  })()`)

  // A real rightward drag held at its widest: press on the panel, let the pan
  // activate (~130 ms touch-and-gestures.md wait), move +80 pt in 10 steps,
  // sample while held, then release and let the settle finish.
  const center = JSON.parse(await evalJs(`(() => {
    const b = document.querySelector('[data-testid="demo-drawer-modal"]').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  })()`))
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: center.x, y: center.y })
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: center.x,
    y: center.y,
    button: 'left',
    clickCount: 1,
  })
  await sleep(320)
  for (let i = 1; i <= 10; i++) {
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: center.x + i * 8,
      y: center.y,
      button: 'left',
      buttons: 1,
    })
    await sleep(20)
  }
  await sleep(400)
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: center.x + 80,
    y: center.y,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await sleep(900)

  const raw = await evalJs(`(() => {
    window.__drawerSampling = false;
    return JSON.stringify(window.__drawerFrames);
  })()`)
  const frames = JSON.parse(raw) as Frame[]

  if (frames.length < 20) {
    console.error(`\nFAIL: only ${frames.length} sampled frames`)
    console.error(JSON.stringify(summary(frames), null, 2))
    await cleanup()
    process.exit(1)
  }

  const rest = frames[frames.length - 1]
  const restOffset = rest.panelLeft - rest.frameLeft
  const offsets = frames.map(f => (f.panelLeft - f.frameLeft) - restOffset)
  // The frames the held drag touched: the panel widened (the compensation)
  // or its edge moved (the plain-translate failure mode) — either way the
  // gesture engaged, so the assertions below cannot pass vacuously.
  const dragged = frames.filter(f => f.panelWidth - rest.panelWidth > 1 || Math.abs((f.panelLeft - f.frameLeft) - restOffset) > 0.5)
  if (dragged.length < 5) {
    console.error(`\nFAIL: the held drag was not observed (${dragged.length} frames)`)
    console.error(JSON.stringify(summary(frames), null, 2))
    await cleanup()
    process.exit(1)
  }
  const stretch = Math.max(...frames.map(f => f.panelWidth)) - rest.panelWidth
  const draggedOffsets = dragged.map(f => (f.panelLeft - f.frameLeft) - restOffset)
  const draggedContents = dragged.map(f => f.contentWidth)
  const settled = frames.slice(-10)

  console.log('\nModal navigation drawer — live web geometry (420×900):')

  // 1. The drag really pushes the panel past its rest position (if the pan
  //    never engaged, the checks below would pass vacuously).
  check('the held rightward drag stretches the panel past its rest width (≥ 40pt)', stretch >= 40, {
    stretch: Number(stretch.toFixed(2)),
    restWidth: Number(rest.panelWidth.toFixed(2)),
    maxWidth: Number(Math.max(...frames.map(f => f.panelWidth)).toFixed(2)),
  })

  // 2. The leading edge never moves INWARD off the frame's edge: the stretch
  //    fills the strip the translate would otherwise uncover. (An outward
  //    settle undershoot, negative here, is clipped by the frame instead.)
  check('the leading edge never shows a scrim strip (inward offset ≤ 0.5pt)', Math.max(...draggedOffsets) <= 0.5, {
    max: Number(Math.max(...draggedOffsets).toFixed(2)),
    min: Number(Math.min(...draggedOffsets).toFixed(2)),
  })

  // 3. The content keeps its width: the column counter-scales exactly.
  const contentSwing = Math.max(...draggedContents) - Math.min(...draggedContents)
  check('the content column keeps its width through the stretch (swing ≤ 1pt)', contentSwing <= 1, {
    swing: Number(contentSwing.toFixed(2)),
    restWidth: Number(rest.contentWidth.toFixed(2)),
  })

  // 4. The content column fills the panel (the wrapper the counter-scale
  //    needs must not shorten the drawer's own layout).
  check('the content column fills the panel', Math.abs(rest.contentHeight - rest.panelHeight) <= 0.5, {
    contentHeight: Number(rest.contentHeight.toFixed(2)),
    panelHeight: Number(rest.panelHeight.toFixed(2)),
  })

  // 5. The settle returns to rest geometry.
  check('the panel settles back to its rest width and edge', settled.every(f => Math.abs(f.panelWidth - rest.panelWidth) <= 0.5 && Math.abs((f.panelLeft - f.frameLeft) - restOffset) <= 0.5), {
    settledWidths: settled.map(f => Number(f.panelWidth.toFixed(2))),
  })

  console.log(JSON.stringify({
    samples: frames.length,
    draggedFrames: dragged.length,
    stretch: Number(stretch.toFixed(2)),
    maxEdgeOffset: Number(Math.max(...offsets).toFixed(2)),
    minEdgeOffset: Number(Math.min(...offsets).toFixed(2)),
    contentSwing: Number(contentSwing.toFixed(2)),
    rest: {
      width: Number(rest.panelWidth.toFixed(2)),
      height: Number(rest.panelHeight.toFixed(2)),
      contentWidth: Number(rest.contentWidth.toFixed(2)),
      contentHeight: Number(rest.contentHeight.toFixed(2)),
      leftOffset: Number(restOffset.toFixed(2)),
    },
  }, null, 2))

  if (failed > 0)
    console.error(JSON.stringify(summary(frames), null, 2))

  console.log(`\n${failed === 0
    ? 'PASS'
    : 'FAIL'}: ${failed === 0
    ? 'the drawer keeps its leading edge and the content at width'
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
