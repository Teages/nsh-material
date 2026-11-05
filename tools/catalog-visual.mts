#!/usr/bin/env node
/**
 * catalog-visual.mts — reproducible visual evidence for the CURRENT catalog.
 *
 * Owns every process end to end:
 *   1. packages `playground/App.tsx` for the web target (unless SKIP_BUILD=1),
 *   2. serves `.nsh/out/nsh-md3e` on an ephemeral 127.0.0.1 port,
 *   3. launches a fresh headless Chrome with a temporary profile,
 *   4. drives the app over CDP at deterministic widths + schemes,
 *   5. asserts the expected data-testid before every screenshot.
 *
 * Output: artifacts/catalog/*.png + artifacts/catalog/manifest.json.
 * Exit 0 only when every capture asserted; exit 1 on the first missing page
 * (or on the first pixel check the state shots fail: those decode the PNG in
 * process and compare what the engine painted with the token values).
 *
 * Requirements: Node 24+ (built-in WebSocket/fetch, zero dependencies) and
 * a system Chrome/Chromium (override with CHROME_PATH).
 *
 * Env: SKIP_BUILD=1   reuse the existing packaged web build
 *      CHROME_PATH=/path/to/chrome
 *      ONLY=<regex>   capture only the shots whose name matches (the other
 *                     matrix steps are skipped, never asserted): for one
 *                     surface's evidence while an unrelated entry's
 *                     expectations are being re-baselined in parallel
 */

import type { ChildProcess } from 'node:child_process'
import type { Server } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
// The library's baseline scheme, imported as the module the renderer reads:
// a moved/renamed token module is a type error here instead of an ENOENT at
// capture time. Data modules carry no runtime imports, so Node can run this
// file directly (type stripping).
import { COLOR_LIGHT } from '../packages/native-shell-material/src/foundation/theme/tokens/color.ts'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(REPO, '.nsh', 'out', 'nsh-md3e')
const ARTIFACTS = join(REPO, 'artifacts', 'catalog')
const SKIP_BUILD = process.env.SKIP_BUILD === '1'
/** Restricts the capture matrix to the shots whose name matches. */
const ONLY = process.env.ONLY
  ? new RegExp(process.env.ONLY)
  : null
/** Set once the packaged build is being served (used by the helpers below). */
let appUrl = ''

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

// ---------------------------------------------------------------------------
// Process lifecycle
// ---------------------------------------------------------------------------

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
    catch {}
    ws = null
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
    const groupKill = (sig: NodeJS.Signals | number) => {
      try {
        if (process.platform === 'win32') {
          spawnSync('taskkill', [
            '/pid',
            String(pid),
            '/T',
            '/F',
          ], { stdio: 'ignore' })
        }
        else {
          process.kill(-pid, sig)
        }
      }
      catch {
        try { chrome?.kill(sig) }
        catch {}
      }
    }
    groupKill('SIGTERM')
    for (let i = 0; i < 50 && alive(); i++) await sleep(100)
    if (alive()) {
      groupKill('SIGKILL')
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

function onSignal(code: number) {
  void cleanup().then(() => process.exit(code))
}
process.on('SIGINT', () => onSignal(130))
process.on('SIGTERM', () => onSignal(143))
process.on('exit', () => {
  // Best-effort synchronous fallback if something exits without cleanup().
  if (chrome?.pid) {
    try {
      process.platform === 'win32'
        ? spawnSync('taskkill', [
            '/pid',
            String(chrome.pid),
            '/T',
            '/F',
          ], { stdio: 'ignore' })
        : process.kill(-chrome.pid, 'SIGKILL')
    }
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
// Build + static server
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
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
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
      if (req.method === 'HEAD') { res.end(); return }
      createReadStream(file).on('error', () => res.destroy()).pipe(res)
    }
    catch (err) {
      const message = err instanceof Error
        ? err.message
        : String(err)
      res.writeHead(500, { 'content-type': 'text/plain' }).end(message)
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
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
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
  profileDir = mkdtempSync(join(tmpdir(), 'nsh-catalog-visual-'))
  const args = [
    '--headless=new',
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-gpu',
    '--disable-sync',
    '--hide-scrollbars',
    '--mute-audio',
    '--window-size=1200,900',
    'about:blank',
  ]
  chrome = spawn(exe, args, {
    detached: true,
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  chrome.stderr?.on('data', (chunk: Buffer) => {
    chromeErr.push(chunk.toString())
    if (chromeErr.length > 40)
      chromeErr.shift()
  })
  chrome.once('exit', (code) => {
    if (code && code !== 0)
      chromeErr.push(`chrome exited ${code}\n`)
  })
  return {
    exe,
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
      await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })
    }
    catch {}
    await sleep(150)
  }
  throw new Error('Chrome has no page target')
}

// ---------------------------------------------------------------------------
// CDP helpers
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
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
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
  let lastError: Error | null = null
  while (Date.now() < deadline) {
    try {
      if (await evalJs(expression))
        return
    }
    catch (err) {
      lastError = err instanceof Error
        ? err
        : new Error(String(err))
    }
    await pump()
    await sleep(200)
  }
  throw new Error(`timeout waiting for ${label}${lastError
    ? ` (${lastError.message})`
    : ''}`)
}

const tidExists = (tid: string) => `!!document.querySelector('[data-testid="${tid}"]')`
const tidGone = (tid: string) => `!document.querySelector('[data-testid="${tid}"]')`

async function clickTestId(tid: string) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  try {
    await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center', inline:'nearest'})`)
  }
  catch {}
  await pump()
  await sleep(180)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    const x = Math.max(1, Math.min(b.x + b.width / 2, window.innerWidth - 2));
    const y = Math.max(1, Math.min(b.y + b.height / 2, window.innerHeight - 2));
    return JSON.stringify({ x, y });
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
  await sleep(220)
}

/**
 * A press that HOLDS before releasing. A press inside a scroll view only
 * starts after ~130 ms (touch-and-gestures.md: the wait that lets a drag
 * scroll instead), so a fast click's release can arrive first and press
 * nothing — the dial number and the mode toggle sit in the catalog's scroll
 * view.
 */
async function pressTestId(tid: string) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  await scrollTo(tid)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    const x = Math.max(1, Math.min(b.x + b.width / 2, window.innerWidth - 2));
    const y = Math.max(1, Math.min(b.y + b.height / 2, window.innerHeight - 2));
    return JSON.stringify({ x, y });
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
  await sleep(260)
}

async function setViewport(width: number, height: number, scheme: string) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
    screenWidth: width,
    screenHeight: height,
  })
  await send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: scheme },
    ],
  })
}

async function freshHome(url: string, width: number, height: number, scheme: string) {
  await setViewport(width, height, scheme)
  await send('Page.navigate', { url })
  try {
    await waitFor(tidExists('index-page'), 30000, 'Components index')
  }
  catch (err) {
    const diag = await evalJs(`document.getElementById('status')?.innerText || document.body.innerText || ""`).catch(() => '')
    const message = err instanceof Error
      ? err.message
      : String(err)
    throw new Error(`${message} — page says: ${String(diag).slice(0, 400)}`)
  }
  const dark = await evalJs(`matchMedia('(prefers-color-scheme: dark)').matches`)
  if (dark !== (scheme === 'dark'))
    throw new Error(`color-scheme emulation is not ${scheme}`)
  await settle(300)
}

async function settle(ms = 600) {
  await pump()
  const half = ms <= 0
    ? 0
    : Math.max(250, Math.floor(ms / 2))
  await sleep(half)
  await pump()
  await sleep(half)
}

async function openSection(section: string, width: number) {
  if (section === 'components')
    return
  await clickTestId(`${width < 600
    ? 'nav'
    : 'rail'}-${section}`)
  await waitFor(tidExists('index-page'), 10000, `${section} index`)
  await settle(300)
}

async function openDetail(section: string, entryId: string, width: number) {
  await openSection(section, width)
  await clickTestId(`entry-${entryId}`)
  await waitFor(tidExists('detail-page'), 15000, `${entryId} detail page`)
  await waitFor(tidExists('entry-coverage'), 10000, `${entryId} coverage line`)
  await settle(600)
}

/**
 * A real mouse drag over an element's centre (CDP pointer input), for
 * widgets that scroll one row per drag step rather than on a wheel.
 */
async function dragTestId(tid: string, deltaY: number) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  await scrollTo(tid)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  })()`))
  if (!rect)
    throw new Error(`cannot drag missing test id ${tid}`)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y })
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  })
  for (let i = 1; i <= 4; i += 1) {
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: rect.x,
      y: rect.y + (deltaY * i) / 4,
      button: 'left',
      buttons: 1,
    })
    await sleep(60)
  }
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: rect.x,
    y: rect.y + deltaY,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await sleep(260)
}

/**
 * A real wheel event over an element's centre (CDP input, not a synthetic
 * DOM event), used when a capture needs the widget's own scroll/fade state.
 */
async function wheelTestId(tid: string, deltaY: number) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  await scrollTo(tid)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  })()`))
  if (!rect)
    throw new Error(`cannot wheel missing test id ${tid}`)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y })
  await send('Input.dispatchMouseEvent', {
    type: 'mouseWheel',
    x: rect.x,
    y: rect.y,
    deltaX: 0,
    deltaY,
  })
  await pump()
  await sleep(160)
}

async function scrollTo(tid: string) {
  await waitFor(tidExists(tid), 10000, `test id ${tid}`)
  try {
    await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center', inline:'nearest'})`)
  }
  catch {}
  await settle(400)
}

// ---------------------------------------------------------------------------
// Pixel evidence — decode a captured PNG in process (no dependencies) and
// read the actual colors the engine painted. Text spans, resolved token nodes
// and geometry are evidence of what the components ASKED for; only a decoded
// pixel shows what a state layer, a shadow or a scoped scheme did on screen.
// ---------------------------------------------------------------------------

/** Decodes an 8-bit RGB/RGBA, non-interlaced PNG (what Chrome captures). */
function decodePng(buf: Buffer): { width: number, height: number, channels: number, data: Buffer } {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504E47)
    throw new Error('not a PNG')
  let off = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idat: Buffer[] = []
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off)
    const type = buf.toString('ascii', off + 4, off + 8)
    const data = buf.subarray(off + 8, off + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      if (data[12] !== 0)
        throw new Error('interlaced PNG unsupported')
    }
    else if (type === 'IDAT') {
      idat.push(data)
    }
    else if (type === 'IEND') {
      break
    }
    off += 12 + len
  }
  if (bitDepth !== 8)
    throw new Error(`PNG bit depth ${bitDepth} unsupported`)
  const channels = colorType === 6
    ? 4
    : colorType === 2
      ? 3
      : 0
  if (channels === 0)
    throw new Error(`PNG color type ${colorType} unsupported`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * channels
  const out = Buffer.alloc(height * stride)
  let pos = 0
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos]
    pos += 1
    const line = raw.subarray(pos, pos + stride)
    pos += stride
    const cur = out.subarray(y * stride, (y + 1) * stride)
    const prev = y > 0
      ? out.subarray((y - 1) * stride, y * stride)
      : null
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels
        ? cur[x - channels]
        : 0
      const b = prev ? prev[x] : 0
      const c = prev && x >= channels
        ? prev[x - channels]
        : 0
      const v = line[x]
      let value
      if (filter === 0) {
        value = v
      }
      else if (filter === 1) {
        value = v + a
      }
      else if (filter === 2) {
        value = v + b
      }
      else if (filter === 3) {
        value = v + ((a + b) >> 1)
      }
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        value = v + (pa <= pb && pa <= pc
          ? a
          : pb <= pc
            ? b
            : c)
      }
      else {
        throw new Error(`PNG filter ${filter} unsupported`)
      }
      cur[x] = value & 0xFF
    }
  }
  return { width, height, channels, data: out }
}

/**
 * The most frequent color of a crop: the fill a region is dominated by.
 * (A single pixel can land on a glyph's antialiasing; the mode cannot.)
 */
function modeColor(img: { width: number, height: number, channels: number, data: Buffer }) {
  const counts = new Map<number, number>()
  const { width, height, channels, data } = img
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * channels
      const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  let best = 0
  let bestCount = -1
  for (const [key, count] of counts) {
    if (count > bestCount) {
      best = key
      bestCount = count
    }
  }
  const hex = `#${best.toString(16).padStart(6, '0')}`
  return { hex, share: bestCount / (width * height), distinct: counts.size }
}

/** Captures and decodes a region of the current viewport (CSS px). */
async function cropOf(rect: { x: number, y: number, width: number, height: number }) {
  const x = Math.max(0, Math.round(rect.x))
  const y = Math.max(0, Math.round(rect.y))
  const width = Math.max(1, Math.round(rect.width))
  const height = Math.max(1, Math.round(rect.height))
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    clip: { x, y, width, height, scale: 1 },
  })
  const png = Buffer.from(shot.data, 'base64')
  return {
    png,
    base64: shot.data,
    img: decodePng(png),
    crop: { x, y, width, height },
  }
}

/** The live viewport rect of one test id (read AFTER any scroll). */
async function rectOf(tid: string) {
  await waitFor(tidExists(tid), 15000, `test id ${tid}`)
  const raw = await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    return JSON.stringify({ x: b.x, y: b.y, width: b.width, height: b.height });
  })()`)
  if (raw === 'null')
    throw new Error(`missing test id ${tid}`)
  return JSON.parse(raw)
}

/** Parks the pointer where nothing interactive lives (top-left chrome). */
async function mouseAway() {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 })
  await pump()
}

/** One Tab press through CDP (the app's own key handling sees a real key). */
async function pressTab() {
  const key = {
    key: 'Tab',
    code: 'Tab',
    windowsVirtualKeyCode: 9,
    nativeVirtualKeyCode: 9,
  }
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key })
  await pump()
  await sleep(120)
}

async function assertTids(tids: string[]) {
  for (const tid of tids) await waitFor(tidExists(tid), 12000, `assert test id ${tid}`)
}

/**
 * Honesty assertions beyond test-id presence: the rendered placeholders
 * must match the entry's derived registry status.
 */
async function assertStatus(name: string, status: string, placeholderRule?: { prefix: string, count: number }): Promise<string[]> {
  if (status === 'section')
    return ['section page: no entry status claim']

  const examples = await evalJs(`document.querySelectorAll('[data-testid^="example-"]').length`)
  const placeholders = await evalJs(
    `document.querySelectorAll('[data-testid^="not-implemented-"]:not([data-testid="not-implemented-page"])').length`,
  )

  if (status === 'ready') {
    const anyPlaceholder = await evalJs(`document.querySelectorAll('[data-testid^="not-implemented"]').length`)
    if (anyPlaceholder !== 0)
      throw new Error(`${name}: expected ready (no placeholders) but found ${anyPlaceholder}`)
    if (examples < 1)
      throw new Error(`${name}: expected ready to render at least one example-* element`)
    return [`ready: 0 not-implemented* elements`, `ready: ${examples} example-* element(s)`]
  }

  if (status === 'partial') {
    if (placeholders < 1)
      throw new Error(`${name}: expected partial to render at least one example-level placeholder`)
    return [`partial: ${placeholders} example-level placeholder(s)`]
  }

  if (status === 'missing') {
    const pagePlaceholder = await evalJs(`document.querySelectorAll('[data-testid="not-implemented-page"]').length`)
    if (pagePlaceholder !== 1)
      throw new Error(`${name}: expected missing to render exactly one page-level placeholder, found ${pagePlaceholder}`)
    if (placeholders < 1)
      throw new Error(`${name}: expected missing to render example-level placeholders`)
    const assertions = [
      `missing: 1 page-level placeholder`,
      `missing: ${placeholders} example-level placeholder(s)`,
    ]
    if (placeholderRule) {
      const found = await evalJs(`document.querySelectorAll('[data-testid^="${placeholderRule.prefix}"]').length`)
      if (found !== placeholderRule.count) {
        throw new Error(`${name}: expected ${placeholderRule.count} '${placeholderRule.prefix}*' placeholders, found ${found}`)
      }
      assertions.push(`missing: exactly ${found} '${placeholderRule.prefix}*' placeholders`)
    }
    return assertions
  }

  throw new Error(`${name}: unknown expected status '${status}'`)
}

// ---------------------------------------------------------------------------
// Capture matrix
// ---------------------------------------------------------------------------

interface PlaceholderRule { prefix: string, count: number }
interface ShotSpec {
  width: number
  height: number
  scheme: string
  page: string
  status?: string
  assert: string[]
  scrollTo?: string
  placeholderRule?: PlaceholderRule
  before?: () => Promise<void>
  settleMs?: number
}
interface CaptureCrop {
  name: string
  png: Buffer
  crop: { x: number, y: number, width: number, height: number }
  mode: string
}
interface ProbeEvidence {
  crops?: CaptureCrop[]
  pixels?: Array<{ label: string, hex: string }>
  checks?: Array<{ label: string, ok: boolean, detail: string }>
}
interface StateShotSpec {
  width: number
  height: number
  scheme: string
  page: string
  status?: string
  assert: string[]
  scrollTo?: string
  probe: () => Promise<ProbeEvidence>
}
const captures: Array<Record<string, unknown>> = []
let passedCount = 0

async function shot(name: string, { width, height, scheme, page, status = 'section', assert: tids, scrollTo: scrollTid, placeholderRule, before, settleMs = 300 }: ShotSpec) {
  if (ONLY !== null && !ONLY.test(name)) {
    console.log(`SKIP ${name} (ONLY=${ONLY.source})`)
    return
  }
  await assertTids(tids)
  const assertions = await assertStatus(name, status, placeholderRule)
  if (scrollTid)
    await scrollTo(scrollTid)
  else await settle(300)
  // A capture may need the page driven first (press a dial number, flip the
  // mode toggle); it runs AFTER the scroll so the target is on screen.
  if (before) {
    await before()
    await settle(settleMs)
  }
  const png = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const file = join(ARTIFACTS, `${name}.png`)
  writeFileSync(file, Buffer.from(png.data, 'base64'))
  captures.push({
    file: `artifacts/catalog/${name}.png`,
    width,
    height,
    scheme,
    page,
    status,
    testIds: tids,
    assertions,
  })
  passedCount += 1
  console.log(`PASS ${passedCount} ${name} (${width}x${height} ${scheme}, status=${status}, ${tids.join(', ')}) — ${file}`)
}

/**
 * A capture whose page is DRIVEN first and whose evidence is the decoded
 * pixels of a region, not a test id: hover/focus/pressed layers, a shadow
 * under a card, a scoped scheme swap. `probe` returns the checks (each must
 * hold) plus the crops to keep next to the screenshot.
 */
async function stateShot(name: string, { width, height, scheme, page, status = 'ready', assert: tids, scrollTo: scrollTid, probe }: StateShotSpec) {
  if (ONLY !== null && !ONLY.test(name)) {
    console.log(`SKIP ${name} (ONLY=${ONLY.source})`)
    return
  }
  await assertTids(tids)
  const assertions = await assertStatus(name, status)
  if (scrollTid)
    await scrollTo(scrollTid)
  else await settle(300)
  await settle(300)
  const evidence = await probe()
  const checks = evidence.checks ?? []
  const failed = checks.filter(c => !c.ok)
  if (failed.length)
    throw new Error(`${name}: ${failed.map(c => `${c.label} — ${c.detail}`).join('; ')}`)
  const png = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const file = join(ARTIFACTS, `${name}.png`)
  writeFileSync(file, Buffer.from(png.data, 'base64'))
  const crops = (evidence.crops ?? []).map((crop) => {
    const cropFile = join(ARTIFACTS, `${name}-${crop.name}.png`)
    writeFileSync(cropFile, crop.png)
    return {
      name: crop.name,
      file: `artifacts/catalog/${name}-${crop.name}.png`,
      crop: crop.crop,
      mode: crop.mode,
    }
  })
  captures.push({
    file: `artifacts/catalog/${name}.png`,
    width,
    height,
    scheme,
    page,
    status,
    testIds: tids,
    assertions: [
      ...assertions,
      ...checks.map(c => `${c.label} (${c.detail})`),
    ],
    pixels: evidence.pixels ?? [],
    ...(crops.length
      ? { crops }
      : {}),
  })
  passedCount += 1
  console.log(`PASS ${passedCount} ${name} (${width}x${height} ${scheme}, ${checks.length} pixel check(s), ${tids.join(', ')}) — ${file}`)
}

async function runMatrix(url: string) {
  // 1–2. Compact home, both schemes.
  for (const scheme of ['light', 'dark']) {
    await freshHome(url, 390, 844, scheme)
    await shot(`390-${scheme}-home`, {
      width: 390,
      height: 844,
      scheme,
      page: 'Components index',
      assert: [
        'index-page',
        'section-coverage',
        'entry-buttons',
        'nav-components',
      ],
    })
  }

  // 3–4. Medium home (rail), both schemes.
  for (const scheme of ['light', 'dark']) {
    await freshHome(url, 700, 900, scheme)
    await shot(`700-${scheme}-home`, {
      width: 700,
      height: 900,
      scheme,
      page: 'Components index (medium rail)',
      assert: [
        'index-page',
        'section-coverage',
        'entry-buttons',
        'rail-components',
      ],
    })
  }

  // 5–6. Expanded home (index + overview columns), both schemes.
  for (const scheme of ['light', 'dark']) {
    await freshHome(url, 1200, 900, scheme)
    await shot(`1200-${scheme}-home`, {
      width: 1200,
      height: 900,
      scheme,
      page: 'Components index (expanded columns)',
      assert: [
        'index-page',
        'section-overview',
        'overview-coverage',
        'entry-buttons',
      ],
    })
  }

  // 7. Ready detail: Buttons (15 of 15 examples — no placeholders).
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'buttons', 1200)
  await shot('1200-light-detail-buttons', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Buttons detail (ready)',
    status: 'ready',
    assert: [
      'detail-page',
      'entry-coverage',
      'example-buttons-filled',
      'example-buttons-elevated',
    ],
    scrollTo: 'example-buttons-filled',
  })

  // 8. Ready detail: FAB menu (1 of 1 example).
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'fab-menu', 1200)
  await shot('1200-light-detail-fab-menu', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'FAB menu detail (ready)',
    status: 'ready',
    assert: [
      'detail-page',
      'entry-coverage',
      'example-fab-menu-basic',
      'demo-fabmenu-toggle',
    ],
    scrollTo: 'example-fab-menu-basic',
  })

  // 9–17. The nine entries that were fully missing in the 2026-10-30 round are
  // now ready. Each capture asserts derived status "ready" (ZERO
  // not-implemented* elements) plus a real demo node, and the interactive
  // ones drive the widget before the shot so the PNG is state evidence, not
  // just a mounted page.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'carousel', 1200)
  await shot('1200-light-detail-carousel', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Carousel detail (ready, AndroidX keylines)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-carousel-multi-browse',
      'demo-carousel-multi-browse-scroll',
      'demo-carousel-multi-browse-item-1',
    ],
    scrollTo: 'example-carousel-multi-browse',
    before: async () => {
      await pressTestId('demo-carousel-multi-browse-item-1')
      const caption = await evalJs(`document.querySelector('[data-testid="demo-carousel-multi-browse-caption"]')?.innerText || ""`)
      if (!String(caption).includes('2 of 8'))
        throw new Error(`carousel item press did not select item 2 — caption: ${caption}`)
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'pull-to-refresh', 1200)
  await shot('1200-light-detail-pull-to-refresh', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Pull to refresh detail (ready, refreshing state)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-pull-to-refresh-basic',
      'demo-pull-basic-area',
      'demo-pull-basic-trigger',
    ],
    scrollTo: 'example-pull-to-refresh-basic',
    before: async () => {
      await pressTestId('demo-pull-basic-trigger')
      const caption = await evalJs(`document.querySelector('[data-testid="demo-pull-basic-caption"]')?.innerText || ""`)
      if (!String(caption).includes('refreshing'))
        throw new Error(`pull trigger did not set refreshing — caption: ${caption}`)
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'scrollbar', 1200)
  await shot('1200-light-detail-scrollbar', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Scrollbar detail (ready, non-interactive thumb)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-scrollbar-vertical',
      'demo-scrollbar',
      'demo-scrollbar-area',
    ],
    scrollTo: 'example-scrollbar-vertical',
    settleMs: 0,
    before: async () => {
      // A real CDP wheel over the area scrolls it and reveals the thumb; a
      // 120ms settle keeps the shot inside the 400ms fade delay so the PNG
      // shows the thumb instead of an already-faded bar.
      await wheelTestId('demo-scrollbar-area', 140)
      await waitFor(`(document.querySelector('[data-testid="demo-scrollbar offset"]')?.innerText || "").includes("scrollbar shown")`, 8000, 'scrollbar shown after a real wheel')
      // Wheel once more immediately before the shot: the reveal is real, and
      // this restarts the 400ms fade so the PNG shows the full-opacity thumb.
      await wheelTestId('demo-scrollbar-area', 40)
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'scroll-field', 1200)
  await shot('1200-light-detail-scroll-field', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Scroll field detail (ready, selection changed)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-scroll-field-basic',
      'demo-scroll-field-basic-wheel',
      'demo-scroll-field-basic-caption',
    ],
    scrollTo: 'example-scroll-field-basic',
    before: async () => {
      const before = await evalJs(`document.querySelector('[data-testid="demo-scroll-field-basic-caption"]')?.innerText || ""`)
      await dragTestId('demo-scroll-field-basic-wheel', -60)
      await waitFor(`(document.querySelector('[data-testid="demo-scroll-field-basic-caption"]')?.innerText || "") !== ${JSON.stringify(before)}`, 8000, 'scroll-field drag changes selection')
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'side-sheets', 1200)
  await shot('1200-light-detail-side-sheets', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Side sheets detail (ready, modal open)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-side-sheets-standard',
      'demo-side-sheet-standard',
      'demo-side-sheet-open',
    ],
    scrollTo: 'example-side-sheets-standard',
    before: async () => {
      // The standard dock must allocate a real host height and a visible body,
      // and the controlled close/reopen cycle must work on the catalog page.
      const host = () => evalJs(`document.querySelector('[data-testid="demo-side-sheet-standard-host-frame"]')?.innerText || ""`)
      const body = () => evalJs(`document.querySelector('[data-testid="demo-side-sheet-standard-body-frame"]')?.innerText || ""`)
      const hostPx = async () => Number((/Host (\d+)/.exec(String(await host())) || [])[1] || 0)
      const bodyPx = async () => Number((/Body \d+x(\d+)/.exec(String(await body())) || [])[1] || 0)
      await waitFor(`(document.querySelector('[data-testid="demo-side-sheet-standard-host-frame"]')?.innerText || "").match(/Host (\\d+)/)`, 8000, 'standard host frame caption')
      if ((await hostPx()) < 300)
        throw new Error(`standard side-sheet host is collapsed: ${await host()}`)
      if ((await bodyPx()) < 80)
        throw new Error(`standard side-sheet body is clipped: ${await body()}`)
      await pressTestId('demo-side-sheet-standard-close')
      await waitFor(tidExists('demo-side-sheet-standard-reopen'), 8000, 'standard reopen control after close')
      await waitFor(tidGone('demo-side-sheet-standard-body'), 8000, 'standard body hidden after close')
      await pressTestId('demo-side-sheet-standard-reopen')
      await waitFor(tidExists('demo-side-sheet-standard-body'), 8000, 'standard body restored after reopen')
      await waitFor(`(document.querySelector('[data-testid="demo-side-sheet-standard-host-frame"]')?.innerText || "").match(/Host ([3-9]\\d\\d)/)`, 8000, 'standard host restored after reopen')
      if ((await bodyPx()) < 80)
        throw new Error(`reopened standard body is clipped: ${await body()}`)
      await pressTestId('demo-side-sheet-open')
      await waitFor(tidExists('demo-side-sheet-scrim'), 8000, 'modal side-sheet scrim after Open')
    },
  })

  await freshHome(url, 700, 900, 'light')
  await openDetail('foundations', 'navigation-suite', 700)
  await shot('700-light-detail-navigation-suite', {
    width: 700,
    height: 900,
    scheme: 'light',
    page: 'Navigation suite detail (ready, medium rail)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-navigation-suite-responsive-destinations',
      'demo-nav-suite',
      'demo-nav-suite-rail',
    ],
    scrollTo: 'example-navigation-suite-responsive-destinations',
    before: async () => {
      await pressTestId('demo-nav-suite-rail-search')
      const caption = await evalJs(`document.querySelector('[data-testid="demo-nav-suite-selected"]')?.innerText || ""`)
      if (!String(caption).includes('Search'))
        throw new Error(`nav-suite rail press did not select Search — caption: ${caption}`)
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('styles', 'dynamic-color', 1200)
  await shot('1200-light-detail-dynamic-color', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Dynamic color detail (ready, content-derived)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-dynamic-color-content-based',
      'demo-dynamic-color-cover',
      'demo-dynamic-color-preview',
    ],
    scrollTo: 'example-dynamic-color-content-based',
    before: async () => {
      const before = await evalJs(`document.querySelector('[data-testid="demo-dynamic-color-source"]')?.innerText || ""`)
      await pressTestId('demo-dynamic-color-next')
      await waitFor(`(document.querySelector('[data-testid="demo-dynamic-color-source"]')?.innerText || "") !== ${JSON.stringify(before)}`, 8000, 'dynamic color cover swap')
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('styles', 'custom-brand-color', 1200)
  await shot('1200-light-detail-custom-brand-color', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Custom brand color detail (ready, brand switch)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-custom-brand-color-custom-brand',
      'demo-custom-brand-preview',
      'demo-custom-brand-source',
    ],
    scrollTo: 'example-custom-brand-color-custom-brand',
    before: async () => {
      const before = await evalJs(`document.querySelector('[data-testid="demo-custom-brand-source"]')?.innerText || ""`)
      await pressTestId('demo-custom-brand-verde')
      await waitFor(`(document.querySelector('[data-testid="demo-custom-brand-source"]')?.innerText || "") !== ${JSON.stringify(before)}`, 8000, 'custom brand source switch')
    },
  })

  await freshHome(url, 1200, 900, 'light')
  await openDetail('styles', 'spacing', 1200)
  await shot('1200-light-detail-spacing', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Spacing detail (ready, official 14-value scale)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-spacing-tokens',
      'demo-spacing-tokens',
      'demo-spacing-applied',
    ],
    scrollTo: 'example-spacing-tokens',
  })

  // 10. Styles › Motion › Transitions (ready, all 8 examples).
  await freshHome(url, 1200, 900, 'light')
  await openDetail('styles', 'motion-transitions', 1200)
  await shot('1200-light-detail-motion-transitions', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Styles > Motion > Transitions (ready)',
    status: 'ready',
    assert: ['detail-page', 'example-motion-transitions-top-level', 'demo-fade-through-pane'],
    scrollTo: 'example-motion-transitions-top-level',
  })

  // 11–12. Color roles (ready, 7 of 7), light scheme then dark scheme.
  for (const scheme of ['light', 'dark']) {
    await freshHome(url, 1200, 900, scheme)
    await openDetail('styles', 'color-roles', 1200)
    await shot(`1200-${scheme}-detail-color-roles`, {
      width: 1200,
      height: 900,
      scheme,
      page: 'Styles > Color roles (ready, side-by-side schemes)',
      status: 'ready',
      assert: [
        'detail-page',
        'example-color-roles-primary',
        'demo-color-primary-light-primary',
        'demo-color-primary-dark-primary',
      ],
      scrollTo: 'example-color-roles-primary',
    })
  }

  // 13. Ready entry: App bars (12 of 12 examples, adaptive actions included).
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'app-bars', 1200)
  await shot('1200-light-detail-app-bars', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'App bars detail (ready)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-app-bars-small',
      'example-app-bars-adaptive-actions',
      'demo-appbar-adaptive',
    ],
    scrollTo: 'example-app-bars-adaptive-actions',
  })

  // 13b. Chips detail (ready, 12 of 12): the corner-morphing row is now a real
  // demo (the last baseline partial gap), so the entry carries no placeholders.
  // The capture is the visual evidence for the opt-in AndroidX shape ladder:
  // pressing the chip flips it to the selected 16dp pill.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'chips', 1200)
  await shot('1200-light-detail-chips-corner-morph', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Chips detail — corner morphing (ready)',
    status: 'ready',
    assert: ['detail-page', 'example-chips-corner-morphing', 'demo-chip-corner-morph'],
    scrollTo: 'example-chips-corner-morphing',
    before: async () => {
      await clickTestId('demo-chip-corner-morph')
      const caption = await evalJs(`document.querySelector('[data-testid="demo-chip-corner-morph-caption"]')?.innerText || ""`)
      if (!String(caption).includes('selected')) {
        throw new Error(`chip corner morph did not select — caption says: ${caption}`)
      }
    },
  })

  // 14–15. Narrow push/pop: Buttons detail, then back to the index.
  await freshHome(url, 390, 844, 'light')
  await openDetail('components', 'buttons', 390)
  await shot('390-light-detail-buttons', {
    width: 390,
    height: 844,
    scheme: 'light',
    page: 'Buttons detail (ready, narrow push)',
    status: 'ready',
    assert: [
      'detail-page',
      'entry-coverage',
      'example-buttons-filled',
      'back',
    ],
    scrollTo: 'example-buttons-filled',
  })
  await clickTestId('back')
  await waitFor(tidGone('detail-page'), 12000, 'detail page popped')
  await waitFor(tidExists('index-page'), 12000, 'Components index returned')
  await settle(500)
  await shot('390-light-back-index', {
    width: 390,
    height: 844,
    scheme: 'light',
    page: 'Components index (narrow pop)',
    assert: [
      'index-page',
      'section-coverage',
      'entry-buttons',
      'nav-components',
    ],
  })

  await runTimePickerCaptures()
}

/**
 * The TIME PICKER surface entry is fully demoed now, so the
 * page must show ZERO placeholders (status "ready"), and the captures pin
 * the dial's two phases, the switchable's two modes, the vibrant forms and
 * the uncontained one. Driving is real: `dial-hour-7` is pressed over CDP
 * and the second dial capture must show the MINUTE ring (the automatic
 * hour→minute advance) — a visual check of the interaction contract.
 */
async function runTimePickerCaptures() {
  const dial = {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Time pickers — dial (hour phase)',
    status: 'ready',
    assert: [
      'detail-page',
      'example-time-pickers-dial',
      'dial-hour-7',
      'dial-hour-12',
      'demo-dial-value',
    ],
    scrollTo: 'example-time-pickers-dial',
  }
  await freshHome(appUrl, 1200, 900, 'light')
  await openDetail('components', 'time-pickers', 1200)
  await shot('1200-light-time-pickers-dial-hour', dial)

  await shot('1200-light-time-pickers-dial-minute', {
    ...dial,
    page: 'Time pickers — dial (minute phase, after pressing hour 7)',
    // Only what exists BEFORE the press: the minute ring is the effect the
    // `before` step creates, so it is asserted there instead.
    assert: ['example-time-pickers-dial', 'demo-dial-value'],
    // The press advances the phase; the ring of 5-minute labels replaces the
    // hour numbers (the interaction this capture exists to show).
    before: async () => {
      await pressTestId('dial-hour-7')
      await waitFor(tidExists('dial-minute-45'), 8000, 'minute ring after the hour press')
      const value = await evalJs(`document.querySelector('[data-testid="demo-dial-value"]')?.innerText || ""`)
      if (!String(value).includes('07:'))
        throw new Error(`dial press did not report 07:xx — panel says: ${value}`)
    },
  })

  await shot('1200-light-time-pickers-switchable', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Time pickers — switchable (dial mode)',
    status: 'ready',
    assert: ['example-time-pickers-switchable', 'switchable-toggle', 'switchable-clock-dial-hour-7'],
    scrollTo: 'example-time-pickers-switchable',
  })
  await shot('1200-light-time-pickers-switchable-input', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Time pickers — switchable (input mode)',
    status: 'ready',
    // The fields appear when the toggle is pressed, so they are asserted in
    // `before` (which runs after the scroll), not before it.
    assert: ['example-time-pickers-switchable', 'switchable-toggle'],
    scrollTo: 'example-time-pickers-switchable',
    before: async () => {
      await pressTestId('switchable-toggle')
      await waitFor(tidExists('switchable-input-hour'), 8000, 'input mode after the toggle')
    },
  })

  await shot('1200-light-time-pickers-vibrant', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Time pickers — vibrant dial',
    status: 'ready',
    assert: ['example-time-pickers-vibrant', 'vibrant-dial-hour-18-inner', 'demo-vibrant-value'],
    scrollTo: 'example-time-pickers-vibrant',
  })
  await shot('1200-light-time-pickers-vibrant-scroll', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Time pickers — vibrant scroll field',
    status: 'ready',
    assert: ['example-time-pickers-vibrant-scroll', 'vibrant-scroll-hour', 'vibrant-scroll-minute'],
    scrollTo: 'example-time-pickers-vibrant-scroll',
  })
  await shot('1200-light-time-pickers-uncontained', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Time pickers — uncontained dial',
    status: 'ready',
    assert: ['example-time-pickers-uncontained', 'uncontained-dial-hour-11', 'demo-uncontained-value'],
    scrollTo: 'example-time-pickers-uncontained',
  })
  // A fresh page for the dark scheme: `freshHome` is what re-emulates it.
  await freshHome(appUrl, 1200, 900, 'dark')
  await openDetail('components', 'time-pickers', 1200)
  await shot('1200-dark-time-pickers-dial', {
    width: 1200,
    height: 900,
    scheme: 'dark',
    page: 'Time pickers — dial (dark scheme)',
    status: 'ready',
    assert: ['example-time-pickers-dial', 'dial-hour-7'],
    scrollTo: 'example-time-pickers-dial',
  })
}

// ---------------------------------------------------------------------------
// Pixel-evidence matrix: the states the test-id captures cannot show
// ---------------------------------------------------------------------------

/**
 * Tokens -> pixels. Every check below compares what the engine PAINTED with
 * a value the library resolved: a state layer must move the fill, a hover
 * layer must leave it again, a shadow must darken the surface under an
 * elevated card and not under a filled one, a scoped scheme swap must
 * repaint the same Button, and a themed hairline must show the token's own
 * color.
 */
async function runPixelEvidence(url: string) {
  const baselineLight = COLOR_LIGHT
  // The Buttons catalog entry's literal comp-token override
  // (playground/src/entries/components/buttons.tsx OVERRIDDEN_FILL, 8-digit there
  // and 6-digit here because a decoded pixel has no alpha channel).
  const overriddenCompFill = '#00696a'

  // 1. Button state layers read off the filled Button's own pixels.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'buttons', 1200)
  await stateShot('1200-light-buttons-states', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Buttons — rest / hover / focus / pressed, sampled from pixels',
    assert: ['detail-page', 'demo-buttons-filled'],
    scrollTo: 'demo-buttons-filled',
    probe: async () => {
      const rect = await rectOf('demo-buttons-filled')
      const centre = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }

      await mouseAway()
      await settle(320)
      const rest = await cropOf(rect)

      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: centre.x, y: centre.y })
      await settle(320)
      const hover = await cropOf(rect)

      await send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: centre.x,
        y: centre.y,
        button: 'left',
        clickCount: 1,
      })
      await sleep(220)
      await pump()
      const pressed = await cropOf(rect)
      await send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: centre.x,
        y: centre.y,
        button: 'left',
        clickCount: 1,
      })

      await mouseAway()
      await settle(700)
      const released = await cropOf(rect)

      const restMode = modeColor(rest.img)
      const hoverMode = modeColor(hover.img)
      const pressedMode = modeColor(pressed.img)
      const releasedMode = modeColor(released.img)
      return {
        crops: [
          {
            name: 'rest',
            png: rest.png,
            crop: rest.crop,
            mode: restMode.hex,
          },
          {
            name: 'hover',
            png: hover.png,
            crop: hover.crop,
            mode: hoverMode.hex,
          },
          {
            name: 'pressed',
            png: pressed.png,
            crop: pressed.crop,
            mode: pressedMode.hex,
          },
          {
            name: 'released',
            png: released.png,
            crop: released.crop,
            mode: releasedMode.hex,
          },
        ],
        pixels: [
          {
            label: 'button.rest',
            hex: restMode.hex,
            share: Number(restMode.share.toFixed(2)),
          },
          {
            label: 'button.hover',
            hex: hoverMode.hex,
            share: Number(hoverMode.share.toFixed(2)),
          },
          {
            label: 'button.pressed',
            hex: pressedMode.hex,
            share: Number(pressedMode.share.toFixed(2)),
          },
          {
            label: 'button.released',
            hex: releasedMode.hex,
            share: Number(releasedMode.share.toFixed(2)),
          },
        ],
        checks: [
          {
            label: 'rest fill is the baseline primary',
            ok: restMode.share > 0.5 && restMode.hex === baselineLight.primary,
            detail: `mode ${restMode.hex} at ${(restMode.share * 100).toFixed(0)}% vs md.sys.color.primary ${baselineLight.primary}`,
          },
          {
            label: 'hover paints the 8% state layer',
            ok: hoverMode.hex !== restMode.hex,
            detail: `rest ${restMode.hex} -> hover ${hoverMode.hex}`,
          },
          {
            label: 'pressed paints its own (10%) layer',
            ok: pressedMode.hex !== restMode.hex && pressedMode.hex !== hoverMode.hex,
            detail: `hover ${hoverMode.hex} -> pressed ${pressedMode.hex}`,
          },
          {
            label: 'the layer leaves with the pointer',
            ok: releasedMode.hex === restMode.hex,
            detail: `released ${releasedMode.hex} vs rest ${restMode.hex}`,
          },
        ],
      }
    },
  })

  // 1b. Keyboard focus: the first Tab stop of the page, sampled from its own
  //     pixels — the focus layer must repaint the fill, and the fill must come
  //     back once the focus moves on.
  //
  //     Sampling the FIRST Tab stop (instead of a named Button) keeps the
  //     check independent of the runtime's tab order: the walk starts at the
  //     first focusable the viewport shows, so a Hard-coded "press Tab twice
  //     to reach X" would be pinned to one scroll position. Observed here:
  //     after scrolling an example into view, the first stop is the NEXT
  //     Button of the list (filled -> elevated, tonal -> outlined); why the
  //     scrolled-to Button itself is skipped is UNVERIFIED and not claimed.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'buttons', 1200)
  await stateShot('1200-light-buttons-focus', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Buttons — keyboard focus layer on the first Tab stop (sampled pixels)',
    assert: ['detail-page', 'demo-buttons-tonal'],
    scrollTo: 'demo-buttons-tonal',
    probe: async () => {
      await mouseAway()
      await pressTab()
      const focusedTid = await evalJs(`(() => {
        const el = document.activeElement;
        const host = el && el.closest ? el.closest('[data-testid]') : null;
        return host ? host.getAttribute('data-testid') : null;
      })()`)
      if (!focusedTid)
        throw new Error('the first Tab did not land on any test-id element')
      await settle(360)
      await scrollTo(focusedTid)
      await mouseAway()
      await settle(320)
      const focusRect = await rectOf(focusedTid)
      const focus = await cropOf(focusRect)

      // Move the focus to the next stop: the same Button is now at rest.
      await pressTab()
      await settle(420)
      await scrollTo(focusedTid)
      await mouseAway()
      await settle(320)
      const rest = await cropOf(await rectOf(focusedTid))

      const focusMode = modeColor(focus.img)
      const restMode = modeColor(rest.img)
      return {
        crops: [
          {
            name: 'focus',
            png: focus.png,
            crop: focus.crop,
            mode: focusMode.hex,
          },
          {
            name: 'rest',
            png: rest.png,
            crop: rest.crop,
            mode: restMode.hex,
          },
        ],
        pixels: [
          {
            label: 'focusStop',
            hex: focusedTid,
          },
          {
            label: 'button.keyboardFocus',
            hex: focusMode.hex,
          },
          {
            label: 'button.rest',
            hex: restMode.hex,
          },
        ],
        checks: [
          {
            label: 'the focus state layer repaints the fill',
            ok: focusMode.hex !== restMode.hex,
            detail: `${focusedTid}: rest ${restMode.hex} -> focus ${focusMode.hex}`,
          },
          {
            label: 'the fill comes back once the focus moves on',
            ok: restMode.share > 0.4,
            detail: `rest ${restMode.hex} at ${(restMode.share * 100).toFixed(0)}% of the ${focusedTid} box`,
          },
        ],
      }
    },
  })

  // 2. A scoped scheme (dynamic color) repaints the same Button.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('styles', 'dynamic-color', 1200)
  await stateShot('1200-light-dynamic-color-scope', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Dynamic color — a content-derived scheme repaints a scoped Button',
    assert: ['detail-page', 'demo-dynamic-color-button', 'demo-dynamic-color-next'],
    scrollTo: 'demo-dynamic-color-preview',
    probe: async () => {
      const beforeRect = await rectOf('demo-dynamic-color-button')
      await mouseAway()
      await settle(320)
      const before = await cropOf(beforeRect)
      await pressTestId('demo-dynamic-color-next')
      await settle(800)
      // The press scrolls the control into view: re-read the rect before the
      // second crop so both samples cover the SAME button, not a stale box.
      const afterRect = await rectOf('demo-dynamic-color-button')
      await mouseAway()
      await settle(320)
      const after = await cropOf(afterRect)
      const beforeMode = modeColor(before.img)
      const afterMode = modeColor(after.img)
      return {
        crops: [
          {
            name: 'before',
            png: before.png,
            crop: before.crop,
            mode: beforeMode.hex,
          },
          {
            name: 'after',
            png: after.png,
            crop: after.crop,
            mode: afterMode.hex,
          },
        ],
        pixels: [
          { label: 'scopedButton.before', hex: beforeMode.hex },
          { label: 'scopedButton.after', hex: afterMode.hex },
        ],
        checks: [
          {
            label: 'the scoped Button rests on the scheme primary (not the baseline one)',
            ok: beforeMode.share > 0.5 && beforeMode.hex !== baselineLight.primary,
            detail: `scoped ${beforeMode.hex} vs baseline md.sys.color.primary ${baselineLight.primary}`,
          },
          {
            label: 'switching the source color repaints the Button',
            ok: afterMode.hex !== beforeMode.hex,
            detail: `${beforeMode.hex} -> ${afterMode.hex}`,
          },
        ],
      }
    },
  })

  // 3. Elevation: a shadow darkens the surface under an elevated card and
  //    the filled card at level0 leaves it alone.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'cards', 1200)
  await stateShot('1200-light-cards-elevation', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Cards — level1 shadow pixels vs the level0 filled card',
    assert: ['detail-page', 'demo-card-elevated-static', 'demo-card-filled-static'],
    probe: async () => {
      const samples: Record<string, { shadow: string, bg: string }> = {}
      const crops: CaptureCrop[] = []
      for (const variant of ['elevated', 'filled']) {
        await scrollTo(`demo-card-${variant}-static`)
        const rect = await rectOf(`demo-card-${variant}-static`)
        const shadowRect = {
          x: rect.x + 32,
          y: rect.y + rect.height + 1,
          width: Math.max(24, rect.width - 64),
          height: 3,
        }
        const bgRect = {
          x: rect.x + 32,
          y: Math.max(0, rect.y - 14),
          width: Math.max(24, rect.width - 64),
          height: 6,
        }
        const shadow = await cropOf(shadowRect)
        const bg = await cropOf(bgRect)
        const shadowMode = modeColor(shadow.img)
        const bgMode = modeColor(bg.img)
        samples[variant] = { shadow: shadowMode.hex, bg: bgMode.hex }
        crops.push({
          name: `${variant}-under`,
          png: shadow.png,
          crop: shadow.crop,
          mode: shadowMode.hex,
        })
      }
      const elevated = samples.elevated
      const filled = samples.filled
      return {
        crops,
        pixels: [
          { label: 'elevated.under', hex: elevated.shadow },
          { label: 'elevated.surface', hex: elevated.bg },
          { label: 'filled.under', hex: filled.shadow },
          { label: 'filled.surface', hex: filled.bg },
        ],
        checks: [
          {
            label: 'the elevated card casts a shadow (its underside is not the surface)',
            ok: elevated.shadow !== elevated.bg,
            detail: `under ${elevated.shadow} vs surface ${elevated.bg}`,
          },
          {
            label: 'the level0 filled card casts none',
            ok: filled.shadow === filled.bg,
            detail: `under ${filled.shadow} vs surface ${filled.bg}`,
          },
        ],
      }
    },
  })

  // 4. A consumed component token on screen: the side-sheet divider hairline
  //    must show md.sys.color.outline, not the sheet surface.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'side-sheets', 1200)
  await stateShot('1200-light-side-sheet-divider', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Side sheets — the opt-in divider hairline (docked.divider.color)',
    assert: ['detail-page', 'demo-side-sheet-standard-divider', 'demo-side-sheet-standard'],
    scrollTo: 'demo-side-sheet-standard',
    probe: async () => {
      const rect = await rectOf('demo-side-sheet-standard-divider')
      const hairline = await cropOf({
        x: rect.x + 8,
        y: rect.y + Math.max(0, Math.floor(rect.height / 2)),
        width: Math.max(16, rect.width - 16),
        height: 1,
      })
      const surfaceRect = await rectOf('demo-side-sheet-standard')
      const surface = await cropOf({
        x: surfaceRect.x + 8,
        y: surfaceRect.y + 8,
        width: 16,
        height: 6,
      })
      const hairlineMode = modeColor(hairline.img)
      const surfaceMode = modeColor(surface.img)
      return {
        crops: [
          {
            name: 'hairline',
            png: hairline.png,
            crop: hairline.crop,
            mode: hairlineMode.hex,
          },
        ],
        pixels: [
          { label: 'divider', hex: hairlineMode.hex },
          { label: 'sheet.surface', hex: surfaceMode.hex },
        ],
        checks: [
          {
            label: 'the divider paints md.sys.color.outline',
            ok: hairlineMode.hex === baselineLight.outline,
            detail: `painted ${hairlineMode.hex} vs md.sys.color.outline ${baselineLight.outline} (sheet surface ${surfaceMode.hex})`,
          },
        ],
      }
    },
  })

  // 5. A COMPONENT-token override on screen: ONE screenshot and ONE scheme
  //    holds the same filled Button twice — the baseline instance and a
  //    sibling inside a registered MaterialThemeProvider that overrides
  //    md.comp.button.filled.container.color. The fill delta is the override;
  //    a scheme swap would repaint the whole page, not one button.
  await freshHome(url, 1200, 900, 'light')
  await openDetail('components', 'buttons', 1200)
  await stateShot('1200-light-comp-token-override', {
    width: 1200,
    height: 900,
    scheme: 'light',
    page: 'Buttons — one comp-token override repainting one filled Button beside its baseline twin',
    assert: [
      'detail-page',
      'demo-comp-override-control',
      'demo-comp-override-themed',
    ],
    scrollTo: 'example-buttons-comp-token-override',
    probe: async () => {
      await mouseAway()
      await settle(320)
      const control = await cropOf(await rectOf('demo-comp-override-control'))
      const themed = await cropOf(await rectOf('demo-comp-override-themed'))
      const controlMode = modeColor(control.img)
      const themedMode = modeColor(themed.img)
      return {
        crops: [
          {
            name: 'baseline',
            png: control.png,
            crop: control.crop,
            mode: controlMode.hex,
          },
          {
            name: 'overridden',
            png: themed.png,
            crop: themed.crop,
            mode: themedMode.hex,
          },
        ],
        pixels: [
          {
            label: 'filled.baseline',
            hex: controlMode.hex,
            share: Number(controlMode.share.toFixed(2)),
          },
          {
            label: 'filled.overridden',
            hex: themedMode.hex,
            share: Number(themedMode.share.toFixed(2)),
          },
        ],
        checks: [
          {
            label: 'the baseline filled Button still paints md.sys.color.primary',
            ok: controlMode.share > 0.5 && controlMode.hex === baselineLight.primary,
            detail: `mode ${controlMode.hex} at ${(controlMode.share * 100).toFixed(0)}% vs md.sys.color.primary ${baselineLight.primary}`,
          },
          {
            label: 'the themed sibling paints the overridden md.comp.button.filled.container.color',
            ok: themedMode.share > 0.5 && themedMode.hex === overriddenCompFill,
            detail: `mode ${themedMode.hex} at ${(themedMode.share * 100).toFixed(0)}% vs override ${overriddenCompFill}`,
          },
          {
            label: 'the same scheme page holds both fills',
            ok: controlMode.hex !== themedMode.hex,
            detail: `baseline ${controlMode.hex} vs overridden ${themedMode.hex}`,
          },
        ],
      }
    },
  })
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function gitHead() {
  const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: REPO, encoding: 'utf8' })
  return r.status === 0
    ? r.stdout.trim()
    : 'unknown'
}

function gitDirty() {
  // Dirty means tracked APP/source changes: the tool itself and its generated
  // evidence do not change the built app, and artifacts are untracked output.
  const r = spawnSync(
    'git',
    [
      'status',
      '--porcelain',
      '--untracked-files=no',
      '--',
      '.',
      ':(exclude)artifacts',
      ':(exclude)tools',
    ],
    { cwd: REPO, encoding: 'utf8' },
  )
  return r.status === 0
    ? r.stdout.trim().length > 0
    : true
}

let failure = null
try {
  packageWeb()

  rmSync(ARTIFACTS, { recursive: true, force: true })
  mkdirSync(ARTIFACTS, { recursive: true })

  appUrl = await startServer()
  console.log(`serving ${OUT_DIR} at ${appUrl}`)

  const { exe, portFile } = launchChrome()
  console.log(`launched ${exe} (profile ${profileDir})`)
  const port = await waitChromePort(portFile)
  await connect(await pageWebSocketUrl(port))
  console.log(`CDP attached on 127.0.0.1:${port}`)

  await runMatrix(appUrl)
  await runPixelEvidence(appUrl)
  console.log(`ALL CAPTURES PASSED — ${passedCount} screenshots`)
}
catch (err) {
  failure = err instanceof Error
    ? err.message
    : String(err)
  console.error(`CATALOG VISUAL FAIL — ${failure}`)
}
finally {
  const manifest = {
    gitHead: gitHead(),
    gitDirty: gitDirty(),
    generatedAt: new Date().toISOString(),
    pass: failure === null && captures.length > 0,
    ...(failure
      ? { error: failure }
      : {}),
    captures,
  }
  try {
    mkdirSync(ARTIFACTS, { recursive: true })
    writeFileSync(join(ARTIFACTS, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
    console.log(`manifest ${join(ARTIFACTS, 'manifest.json')} (pass=${manifest.pass})`)
  }
  catch (err) {
    console.error(`could not write manifest: ${err instanceof Error
      ? err.message
      : String(err)}`)
  }
  await cleanup()
  console.log('cleanup complete: Chrome stopped, temp profile removed, static server closed')
}

if (failure)
  process.exitCode = 1
