#!/usr/bin/env node
/**
 * probe-bottom-sheet-detents.mts — the modal bottom sheet's M3 anchors on the
 * REAL web renderer: the 50%-of-the-window partial detent, the expansion past
 * it, the scrim and the platform's own drag.
 *
 * The modal surface is `nsh/base`'s `Sheet` (nsh 0.6.0): the platform owns the
 * modal layer, the detent drag and the motion, and this family declares the
 * detents — "medium" is the hub's 50% cap (guidelines.md §Modal) and the largest
 * is the content's height under the house 80% cap. Neither the headless suite
 * (no bounds reads) nor a static screenshot can check that mapping, so this
 * script drives the catalog's scrolling-sheet example at two viewport heights:
 *
 *   420×900  the content fits the partial cap — ONE anchor: the card rests on
 *            the window's bottom edge, the md scrim covers the window, a
 *            downward drag closes it (the platform's pan)
 *   420×480  the content exceeds the cap — TWO anchors: it opens at the partial
 *            detent (panel top = window − 50%), the handle expands it (panel
 *            top = window − min(content, 80%)), a dismissal request only
 *            collapses it (androidx `settleToDismiss`) and a second one closes
 *            it
 *
 * Same lifecycle ownership as the other probes: it packages, serves on an
 * ephemeral 127.0.0.1 port, launches its own headless Chrome with a temporary
 * profile and cleans everything up. Exit 0 only when every assertion held.
 *
 * Env: SKIP_BUILD=1  reuse the existing packaged web build
 *      CHROME_PATH=/path/to/chrome
 *
 * Requirements: Node 24+ (built-in WebSocket/fetch) and a system Chrome/
 * Chromium.
 */

import type { ChildProcess } from 'node:child_process'
import type { Server } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(REPO, '.nsh', 'out', 'nsh-md3e')
const SKIP_BUILD = process.env.SKIP_BUILD === '1'
const ARTIFACTS = join(REPO, 'artifacts', 'bottom-sheet')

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

const SHEET = 'demo-sheet-nested'
const OPEN = 'demo-sheet-nested-open'

/** The sheet's geometry, its handle and the scrim over it, in one read. */
interface SheetGeometry {
  /** The card's content box (the family's testID sits on it). */
  content: { top: number, bottom: number, left: number, right: number, height: number, width: number }
  /** The handle block above it (22 + 4 + 22dp of pill wrapper). */
  handleHeight: number | null
  /** The full-window scrim: its color and its own alpha. */
  scrim: { color: string, alpha: number, width: number, height: number } | null
  viewport: { width: number, height: number }
}

async function readGeometry(): Promise<SheetGeometry | null> {
  const raw = await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${SHEET}"]');
    if (!el) return 'null';
    const c = el.getBoundingClientRect();
    const handle = document.querySelector('[data-testid="${SHEET}-handle"]');
    const handleHeight = handle ? handle.getBoundingClientRect().height : null;
    // The scrim is the platform's backdrop (no test id): the full-window,
    // translucent element the family paints md.sys.color.scrim on.
    let scrim = null;
    for (const node of document.querySelectorAll('div')) {
      const b = node.getBoundingClientRect();
      if (Math.abs(b.width - innerWidth) > 1 || Math.abs(b.height - innerHeight) > 1) continue;
      if (Math.abs(b.top) > 1 || Math.abs(b.left) > 1) continue;
      const color = getComputedStyle(node).backgroundColor;
      const m = color.match(/rgba?\(([^)]+)\)/);
      if (!m) continue;
      const parts = m[1].split(',').map(v => Number(v.trim()));
      const alpha = parts.length >= 4 ? parts[3] : 1;
      if (!(alpha > 0 && alpha < 0.9)) continue;
      scrim = { color, alpha, width: b.width, height: b.height };
      break;
    }
    return JSON.stringify({
      content: { top: c.top, bottom: c.bottom, left: c.left, right: c.right, height: c.height, width: c.width },
      handleHeight,
      scrim,
      viewport: { width: innerWidth, height: innerHeight },
    });
  })()`)
  return JSON.parse(raw) as SheetGeometry | null
}

/** A press that holds long enough for a scroll view's press delay. */
async function pressAt(x: number, y: number) {
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x,
    y,
    button: 'left',
    clickCount: 1,
  })
  await sleep(320)
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x,
    y,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await sleep(400)
}

/** A pointer on the card that moves down and lifts (the platform's drag). */
async function dragDown(from: { x: number, y: number }, distance: number) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from.x, y: from.y })
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: from.x,
    y: from.y,
    button: 'left',
    clickCount: 1,
  })
  await sleep(120)
  const steps = 12
  for (let i = 1; i <= steps; i++) {
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: from.x,
      y: from.y + (distance * i) / steps,
      button: 'left',
      buttons: 1,
    })
    await sleep(16)
  }
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: from.x,
    y: from.y + distance,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await sleep(900)
}

/** Writes the viewport's pixels to artifacts/bottom-sheet/<name>.png. */
async function shot(name: string) {
  const data = await send('Page.captureScreenshot', { format: 'png' })
  mkdirSync(ARTIFACTS, { recursive: true })
  writeFileSync(join(ARTIFACTS, `${name}.png`), Buffer.from(data.data, 'base64'))
  console.log(`  · ${join('artifacts', 'bottom-sheet', `${name}.png`)}`)
}

async function pressKey(key: string, code: string, keyCode: number) {
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    windowsVirtualKeyCode: keyCode,
  })
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
    windowsVirtualKeyCode: keyCode,
  })
  await pump()
  await sleep(900)
}

async function openSheet() {
  await waitFor(tidExists(OPEN), 15000, 'scrolling sheet trigger')
  await evalJs(`document.querySelector('[data-testid="${OPEN}"]')?.scrollIntoView({block:'center'})`)
  await pump()
  await sleep(200)
  const rect = JSON.parse(await evalJs(`(() => {
    const b = document.querySelector('[data-testid="${OPEN}"]').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  })()`))
  await pressAt(rect.x, rect.y)
  await waitFor(tidExists(SHEET), 15000, 'sheet content')
  await sleep(900)
}

async function main() {
  packageWeb()
  const url = await startServer()
  const { portFile } = launchChrome()
  const port = await waitChromePort(portFile)
  await connect(await pageWebSocketUrl(port))

  const viewport = async (width: number, height: number) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
      screenWidth: width,
      screenHeight: height,
    })
    await send('Page.navigate', { url })
    await waitFor(tidExists('index-page'), 30000, 'Components index')
    await sleep(400)
    await clickTestId('entry-bottom-sheets')
    await waitFor(tidExists('detail-page'), 15000, 'Bottom sheets detail page')
    await sleep(600)
  }

  // ── 420×900: the content fits the partial cap (one anchor) ─────────────
  await viewport(420, 900)
  await openSheet()
  const tall = await readGeometry()
  if (!tall) {
    console.error('FAIL: the sheet did not mount')
    await cleanup()
    process.exit(1)
  }

  console.log(`\nModal bottom sheet — live web geometry (${tall.viewport.width}×${tall.viewport.height}):`)

  const bottomGap = Math.abs(tall.viewport.height - tall.content.bottom)
  check('one anchor: the card rests on the window bottom edge (≤ 1pt)', bottomGap <= 1, {
    bottom: Number(tall.content.bottom.toFixed(2)),
    viewport: tall.viewport.height,
  })
  const panelHeight = (tall.handleHeight ?? 0) + tall.content.height
  check('one anchor: the card is as tall as its content, inside the 80% cap', panelHeight <= tall.viewport.height * 0.8 + 1, {
    panelHeight: Number(panelHeight.toFixed(2)),
    cap: Number((tall.viewport.height * 0.8).toFixed(2)),
  })
  await shot('420x900-one-anchor')

  // The scrim paints md.sys.color.scrim (#000000) at 0.32 over the window.
  check('the scrim covers the window at the md scrim alpha', !!tall.scrim
  && Math.abs(tall.scrim.alpha - 0.32) <= 0.02
  && /^rgba?\(0, 0, 0[,\s]/.test(tall.scrim.color)
  && Math.abs(tall.scrim.width - tall.viewport.width) <= 1
  && Math.abs(tall.scrim.height - tall.viewport.height) <= 1, { scrim: tall.scrim })

  // The platform's own drag: a downward swipe on the card closes it (the
  // family's `onOpenChange(open: false)` → `onDismiss`).
  await dragDown({ x: tall.content.left + tall.content.width / 2, y: tall.content.top + 24 }, 260)
  const afterDrag = await evalJs(tidExists(SHEET))
  check('a downward drag on the card dismisses it (the platform pan, live)', !afterDrag, { stillThere: afterDrag })

  // Escape closes a sheet the family routes (the keymap when:"always" path).
  if (afterDrag) {
    await openSheet()
    await pressKey('Escape', 'Escape', 27)
    const afterEscape = await evalJs(tidExists(SHEET))
    check('Escape dismisses it (the family\'s request path)', !afterEscape, { stillThere: afterEscape })
  }

  // ── 420×480: the content exceeds the partial cap (two anchors) ─────────
  await viewport(420, 480)
  await openSheet()
  const short = await readGeometry()
  if (!short) {
    console.error('FAIL: the sheet did not mount at the short viewport')
    await cleanup()
    process.exit(1)
  }
  const partialPanelTop = short.viewport.height * 0.5
  check('two anchors: it opens at the partial detent (panel top = window − 50%)', Math.abs((short.content.top - (short.handleHeight ?? 0)) - partialPanelTop) <= 2, {
    contentTop: Number(short.content.top.toFixed(2)),
    expectedPanelTop: Number(partialPanelTop.toFixed(2)),
    handleHeight: short.handleHeight,
  })

  await shot('420x480-partial')

  // The handle press expands it: the panel's height becomes the content's
  // under the house 80% cap, so its top edge rises.
  const handleRect = JSON.parse(await evalJs(`(() => {
    const b = document.querySelector('[data-testid="${SHEET}-handle"]').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  })()`))
  await pressAt(handleRect.x, handleRect.y)
  const expanded = await readGeometry()
  if (!expanded) {
    console.error('FAIL: the sheet vanished on the handle press')
    await cleanup()
    process.exit(1)
  }
  const expandedPanel = (expanded.handleHeight ?? 0) + expanded.content.height
  const wantedTop = expanded.viewport.height - Math.min(expandedPanel, expanded.viewport.height * 0.8)
  check('two anchors: the handle expands it to the content under the 80% cap', Math.abs((expanded.content.top - (expanded.handleHeight ?? 0)) - wantedTop) <= 2, {
    contentTop: Number(expanded.content.top.toFixed(2)),
    expectedPanelTop: Number(wantedTop.toFixed(2)),
  })
  check('two anchors: expanding raised the card above its partial top', expanded.content.top < short.content.top - 20, {
    partialTop: Number(short.content.top.toFixed(2)),
    expandedTop: Number(expanded.content.top.toFixed(2)),
  })

  await shot('420x480-expanded')

  // A dismissal request at EXPANDED only collapses (androidx settleToDismiss).
  await pressKey('Escape', 'Escape', 27)
  const collapsed = await readGeometry()
  check('two anchors: Escape at the expanded anchor only collapses it', !!collapsed && Math.abs(collapsed.content.top - short.content.top) <= 2, {
    before: Number(short.content.top.toFixed(2)),
    after: collapsed
      ? Number(collapsed.content.top.toFixed(2))
      : null,
  })
  // …and at the partial anchor it closes.
  await pressKey('Escape', 'Escape', 27)
  const afterSecond = await evalJs(tidExists(SHEET))
  check('two anchors: a second request at the partial anchor closes it', !afterSecond, { stillThere: afterSecond })

  console.log(`\n${failed === 0
    ? 'PASS'
    : 'FAIL'}: ${failed === 0
    ? 'the M3 anchors, scrim and the platform drag hold on the web renderer'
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
