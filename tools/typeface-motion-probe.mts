#!/usr/bin/env node
/**
 * typeface-motion-probe.mts — focused REAL-HOST evidence for two chains that
 * headless `nsh/test` cannot read:
 *
 * 1. TYPEFACE. `packages/native-shell-material/tests/fixtures/typeface-motion-probe.tsx` renders two
 *    Texts whose styles are `md.sys.type.displayLarge()` (brand slot) and
 *    `md.sys.type.bodyLarge()` (plain slot), both forced to the same size /
 *    line height / tracking, so the only variable is the family the token
 *    chain resolved. It packages the fixture for the web target, drives it
 *    over CDP, and reads:
 *      - the DOM's computed `font-family` before/after a provider override of
 *        `ref.typeface.{brand,plain}` (the same mounted elements),
 *      - the rendered text width (Range), compared with a canvas measurement
 *        of the SAME computed font shorthand — so this is glyph metrics, not
 *        just "the CSS string says so",
 *      - `document.fonts.check` availability of the two chosen installed
 *        families (Times New Roman / Courier New, deliberately different
 *        metrics).
 *
 * 2. MOTION STYLE. The same fixture mounts a FloatingToolbar, whose container
 *    style spreads `springTransition(springFrom(md, "fastSpatial"))` in JSX.
 *    The probe reads its computed `transition-duration` before and after a
 *    `sys.motion.spring.fast.spatial` override: 240 ms (expressive data:
 *    stiffness 800, ζ 0.6) → 290 ms (override: stiffness 400, ζ 1.0). A
 *    body-cached projection would keep 240 ms.
 *
 * Also toggles back, proving the reading scope — not a sticky first value.
 *
 * EVIDENCE BOUNDARY: the web host is a real platform DOM renderer, but it is
 * not AppKit/GTK; the native font channels and a pixel-level face comparison
 * stay unverified here. The report records computed CSS, canvas text metrics
 * of the same font shorthand, and an element screenshot path; it does not
 * claim the native host paints identically.
 *
 * Output: artifacts/w16/typeface-motion-probe.json + before/after PNGs.
 * Exit 0 only when every check passes.
 *
 * Env: SKIP_BUILD=1 reuse `.nsh/out/nsh-md3e-library-fixtures`
 *      CHROME_PATH=/path/to/chrome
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
const ENTRY = 'packages/native-shell-material/tests/fixtures/typeface-motion-probe.tsx'
const OUT_DIR = join(REPO, '.nsh', 'out', 'nsh-md3e-library-fixtures')
const ARTIFACTS = join(REPO, 'artifacts', 'w16')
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
    if (alive())
      groupKill('SIGKILL')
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
  if (chrome?.pid) {
    try {
      if (process.platform === 'win32') {
        spawnSync('taskkill', [
          '/pid',
          String(chrome.pid),
          '/T',
          '/F',
        ], { stdio: 'ignore' })
      }
      else {
        process.kill(-chrome.pid, 'SIGKILL')
      }
    }
    catch {}
  }
})

// ---------------------------------------------------------------------------
// Build + static server
// ---------------------------------------------------------------------------

function packageWeb() {
  if (SKIP_BUILD) {
    console.log('SKIP_BUILD=1 — reusing .nsh/out/nsh-md3e-library-fixtures')
  }
  else {
    console.log(`packaging ${ENTRY} --target web …`)
    const r = spawnSync('nsh', ['package', ENTRY, '--target', 'web'], { cwd: REPO, stdio: 'inherit' })
    if (r.error)
      throw new Error(`could not run nsh: ${r.error.message}`)
    if (r.status !== 0)
      throw new Error(`nsh package failed with exit ${r.status}`)
  }
  if (!existsSync(join(OUT_DIR, 'index.html')))
    throw new Error(`packaged web build missing: ${join(OUT_DIR, 'index.html')}`)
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
// Headless Chrome over CDP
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
  profileDir = mkdtempSync(join(tmpdir(), 'nsh-typeface-probe-'))
  chrome = spawn(exe, [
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
    '--window-size=1000,700',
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
  chrome.once('exit', (code) => {
    if (code && code !== 0)
      chromeErr.push(`chrome exited ${code}\n`)
  })
  return join(profileDir, 'DevToolsActivePort')
}

async function waitChromePort(portFile: string) {
  const deadline = Date.now() + 20000
  while (Date.now() < deadline) {
    if (chrome && chrome.exitCode !== null)
      throw new Error(`Chrome exited before CDP was ready (${chrome.exitCode}):\n${chromeErr.join('').slice(-2000)}`)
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
  if (r.exceptionDetails)
    throw new Error(`page eval failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? ''}`)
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

async function clickTestId(tid: string) {
  await waitFor(`!!document.querySelector('[data-testid="${tid}"]')`, 15000, `test id ${tid}`)
  const rect = JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="${tid}"]');
    if (!el) return "null";
    const b = el.getBoundingClientRect();
    return JSON.stringify({ x: Math.max(1, Math.min(b.x + b.width / 2, window.innerWidth - 2)), y: Math.max(1, Math.min(b.y + b.height / 2, window.innerHeight - 2)) });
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
  await sleep(80)
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  })
  await pump()
  await sleep(350)
}

// ---------------------------------------------------------------------------
// Probe
// ---------------------------------------------------------------------------

/**
 * Reads both consumers in one page turn; `same` compares node identity with
 * the snapshot stored on `window.__probeBefore`.
 */
const READ = `(() => {
  const byTid = (tid) => document.querySelector('[data-testid="' + tid + '"]');
  // nsh-web renders a Text as a container with the glyphs in a nested span;
  // the span carries the resolved font, so read the innermost text element.
  const textNodeOf = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if ((node.textContent || '').trim()) return node;
    }
    return null;
  };
  const metrics = (el) => {
    const node = textNodeOf(el) || el;
    const target = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    const range = document.createRange();
    range.selectNode(node);
    const cs = getComputedStyle(target);
    const font = { weight: cs.fontWeight, style: cs.fontStyle, size: cs.fontSize, family: cs.fontFamily };
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = font.style + ' ' + font.weight + ' ' + font.size + ' ' + font.family;
    return {
      font,
      width: range.getBoundingClientRect().width,
      canvasWidth: ctx.measureText(node.textContent.trim()).width,
    };
  };
  const display = byTid('probe-display');
  const body = byTid('probe-body');
  const toolbar = byTid('probe-toolbar');
  if (!display || !body || !toolbar) return JSON.stringify({ missing: true });
  const toolbarStyle = getComputedStyle(toolbar);
  const same = window.__probeBefore
    ? window.__probeBefore.display === display && window.__probeBefore.body === body && window.__probeBefore.toolbar === toolbar
    : null;
  window.__probeBefore = window.__probeBefore || { display, body, toolbar };
  return JSON.stringify({
    same,
    state: byTid('probe-state') ? byTid('probe-state').innerText : null,
    display: metrics(display),
    body: metrics(body),
    toolbar: {
      transitionDuration: toolbarStyle.transitionDuration,
      transitionTimingFunction: toolbarStyle.transitionTimingFunction,
    },
    fonts: {
      brand: document.fonts.check('20px "Times New Roman"'),
      plain: document.fonts.check('20px "Courier New"'),
    },
  });
})()`

const wantFamily = (font: { family: string }, family: string) => font.family.includes(family)
function ms(duration: unknown) {
  const first = String(duration).split(',')[0].trim()
  return first.endsWith('ms')
    ? Number.parseFloat(first)
    : Number.parseFloat(first) * 1000
}

function check(condition: unknown, message: string, failures: string[]) {
  if (!condition)
    failures.push(message)
}

async function shot(path: string) {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(path, Buffer.from(r.data, 'base64'))
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true })
  packageWeb()
  const url = await startServer()
  const portFile = launchChrome()
  const port = await waitChromePort(portFile)
  const wsUrl = await pageWebSocketUrl(port)
  await connect(wsUrl)
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1000,
    height: 700,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await send('Page.navigate', { url })
  await waitFor(`!!document.querySelector('[data-testid="probe-display"]') && !!document.querySelector('[data-testid="probe-toolbar"]')`, 30000, 'probe fixture')
  await sleep(600)

  const before = JSON.parse(await evalJs(READ))
  if (before.missing)
    throw new Error('probe elements missing after mount')
  await shot(join(ARTIFACTS, 'typeface-motion-before.png'))

  await clickTestId('probe-toggle')
  await waitFor(`document.querySelector('[data-testid="probe-state"]')?.innerText === 'override on'`, 10000, 'override on')
  await sleep(500)
  const after = JSON.parse(await evalJs(READ))
  await shot(join(ARTIFACTS, 'typeface-motion-after.png'))

  await clickTestId('probe-toggle')
  await waitFor(`document.querySelector('[data-testid="probe-state"]')?.innerText === 'override off'`, 10000, 'override off')
  await sleep(500)
  const restored = JSON.parse(await evalJs(READ))

  const failures: string[] = []
  // Same mounted elements throughout (not a remount that could hide a cache).
  check(after.same === true, 'the themed nodes are the SAME DOM elements after the override', failures)
  check(restored.same === true, 'the nodes survive the toggle back', failures)

  // TYPEFACE: before both are the host face; after brand/plain diverge.
  check(before.display.font.family === before.body.font.family, `before, both rows resolve the same host face (${before.display.font.family} vs ${before.body.font.family})`, failures)
  check(Math.abs(before.display.width - before.body.width) < 1, `before, equal text at equal size tracks equal (${before.display.width} vs ${before.body.width})`, failures)
  check(wantFamily(after.display.font, 'Times New Roman'), `after, display* resolves the BRAND slot (${after.display.font.family})`, failures)
  check(wantFamily(after.body.font, 'Courier New'), `after, body* resolves the PLAIN slot (${after.body.font.family})`, failures)
  check(!wantFamily(after.body.font, 'Times New Roman'), 'after, the brand family does NOT leak into a plain row', failures)
  check(Math.abs(after.display.width - after.body.width) > 3, `after, the two faces have different rendered metrics (${after.display.width} vs ${after.body.width})`, failures)
  // Canvas measures the SAME computed shorthand: the widths are glyph metrics
  // of that family, not just a CSS string.
  check(Math.abs(after.display.canvasWidth - after.display.width) < 1.5, `display glyph width agrees with canvas for its computed font (${after.display.canvasWidth} vs ${after.display.width})`, failures)
  check(Math.abs(after.body.canvasWidth - after.body.width) < 1.5, `body glyph width agrees with canvas for its computed font (${after.body.canvasWidth} vs ${after.body.width})`, failures)
  check(after.fonts.brand && after.fonts.plain, 'both chosen families are available to the renderer', failures)
  // Toggled back: the host face returns.
  check(restored.display.font.family === before.display.font.family, `toggled back, display returns to the host face (${restored.display.font.family})`, failures)
  check(restored.body.font.family === before.body.font.family, `toggled back, body returns to the host face (${restored.body.font.family})`, failures)

  // MOTION STYLE: the toolbar's real transition-duration re-reads the scope.
  check(ms(before.toolbar.transitionDuration) === 240, `baseline expressive fastSpatial projects 240 ms (${before.toolbar.transitionDuration})`, failures)
  check(ms(after.toolbar.transitionDuration) === 290, `overridden toolbar spring projects 290 ms (${after.toolbar.transitionDuration})`, failures)
  check(ms(restored.toolbar.transitionDuration) === 240, `toggled back, the toolbar returns to 240 ms (${restored.toolbar.transitionDuration})`, failures)

  const report = {
    tool: 'tools/typeface-motion-probe.mts',
    entry: ENTRY,
    generatedAt: new Date().toISOString(),
    boundary: 'web platform host (DOM); AppKit/GTK native font painting and pixel-level face identity are NOT covered',
    fonts: after.fonts,
    before,
    after,
    restored,
    checks: {
      passed: failures.length === 0,
      failures,
    },
  }
  writeFileSync(join(ARTIFACTS, 'typeface-motion-probe.json'), `${JSON.stringify(report, null, 2)}\n`)
  console.log(JSON.stringify(report, null, 2))
  if (failures.length > 0) {
    for (const failure of failures)
      console.error(`FAIL: ${failure}`)
    throw new Error(`${failures.length} probe check(s) failed`)
  }
  console.log('typeface + motion-style probe: all checks passed')
}

main()
  .then(() => cleanup().then(() => process.exit(0)))
  .catch(async (err) => {
    console.error(err?.stack ?? String(err))
    await cleanup()
    process.exit(1)
  })
