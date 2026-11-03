#!/usr/bin/env node
/**
 * probe-buttons-a11y.mts — REAL Web DOM accessibility verification for the
 * Button toggle fix (the check the headless suite cannot run: the actual
 * ARIA attributes the nsh web runtime writes).
 *
 * The defect (found at acceptance of 795fa8d): a `Button` with
 * `accessibilityState.checked` still rendered `role="button"` — and the
 * web mapping writes checked as `aria-checked`, giving the INVALID
 * `role="button" aria-checked=…` combo (ARIA's button role has no checked
 * state; the W3C APG button pattern expresses toggles with
 * `aria-pressed`, which nsh v0.3.0 has no pressed state for). The fix:
 * an engaged toggle reports the `checkbox` role + checked — valid on
 * every platform mapping and androidx ToggleButton's own choice
 * (Role.Checkbox).
 *
 * This script packages App.tsx for the web target, serves the build,
 * launches a fresh headless Chrome and asserts IN THE LIVE DOM:
 *   1. the unselected toggle: role=checkbox, aria-checked="false",
 *      no aria-pressed (nsh v0.3.0 cannot set it; nothing may rely on it)
 *   2. pressing it flips aria-checked to "true" and back, role stable
 *   3. the resting-selected toggles: role=checkbox, aria-checked="true"
 *   4. plain buttons keep role="button" with NO aria-checked/aria-pressed
 *      (and no stray aria-selected) — normal semantics untouched
 *   5. keyboard activation still works for BOTH roles (focused element +
 *      Enter presses; pressability is pressable-based, not role-based)
 *   6. page-wide: zero [role="button"][aria-checked] elements remain on
 *      the entry page (the invalid combo); zero [role="button"]
 *      [aria-pressed] too — not because that combo is invalid (it is the
 *      W3C APG toggle pattern), but because this checkbox implementation
 *      must not rely on the attribute nsh v0.3.0 cannot set
 *
 * Same lifecycle ownership as catalog-visual.mts: it packages, serves on
 * an ephemeral 127.0.0.1 port, launches its own headless Chrome with a
 * temporary profile and cleans everything up. Exit 0 only when every
 * assertion held; exit 1 on the first failed assertion (with the actual
 * attribute values printed).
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
    console.log('packaging App.tsx --target web …')
    const r = spawnSync('nsh', [
      'package',
      'App.tsx',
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
  profileDir = mkdtempSync(join(tmpdir(), 'nsh-buttons-a11y-'))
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
    '--window-size=1280,900',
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
    return JSON.stringify({ x: Math.max(1, Math.min(b.x + b.width / 2, innerWidth - 2)), y: Math.max(1, Math.min(b.y + b.height / 2, innerHeight - 2)) });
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

/** The live ARIA attribute set of one test id, as the DOM reports it. */
function a11yOf(tid: string) {
  return evalJs(`(() => {
  const el = document.querySelector('[data-testid="${tid}"]');
  if (!el) return null;
  return {
    role: el.getAttribute("role"),
    checked: el.getAttribute("aria-checked"),
    pressed: el.getAttribute("aria-pressed"),
    selected: el.getAttribute("aria-selected"),
    disabled: el.getAttribute("aria-disabled"),
    tabindex: el.getAttribute("tabindex"),
  };
})()`)
}

/**
 * Focus a test id's element and press Enter through the real input
 * pipeline (the web runtime presses a focused pressable on Enter).
 */
async function pressEnterOn(tid: string) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]').focus()`)
  await pump()
  await sleep(120)
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13,
      text: type === 'keyDown'
        ? '\r'
        : undefined,
    })
    await pump()
    await sleep(150)
  }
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

const pageText = () => evalJs(`document.body.innerText`)

async function main() {
  packageWeb()
  const url = await startServer()
  const { portFile } = launchChrome()
  const port = await waitChromePort(portFile)
  await connect(await pageWebSocketUrl(port))

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await send('Page.navigate', { url })
  await waitFor(tidExists('index-page'), 30000, 'Components index')
  await clickTestId('entry-buttons')
  await waitFor(tidExists('detail-page'), 15000, 'Buttons detail page')
  await sleep(300)

  console.log('\nButtons toggle a11y — live web DOM ([data-testid] elements):')

  // 1. The unselected toggle: a checkbox that reports unchecked — and the
  //    invalid button+aria-checked combo is gone.
  let a = await a11yOf('demo-buttons-toggle-filled')
  check('unselected toggle: role=checkbox', a?.role === 'checkbox', a)
  check('unselected toggle: aria-checked=false', a?.checked === 'false', a)
  check('unselected toggle: no aria-pressed', a?.pressed === null, a)
  check('unselected toggle: no aria-selected', a?.selected === null, a)

  // 2. Pressing flips aria-checked; the role stays a checkbox.
  await clickTestId('demo-buttons-toggle-filled')
  a = await a11yOf('demo-buttons-toggle-filled')
  check('after press: still role=checkbox', a?.role === 'checkbox', a)
  check('after press: aria-checked=true', a?.checked === 'true', a)
  check('after press: state caption reads selected', (await pageText()).includes('Filled toggle: selected'), null)
  await clickTestId('demo-buttons-toggle-filled')
  a = await a11yOf('demo-buttons-toggle-filled')
  check('after second press: aria-checked=false again', a?.checked === 'false', a)
  check('after second press: caption reads unselected', (await pageText()).includes('Filled toggle: unselected'), null)

  // 3. The resting-selected toggles report checked.
  a = await a11yOf('demo-buttons-toggle-filled-selected')
  check('resting-selected toggle: role=checkbox + aria-checked=true', a?.role === 'checkbox' && a?.checked === 'true', a)
  a = await a11yOf('demo-buttons-toggle-outlined-selected')
  check('resting-selected outlined toggle: role=checkbox + aria-checked=true', a?.role === 'checkbox' && a?.checked === 'true', a)

  // 4. Plain buttons keep button semantics — no checked/pressed state.
  a = await a11yOf('demo-buttons-filled')
  check('plain filled: role=button', a?.role === 'button', a)
  check('plain filled: no aria-checked', a?.checked === null, a)
  check('plain filled: no aria-pressed', a?.pressed === null, a)
  check('plain filled: no aria-selected', a?.selected === null, a)
  a = await a11yOf('demo-buttons-size-md')
  check('plain sizes md: role=button, no aria-checked', a?.role === 'button' && a?.checked === null, a)

  // 5. Keyboard: a focused toggle still presses on Enter (pressability is
  //    pressable-based, not role-based).
  await pressEnterOn('demo-buttons-toggle-filled')
  a = await a11yOf('demo-buttons-toggle-filled')
  check('keyboard Enter on focused toggle: aria-checked flips to true', a?.checked === 'true', a)
  await pressEnterOn('demo-buttons-toggle-filled')
  a = await a11yOf('demo-buttons-toggle-filled')
  check('keyboard Enter again: aria-checked back to false', a?.checked === 'false', a)
  await pressEnterOn('demo-buttons-filled')
  check('keyboard Enter on plain button still presses it', (await pageText()).includes('Pressed: 1'), null)

  // 6. Page-wide: the invalid combos are gone from the whole entry page.
  const stray = await evalJs(`(() => ({
    buttonChecked: document.querySelectorAll('[role="button"][aria-checked]').length,
    // Valid per the W3C APG toggle-button pattern — this checkbox
    // implementation just never produces it (nothing may rely on it).
    buttonPressed: document.querySelectorAll('[role="button"][aria-pressed]').length,
    checkboxes: document.querySelectorAll('[role="checkbox"]').length,
  }))()`)
  check('no [role=button][aria-checked] anywhere on the page (invalid combo)', stray.buttonChecked === 0, stray)
  check('nothing relies on [role=button][aria-pressed] (unused by this implementation)', stray.buttonPressed === 0, stray)
  check('the page exposes checkbox-role toggles', stray.checkboxes >= 6, stray)

  console.log(`\n${failed === 0
    ? 'PASS'
    : 'FAIL'}: ${failed === 0
    ? 'all assertions held in the live web DOM'
    : `${failed} assertion(s) failed`}`)
  await cleanup()
  process.exit(failed === 0
    ? 0
    : 1)
}

try {
  await main()
}
catch (err) {
  console.error(`\nFAIL: ${err instanceof Error
    ? err.message
    : String(err)}`)
  await cleanup()
  process.exit(1)
}
