#!/usr/bin/env node
/**
 * probe-menu-a11y.mts — REAL Web DOM verification for the Menu family's
 * accessibility contract (what the headless suite cannot read: the ARIA
 * attributes the web runtime writes and where the DOM focus goes).
 *
 * The headless `nsh/test` API reads roles and labels but has no
 * `accessibilityState` accessor, and `setAccessibilityFocus` is a platform
 * command (on the web the runtime maps it to `element.focus()`, so the DOM
 * proves it). This script packages `playground/App.tsx` for the web target,
 * serves the build, launches a fresh headless Chrome and asserts IN THE LIVE
 * DOM:
 *   1. the panel is role=menu; a selection row is a menuitemradio with
 *      aria-checked true/false, a plain action row a menuitem;
 *   2. opening a menu moves the DOM focus to its FIRST row
 *      (menus/accessibility.md §Focus: "When a menu opens, focus should be
 *      placed on the first menu item"), and that row shows NO focus ring:
 *      the ring is the KEYBOARD focus indicator, so a pointer open shows the
 *      state layer alone and the first key after it paints the ring
 *      (foundations/interaction/states/applying-states.md §Focused);
 *   3. a submenu trigger reports aria-expanded=false/true as its panel
 *      opens;
 *   4. the exposed dropdown is a labelled role=combobox whose
 *      aria-expanded follows the menu;
 *   5. the EDITABLE autocomplete keeps the focus in its input while the
 *      menu filters (`focusOnOpen={false}` — menus/guidelines.md §Filtering:
 *      "As someone types, the list of menu options filters"), so typing
 *      continues after the menu opened;
 *   6. the FAB menu opens with the focus on its close button (the persistent
 *      FAB — fab-menu/accessibility.md §Initial focus: "initial focus remains
 *      on the close button"), Tab then walks the items from the top down, the
 *      rows/labels/states are live, and Escape returns the focus to the close
 *      button;
 *   7. dialogs: the card is the named container (the scrim is hidden), the
 *      open pass focuses the first interactive element (the first action, the
 *      form field passed as `initialFocus`, or the full-screen close button —
 *      dialogs/accessibility.md §Initial focus).
 *
 * Same lifecycle ownership as the other probes: it packages, serves on an
 * ephemeral 127.0.0.1 port, launches its own headless Chrome with a
 * temporary profile and cleans everything up. Exit 0 only when every
 * assertion held; exit 1 on the first failed assertion (with the actual
 * value printed).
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

/** The live ARIA attribute set of one test id, as the DOM reports it. */
function a11yOf(tid: string) {
  return evalJs(`(() => {
  const el = document.querySelector('[data-testid="${tid}"]');
  if (!el) return null;
  return {
    role: el.getAttribute("role"),
    label: el.getAttribute("aria-label"),
    checked: el.getAttribute("aria-checked"),
    selected: el.getAttribute("aria-selected"),
    expanded: el.getAttribute("aria-expanded"),
    disabled: el.getAttribute("aria-disabled"),
    tabindex: el.getAttribute("tabindex"),
  };
})()`)
}

const pageText = () => evalJs(`document.body.innerText`)

/** The `data-testid` of the element the DOM focus is on (else its tag). */
function activeTestId() {
  return evalJs(`(() => {
  const el = document.activeElement;
  if (!el) return null;
  return el.getAttribute("data-testid") ?? el.tagName;
})()`)
}

/**
 * The painted focus ring of one test id: an nsh focus indicator is an
 * `outline` on the view (`menuFocusIndicator`), so a ring that is not the
 * keyboard's reports `outline-style: none` (nothing paints, whatever width the
 * browser leaves on the shorthand).
 */
function ringOf(tid: string) {
  return evalJs(`(() => {
  const el = document.querySelector('[data-testid="${tid}"]');
  if (!el) return null;
  const s = getComputedStyle(el);
  return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor };
})()`)
}

/** The painted background of one test id (the focus STATE LAYER check). */
function bgOf(tid: string) {
  return evalJs(`(() => {
  const el = document.querySelector('[data-testid="${tid}"]');
  return el ? getComputedStyle(el).backgroundColor : null;
})()`)
}

/** Whether the DOM focus is on the input inside `box` (a TextField's test id). */
function focusInField(box: string) {
  return evalJs(`(() => {
  const el = document.activeElement;
  const field = document.querySelector('[data-testid="${box}"]');
  return !!(el && field && field.contains(el) && el.tagName === "INPUT");
})()`)
}

const fieldValue = (box: string) => evalJs(`document.querySelector('[data-testid="${box}"] input')?.value ?? null`)

/** Focus the input inside `box` and insert text through the real input path. */
async function typeIntoField(box: string, text: string) {
  const focused = await evalJs(`(() => {
  const el = document.querySelector('[data-testid="${box}"] input');
  if (!el) return false;
  el.focus();
  return document.activeElement === el;
})()`)
  if (!focused)
    throw new Error(`cannot focus the input inside ${box}`)
  await send('Input.insertText', { text })
  await pump()
  await sleep(350)
}

/** Focus a row by test id and press Return through the real input pipeline. */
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
  await sleep(300)
}

async function pressEscape() {
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    })
    await pump()
    await sleep(120)
  }
  await sleep(300)
}

async function pressKey(key: string, code: string, vk: number) {
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      key,
      code,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
    })
    await pump()
    await sleep(120)
  }
  await sleep(300)
}

async function pressTab(shift = false) {
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
      nativeVirtualKeyCode: 9,
      modifiers: shift
        ? 8
        : 0,
    })
    await pump()
    await sleep(120)
  }
  await sleep(300)
}

/** Park the pointer in a corner: a panel that appears under it would hover. */
async function movePointerAway() {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 896 })
  await sleep(200)
}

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
  await clickTestId('entry-menus')
  await waitFor(tidExists('detail-page'), 15000, 'Menus detail page')
  await sleep(300)

  console.log('\nMenu family a11y — live web DOM ([data-testid] elements):')

  // 1. The basic menu: role=menu, radio rows with aria-checked, and the
  //    open edge moving the DOM focus to the first item.
  await movePointerAway()
  await clickTestId('demo-menu-open')
  await waitFor(tidExists('demo-menu-list'), 15000, 'basic menu rows')
  await movePointerAway()
  await sleep(400)
  check('panel role=menu', (await a11yOf('demo-menu'))?.role === 'menu', await a11yOf('demo-menu'))
  let row = await a11yOf('demo-menu-list')
  check('selection row role=menuitemradio', row?.role === 'menuitemradio', row)
  check('selection row aria-checked=true', row?.checked === 'true', row)
  check('selection row names the label', row?.label === 'List view', row)
  row = await a11yOf('demo-menu-grid')
  check('unselected row aria-checked=false', row?.checked === 'false', row)
  const active = await activeTestId()
  check('open moves the focus to the first menu item', active === 'demo-menu-list', active)
  // 1b. The open pass' focus is the MOUSE's: it moves the focus into the panel
  //     (menus/accessibility.md §Focus) and shows NO ring — the hub names the
  //     ring the KEYBOARD focus indicator (foundations/interaction/states/
  //     applying-states.md §Focused › Keyboard focus indicator), and the engine
  //     reports `focus-visible` only for a focus the keyboard moved.
  let ring = await ringOf('demo-menu-list')
  // No ring paints: `outline-style` stays `none` (the browser's own `outline:
  // none` leaves a 3px width behind, which paints nothing).
  check('a pointer-open row shows no focus ring', ring?.style !== 'solid', ring)
  // ... while the focus STATE LAYER is there (it follows `focus:`, so the
  // pointer-moved row is still marked; the unfocused row under it is not).
  const restBg = await bgOf('demo-menu-grid')
  check('an unfocused row paints no layer', restBg === 'rgba(0, 0, 0, 0)', restBg)
  // ... and the first key after it shows the ring (the engine's rule: a key
  // typed while the focus does not show makes it show).
  await pressKey('ArrowDown', 'ArrowDown', 40)
  const moved = await activeTestId()
  check('ArrowDown moves the menu focus', moved === 'demo-menu-grid', moved)
  ring = await ringOf(moved ?? 'demo-menu-grid')
  // The ring is the token's: 3dp `secondary` (#625b71 → rgb(98, 91, 113)).
  check(
    'a keyboard-moved row shows the ring',
    ring?.style === 'solid' && ring?.width === '3px' && ring?.color === 'rgb(98, 91, 113)',
    ring,
  )
  const focusBg = await bgOf('demo-menu-grid')
  check('the focused row paints its state layer', focusBg !== 'rgba(0, 0, 0, 0)', focusBg)
  await pressKey('ArrowUp', 'ArrowUp', 38)
  await pressEscape()
  await waitFor(`!${tidExists('demo-menu-list')}`, 15000, 'basic menu closed')

  // 2. The submenu trigger reports aria-expanded as its panel opens, and the
  //    open pass does not cascade a submenu open just by placing the focus.
  await movePointerAway()
  await clickTestId('demo-menu-cascade-open')
  await waitFor(tidExists('demo-menu-cascade-spacing'), 15000, 'cascade menu rows')
  await movePointerAway()
  await sleep(400)
  let trigger = await a11yOf('demo-menu-cascade-spacing')
  check('submenu trigger role=menuitem', trigger?.role === 'menuitem', trigger)
  check('the open pass places the focus on the first row', (await activeTestId()) === 'demo-menu-cascade-spacing', await activeTestId())
  check('placing the focus does not open the submenu', trigger?.expanded === null && !(await evalJs(tidExists('demo-menu-cascade-sub'))), trigger)
  await pressEnterOn('demo-menu-cascade-spacing')
  await waitFor(tidExists('demo-menu-cascade-sub'), 15000, 'submenu panel')
  trigger = await a11yOf('demo-menu-cascade-spacing')
  check('Enter opens the submenu (aria-expanded=true)', trigger?.expanded === 'true', trigger)
  check('the submenu panel is a menu', (await a11yOf('demo-menu-cascade-sub'))?.role === 'menu', await a11yOf('demo-menu-cascade-sub'))
  await pressEscape()
  await waitFor(`!${tidExists('demo-menu-cascade')}`, 15000, 'cascade menu closed')

  // 3. The exposed dropdown: one labelled combobox whose aria-expanded
  //    follows the menu; the open edge focuses the first option.
  await movePointerAway()
  await clickTestId('demo-menu-exposed')
  await waitFor(tidExists('demo-menu-exposed-opt-0'), 15000, 'exposed options')
  await sleep(400)
  let combo = await a11yOf('demo-menu-exposed')
  check('exposed trigger role=combobox, labelled Fruit', combo?.role === 'combobox' && combo?.label === 'Fruit', combo)
  check('exposed trigger aria-expanded=true', combo?.expanded === 'true', combo)
  check('exposed menu focuses its first option', (await activeTestId()) === 'demo-menu-exposed-opt-0', await activeTestId())
  await pressEscape()
  await waitFor(`!${tidExists('demo-menu-exposed-opt-0')}`, 15000, 'exposed menu closed')
  combo = await a11yOf('demo-menu-exposed')
  check('aria-expanded leaves when the menu closes', combo?.expanded === null, combo)

  // 4. The editable autocomplete: the input keeps the DOM focus while the
  //    menu filters, so typing continues after the menu opened.
  await movePointerAway()
  await clickTestId('demo-menu-editable')
  await waitFor(tidExists('demo-menu-editable-opt-0'), 15000, 'autocomplete options')
  await sleep(400)
  combo = await a11yOf('demo-menu-editable')
  check('autocomplete trigger role=combobox, labelled Search fruit', combo?.role === 'combobox' && combo?.label === 'Search fruit', combo)
  check('autocomplete trigger aria-expanded=true', combo?.expanded === 'true', combo)
  check('the open menu leaves the focus in the editable field', await focusInField('demo-menu-editable-field'), await activeTestId())
  await typeIntoField('demo-menu-editable-field', 'Ban')
  check('typing reaches the field while the menu is open', (await fieldValue('demo-menu-editable-field')) === 'Ban', await fieldValue('demo-menu-editable-field'))
  check('the focus stays in the field after typing', await focusInField('demo-menu-editable-field'), await activeTestId())
  const radios = await evalJs(`document.querySelectorAll('[role="menuitemradio"]').length`)
  check('the list narrowed to the one match', radios === 1, radios)
  // Committing the match: the caption records the choice and the menu closes.
  await clickTestId('demo-menu-editable-opt-0')
  await waitFor(`!${tidExists('demo-menu-editable-opt-0')}`, 15000, 'autocomplete menu closed after the choice')
  await waitFor(`document.body.innerText.includes('Selected: Banana')`, 15000, 'the choice caption')
  check('choosing the row commits the value', (await pageText()).includes('Selected: Banana'), null)
  // Re-opened, the caller's committed value is the one checked radio.
  await movePointerAway()
  await clickTestId('demo-menu-editable')
  await waitFor(tidExists('demo-menu-editable-opt-0'), 15000, 'autocomplete reopened')
  await sleep(400)
  const chosen = await a11yOf('demo-menu-editable-opt-0')
  check('the committed value is the checked radio row', chosen?.role === 'menuitemradio' && chosen?.checked === 'true', chosen)
  check('the committed row names the value', chosen?.label === 'Banana', chosen)
  await pressEscape()
  await waitFor(`!${tidExists('demo-menu-editable-opt-0')}`, 15000, 'autocomplete menu closed')

  // 5. FAB menu: the close button keeps the focus, Tab walks the items
  //    top-to-bottom, and the row roles/labels/states are live.
  await send('Page.navigate', { url })
  await waitFor(tidExists('index-page'), 30000, 'Components index (fab menu)')
  await clickTestId('entry-fab-menu')
  await waitFor(tidExists('detail-page'), 15000, 'FAB menu detail page')
  await sleep(400)
  await movePointerAway()
  const closedFab = await a11yOf('demo-fabmenu-fab')
  check('closed FAB names the menu it opens (anchorLabel)', closedFab?.label === 'Create', closedFab)
  await clickTestId('demo-fabmenu-fab')
  await waitFor(tidExists('demo-fabmenu-menu'), 15000, 'fab menu column')
  await movePointerAway()
  await sleep(400)
  const fabAnchor = await a11yOf('demo-fabmenu-fab')
  check('FAB anchor role=button, named Toggle menu', fabAnchor?.role === 'button' && fabAnchor?.label === 'Toggle menu', fabAnchor)
  check('FAB anchor aria-expanded=true', fabAnchor?.expanded === 'true', fabAnchor)
  check('FAB menu panel role=menu', (await a11yOf('demo-fabmenu-menu'))?.role === 'menu', await a11yOf('demo-fabmenu-menu'))
  const fabRow = await a11yOf('demo-fabmenu-item-post')
  check('FAB menu row role=menuitem, named by the label', fabRow?.role === 'menuitem' && fabRow?.label === 'New post', fabRow)
  const fabDisabled = await a11yOf('demo-fabmenu-item-live')
  check('disabled row aria-disabled=true', fabDisabled?.disabled === 'true', fabDisabled)
  check('focus starts on the close button', (await activeTestId()) === 'demo-fabmenu-fab', await activeTestId())
  await pressTab()
  check('Tab reaches the top item first', (await activeTestId()) === 'demo-fabmenu-item-post', await activeTestId())
  await pressTab()
  check('Tab moves down to the second item', (await activeTestId()) === 'demo-fabmenu-item-story', await activeTestId())
  await pressEscape()
  await waitFor(`!${tidExists('demo-fabmenu-menu')}`, 15000, 'fab menu closed')
  check('Escape returns the focus to the close button', (await activeTestId()) === 'demo-fabmenu-fab', await activeTestId())

  // 6. Dialogs: the card is the named container (nsh has no dialog role), the
  //    scrim is hidden, and the open pass focuses the first interactive
  //    element.
  await send('Page.navigate', { url })
  await waitFor(tidExists('index-page'), 30000, 'Components index (dialogs)')
  await clickTestId('entry-dialogs')
  await waitFor(tidExists('detail-page'), 15000, 'Dialogs detail page')
  await sleep(400)
  await movePointerAway()
  await clickTestId('demo-dialog-basic-open')
  await waitFor(tidExists('demo-dialog-basic'), 15000, 'basic dialog card')
  await sleep(400)
  const dialogCard = await a11yOf('demo-dialog-basic')
  check('dialog card role=group, named by the headline', dialogCard?.role === 'group' && dialogCard?.label === 'Delete item?', dialogCard)
  const dialogScrim = await evalJs(`(() => {
  const el = document.querySelector('[data-testid="demo-dialog-basic-scrim"]');
  if (!el) return null;
  return { hidden: el.getAttribute("aria-hidden"), role: el.getAttribute("role"), tabindex: el.getAttribute("tabindex") };
})()`)
  check('scrim aria-hidden=true (a backdrop, not a control)', dialogScrim?.hidden === 'true', dialogScrim)
  const dialogCancel = await a11yOf('demo-dialog-basic-dismiss')
  check('dialog actions are named buttons', dialogCancel?.role === 'button' && dialogCancel?.label === null, dialogCancel)
  check('open focuses the first action (dismiss)', (await activeTestId()) === 'demo-dialog-basic-dismiss', await activeTestId())
  await pressEscape()
  await waitFor(`!${tidExists('demo-dialog-basic')}`, 15000, 'basic dialog closed')

  // A form dialog names its first field through `initialFocus`: the field is
  // the first interactive element (before the actions).
  await movePointerAway()
  await clickTestId('demo-dialog-custom-open')
  await waitFor(tidExists('demo-dialog-custom'), 15000, 'custom dialog card')
  await sleep(400)
  check('form dialog: the first field takes the initial focus', (await activeTestId()) === 'demo-dialog-custom-field-input', await activeTestId())
  await pressEscape()
  await waitFor(`!${tidExists('demo-dialog-custom')}`, 15000, 'custom dialog closed')

  // The full-screen dialog's first interactive element is the header's close
  // button.
  await movePointerAway()
  await clickTestId('demo-dialog-fullscreen-open')
  await waitFor(tidExists('demo-dialog-fullscreen'), 15000, 'full-screen dialog')
  await sleep(400)
  const fullCard = await a11yOf('demo-dialog-fullscreen')
  check('full-screen surface role=group, named by the header headline', fullCard?.role === 'group' && fullCard?.label === 'Edit profile', fullCard)
  check('full-screen close is a named button', (await a11yOf('demo-dialog-fullscreen-close'))?.label === 'Close', await a11yOf('demo-dialog-fullscreen-close'))
  check('open focuses the full-screen close button', (await activeTestId()) === 'demo-dialog-fullscreen-close', await activeTestId())
  await pressEscape()
  await waitFor(`!${tidExists('demo-dialog-fullscreen')}`, 15000, 'full-screen dialog closed')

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
