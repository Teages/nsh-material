#!/usr/bin/env node
/**
 * cdp-smoke.mjs — Chrome DevTools Protocol smoke suite for the packaged
 * MD3 Expressive showcase (web target).
 *
 * Drives `.nsh/out/nsh-md3e` served at http://127.0.0.1:8799 through a
 * Chrome that is ALREADY listening on --remote-debugging-port=9222.
 * This script never launches, finds or kills browsers — start Chrome
 * yourself (see tools/README.md) and leave it running.
 *
 * Requirements: Node 24+ (built-in WebSocket, zero dependencies).
 *
 * Env:
 *   SCHEME=light|dark   emulated prefers-color-scheme (default light)
 *   CDP_PORT=9222       Chrome remote-debugging port
 *   APP_URL=http://127.0.0.1:8799/   packaged app base URL
 *
 * Deterministic-wait discipline (proven patterns, no fixed long sleeps
 * as the primary wait):
 *   - every wait is a conditional `waitFor` that pumps frames between
 *     polls (a tiny 10×10 clip capture forces headless frame production);
 *   - clicks are testID-first: `scrollIntoView` before the press, the
 *     press coordinates clamped into the viewport;
 *   - captions are read strictly by unique testID, never by global text
 *     search (global text stays for page-level section titles only);
 *   - screenshots assert the target's bounds sit inside the viewport;
 *   - Escape is a real browser key event (Input.dispatchKeyEvent down/up,
 *     windowsVirtualKeyCode 27) so it flows through the app's keymap.
 *
 * Exit code 0 only if every assert passes. Screenshots land in
 * `<repo>/artifacts/<NN-step>-<scheme>.png` (dir created on demand).
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const SCHEME = process.env.SCHEME ?? "light";
if (SCHEME !== "light" && SCHEME !== "dark") {
  console.error(`SCHEME must be "light" or "dark" (got "${SCHEME}")`);
  process.exit(2);
}
const CDP_PORT = process.env.CDP_PORT ?? "9222";
const APP_URL = process.env.APP_URL ?? "http://127.0.0.1:8799/";
const ARTIFACTS = resolve(fileURLToPath(new URL("../artifacts/", import.meta.url)));
mkdirSync(ARTIFACTS, { recursive: true });

// ---------------------------------------------------------------------------
// CDP plumbing — proven driver helpers
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ws = new WebSocket(
  (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json())
    .find((t) => t.type === "page").webSocketDebuggerUrl,
);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}) => new Promise((res) => {
  const mid = ++id;
  pending.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params }));
});

/** Tiny clip capture: forces the headless renderer to produce a frame. */
const pump = async () => {
  try {
    await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 10, height: 10, scale: 1 } });
  } catch {}
};

/** STRICT evaluate: throws on page exceptions instead of returning undefined. */
const evalJs = async (e) => {
  const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) {
    throw new Error("eval: " + JSON.stringify(r.result.exceptionDetails.exception?.description || "").slice(0, 200));
  }
  return r.result?.result?.value;
};

let T0 = Date.now();
const ev = (msg) => console.log(`[${(Date.now() - T0).toString().padStart(5)}ms] ${msg}`);

/** Poll a JS condition until truthy, pumping frames between polls. */
async function waitFor(cond, timeout = 15000, label = "") {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await evalJs(cond)) return;
    await pump();
    await sleep(300);
  }
  throw new Error("timeout: " + (label || cond.slice(0, 50)));
}

/** Page-level text check (section titles only — captions use testIDs). */
const waitText = (s, t) =>
  waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes(${JSON.stringify(s)}))`, t, "text:" + s);

const tidExists = (tid) => `!!document.querySelector('[data-testid="${tid}"]')`;
const tidGone = (tid) => `!document.querySelector('[data-testid="${tid}"]')`;

/** testID-first click: scroll into view, clamp into viewport, press+release. */
async function clickTestId(tid) {
  await waitFor(tidExists(tid), 15000, "tid:" + tid);
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump();
  await sleep(300);
  const c = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: Math.min(b.y + b.height / 2, window.innerHeight - 2) }); })()`));
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: "left", clickCount: 1 });
  await pump();
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", clickCount: 1 });
  await pump();
  await sleep(250);
}

/** Strict caption read by unique testID — never a global text scan. */
const testidText = (tid) =>
  evalJs(`document.querySelector('[data-testid="${tid}"]')?.textContent ?? "MISSING:${tid}"`);

/** Hit-test: is the element actually under the pointer at its own center? */
const hitTest = (tid, x, y) => evalJs(`(() => { const a = document.querySelector('[data-testid="${tid}"]'); const el = document.elementFromPoint(${x}, ${y});
  return !!el && (a === el || a.contains(el)); })()`);

/** Real Escape key through the browser (down + up, VK 27). */
async function keyEscape() {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await pump();
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await pump();
  await sleep(300);
}

/** Screenshot a testID's region after asserting it fits the viewport. */
async function shotVisible(name, tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump();
  await sleep(400);
  const vis = await evalJs(`(() => {
    const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect();
    return b.y >= -2 && b.bottom <= window.innerHeight + 2 && b.width > 0;
  })()`);
  if (!vis) throw new Error("bounds assert failed: " + name);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  const file = join(ARTIFACTS, `${name}.png`);
  writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  ev(`shot ${file}`);
}

// ---------------------------------------------------------------------------
// Smoke suite
// ---------------------------------------------------------------------------

const total = 6;
let step = 0;
const pass = (label) => ev(`PASS ${++step}/${total} ${label}`);

try {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  T0 = Date.now();
  await send("Page.navigate", { url: APP_URL });
  ev(`navigate ${APP_URL} (scheme=${SCHEME})`);

  // 1) Boot — the gallery home renders.
  await waitText("Component gallery", 20000);
  await pump();
  await sleep(500);
  await shotVisible(`01-home-${SCHEME}`, "category-buttons");
  pass("boot: gallery home rendered ('Component gallery')");

  // 2) Buttons page — 'Common buttons' section.
  await clickTestId("category-buttons");
  await waitText("Common buttons", 12000);
  await shotVisible(`02-buttons-${SCHEME}`, "demo-button-filled");
  pass("buttons: 'Common buttons' page opens");

  // 3) Selection page — 'Checkbox' section.
  await clickTestId("back");
  await waitText("Component gallery", 12000);
  await clickTestId("category-selection");
  await waitText("Checkbox", 12000);
  await waitFor(tidExists("demo-checkbox-basic"), 12000, "checkbox demos");
  await shotVisible(`03-selection-${SCHEME}`, "demo-checkbox-basic");
  pass("selection: 'Checkbox' section with checkbox demos");

  // 4) Overlays — open the demo dialog, assert the scrim takes hits.
  await clickTestId("back");
  await waitText("Component gallery", 12000);
  await clickTestId("category-overlays");
  await waitText("Show dialog", 12000);
  await clickTestId("demo-dialog-open");
  await waitFor(tidExists("demo-dialog-scrim"), 12000, "dialog open (scrim in DOM)");
  // Hit-test the scrim's center: elementFromPoint must resolve inside it.
  const sc = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-dialog-scrim"]').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: Math.min(b.y + b.height / 2, window.innerHeight - 2) }); })()`));
  const scrimHit = await hitTest("demo-dialog-scrim", sc.x, sc.y);
  if (!scrimHit) throw new Error("scrim hit-test failed: center point does not resolve into the scrim");
  await shotVisible(`04-dialog-open-${SCHEME}`, "demo-dialog");
  pass("overlays: dialog open, scrim in DOM and hit-tested");

  // 5) Escape closes — a real key event through the browser keymap.
  await keyEscape();
  await waitFor(tidGone("demo-dialog-scrim"), 12000, "dialog closed by Escape");
  await waitFor(tidExists("demo-dialog-open"), 12000, "trigger back after close");
  await shotVisible(`05-dialog-closed-${SCHEME}`, "demo-dialog-open");
  pass("overlays: Escape closed the dialog (scrim gone)");

  // 6) Containers — 'Wavy ring' expressive progress section.
  await clickTestId("back");
  await waitText("Component gallery", 12000);
  await clickTestId("category-containers");
  await waitText("Wavy ring", 12000);
  await waitFor(tidExists("demo-circularwavy"), 12000, "circular wavy demo");
  await shotVisible(`06-containers-${SCHEME}`, "demo-circularwavy");
  pass("containers: 'Wavy ring' section with the circular wavy demo");

  console.log(`SMOKE OK — ${total}/${total} steps passed, ${total} screenshots (scheme=${SCHEME}, artifacts=${ARTIFACTS})`);
  process.exit(0);
} catch (err) {
  console.error(`SMOKE FAIL — step ${step + 1}/${total}: ${err?.message ?? err}`);
  process.exit(1);
}
