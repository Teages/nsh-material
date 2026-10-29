/**
 * R12-family style probe: verifies the REBUILT picker family (DatePicker +
 * DatePickerDialog, DateRangePicker, TimeInput + TimePickerDialog) on the
 * PACKAGED WEB BUILD through CDP computed styles, DOM geometry and REAL
 * mouse/key input — the runtime cross-check the headless suite cannot read
 * (cards, day-cell fills, today outlines, the band and the field boxes are
 * Views; headless evidence is resolver-level per docs/tokens.md).
 *
 * INPUT DISCIPLINE (coordinator ruling): ONE real action, then side-
 * effect-free polling and asserting. pressOnce never re-presses; bounded
 * retry is allowlisted to NON-MUTATING navigation only (back, category,
 * prev/next month). Failing an assert after one press + a reasonable wait
 * is a FINDING, recorded with the real caption/month — never retried into
 * green. Captions assert as LITERAL includes (no layered regexes); every
 * step logs the presses sent and the caption/month actually read.
 *
 * Two builds are probed, in one Chrome page each:
 *   PART A — tools/archive/fixtures/picker-r12.tsx packaged on FIXTURE_URL (default :8798):
 *     the docked DatePicker card (360×456, surface-container-high, corner
 *     large 16, md.sys level-3 shadow, the 12dp side insets), 48dp day
 *     cells, today's 1dp primary ring + primary label, the disabledDates
 *     positive control (a REAL press on the disabled day does nothing
 *     while an enabled day fires — pressed enabled-first), the dimmed
 *     inert outside-month labels, prev/next paging, and the EXTERNAL
 *     controlled-value update (Set 2026-03-10 re-anchors the shown month
 *     and moves the selection; selected/hover composites).
 *   PART B — the showcase (APP_URL, default :8799), category-inputs:
 *     DatePickerDialog (360×524 card, 32% scrim over the demo box, the
 *     supporting/headline-large header + 1dp divider + INSET paddings,
 *     40dp cells, a REAL day press moves the draft, confirm commits,
 *     card-swallow, scrim tap and REAL Escape dismiss, reopen re-seeds);
 *     DateRangePicker (280 grid, title-small subhead, body-large labels,
 *     today's ring on plain/band/disabled cells, endpoint primary circles
 *     + the on-primary hover composite, the secondary-container band, the
 *     disable-today knob positive control); TimeInput (the 96×72 filled
 *     field pair, the 24dp display-large separator, REAL typing commits,
 *     the out-of-range error hint, blur normalization, steppers); the
 *     12h AM/PM selector (52×72 container, radio halves, selected
 *     tertiary-container); TimePickerDialog (min-328 card, headline-small
 *     title, REAL typing drives the draft, an invalid pair blocks
 *     confirm, a quick pick recovers, Escape + scrim dismiss); steppers
 *     wrap recorded.
 *
 * Expected values resolve at RUNTIME from the repo data files (theme.json
 * cssVars per scheme + tokens/date-picker.json + tokens/date-range-
 * picker.json + tokens/time-picker.json + sys.json). Engine rulings
 * honored: leaf SPANs matched, not wrappers; mouse-away before every
 * exact rest pin; alpha-0 reads rgba(0, 0, 0, 0); computed box-shadow is
 * color-first; View borders read on the renderer's `.nsh-border` overlay
 * child; paddings assert as INSETS (child rect vs parent rect); native
 * inputs are focused by clicking the INPUT's own rect (experiment 1:
 * wrapper-center clicks do not reliably focus on re-entry).
 *
 * 2026-10-29 rotation fixes (recon /tmp/r12v-recon.log):
 *  - Cmd+A select-all is FALSIFIED on this build (selection stays
 *    collapsed; maxLength=2 blocks the append) → selectAllByTripleClick,
 *    a real 1-2-3 click chain on the input's own rect (verified: selects
 *    0..2, the "99" chain then commits/normalizes per contract).
 *  - A WRAPPED caption's textContent drops word-box boundary spaces
 *    ("…→ 2026-11-12 ·November 12, 2026") — the web renderer assembles
 *    wrapped lines from word runs. Caption asserts read the caption's
 *    own data-testid element (Text testIDs DO register a div hook on
 *    this build) and squash ALL whitespace on both sides; every literal
 *    token must still match, in order.
 *  - TARGETED=1 runs the same flow but scores only the 7 rotated
 *    assertions (+ the corrected intermediate-commit assert); every
 *    other assertion logs SKIP without polling or scoring (the 74 light
 *    passes are frozen evidence). Targeted shots land in
 *    artifacts/r12-style/<scheme>-targeted/.
 *
 * Prerequisites (never launched by this script):
 *   nsh package App.tsx --target web             # served on :8799
 *   nsh package tools/archive/fixtures/picker-r12.tsx --target web # served on :8798
 *   Chrome headless with --remote-debugging-port=9222
 * Run:  node tools/probe-r12-style.mjs            # light
 *       SCHEME=dark node tools/probe-r12-style.mjs
 * Screenshots land in artifacts/r12-style/<scheme>/.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";
const REPO = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE_URL = process.env.FIXTURE_URL ?? "http://127.0.0.1:8798/";
const APP_URL = process.env.APP_URL ?? "http://127.0.0.1:8799/";

/* ── Expected values, resolved from the L1 data files ──────────────────── */

const cssVars = JSON.parse(readFileSync(join(REPO, "theme.json"))).cssVars[SCHEME];
const SYS = JSON.parse(readFileSync(join(REPO, "src/tokens/sys.json")));
const DP = JSON.parse(readFileSync(join(REPO, "src/tokens/date-picker.json")));
const RP = JSON.parse(readFileSync(join(REPO, "src/tokens/date-range-picker.json")));
const TP = JSON.parse(readFileSync(join(REPO, "src/tokens/time-picker.json")));

const hexOf = (role) => {
  const key = "md-" + role.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
  const v = cssVars[key];
  if (!v) throw new Error(`no cssVar ${key} for scheme ${SCHEME}`);
  return v;
};
const triplet = (h) => [0, 2, 4].map((i) => parseInt(h.replace("#", "").slice(i, i + 2), 16));
const rgbStr = (h) => { const [r, g, b] = triplet(h); return `rgb(${r}, ${g}, ${b})`; };
const rgbaStr = (h, a) => { const [r, g, b] = triplet(h); return `rgba(${r}, ${g}, ${b}, ${a})`; };
const blendStr = (base, layer, a) => {
  const b = triplet(base), l = triplet(layer);
  const c = b.map((v, i) => Math.round(l[i] * a + v * (1 - a)));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};
const fontPx = (n) => `${n}px`;
const radiusOf = (shape) => SYS.shape.corner[shape];
const shadowParts = (s) =>
  (s.match(/[\d.]+(?:px)?\s+[\d.]+(?:px)?\s+[\d.]+(?:px)?(?:\s+[\d.]+(?:px)?)?\s*rgba\([^)]+\)/g) ?? []).map((part) => {
    const [r, g, b, a] = part.slice(part.indexOf("rgba(") + 5, -1).split(",").map(Number);
    const nums = part.slice(0, part.indexOf("rgba(")).trim().split(/\s+/);
    const [x, y, blur, spread = "0"] = nums;
    const f = (t) => `${parseFloat(t)}px`;
    return `rgba(${r}, ${g}, ${b}, ${a}) ${f(x)} ${f(y)} ${f(blur)} ${f(spread)}`;
  });
const LEVEL3 = shadowParts(SYS.elevation.levels.level3.boxShadow);
const hasLevel3 = (computed) =>
  typeof computed === "string" && LEVEL3.every((p) => computed.includes(p));
const closeColor = (actual, expected) => {
  const parse = (s) => {
    if (typeof s !== "string") return null;
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(",").map((t) => parseFloat(t));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const a = parse(actual), e = parse(expected);
  if (!a || !e) return false;
  if (a.a === 0 || e.a === 0) return Math.abs(a.a - e.a) < 0.02;
  return ["r", "g", "b"].every((k) => Math.abs(a[k] - e[k]) <= 2) && Math.abs(a.a - e.a) <= 0.02;
};
const Hover = SYS.state.stateLayerOpacity.hover;

/* ── Date math mirroring ./calendar (local noon pins) ───────────────────── */

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const isoOf = (d) =>
  `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayDate = new Date();
const TODAY = isoOf(new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate(), 12));
const plusDays = (n) => isoOf(new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() + n, 12));
const DISABLED_DAY = plusDays(2); // the fixture's disabledDates knob value
const [TY, TM] = TODAY.split("-").map(Number);
const monthLabel = (y, m0) => `${MONTH_NAMES[m0]} ${y}`; // m0 is 0-based
const longOf = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTH_NAMES[m - 1]} ${d}, ${y}`; };
const gridOffset = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1, 12).getDay();
const daysThisMonth = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 0).getDate();
const trailingSlots = 42 - gridOffset - daysThisMonth;
const OUTSIDE_DAY = (() => {
  const nm = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 1, 12);
  return trailingSlots > 0 ? isoOf(noon0(nm.getFullYear(), nm.getMonth(), 1)) : null;
})();
function noon0(y, m, d) { return new Date(y, m, d, 12); }
const START_DAY = plusDays(-9);
const END_DAY = plusDays(14);
const BAND_DAY = plusDays(-2);
const START_MONTH = monthLabel(Number(START_DAY.slice(0, 4)), Number(START_DAY.slice(5, 7)) - 1);
const END_MONTH = monthLabel(Number(END_DAY.slice(0, 4)), Number(END_DAY.slice(5, 7)) - 1);

/* ── CDP plumbing ───────────────────────────────────────────────────────── */

const tpls = await fetch(`http://127.0.0.1:${process.env.CDP_PORT ?? 9222}/json/list`).then((r) => r.json());
const ws = new WebSocket(tpls.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { const mid = ++id; pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params })); });
const pump = async () => { try { await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 10, height: 10, scale: 1 } }); } catch {} };
const evalJs = async (e) => {
  const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(String(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text).slice(0, 300));
  return r.result?.result?.value;
};
async function waitFor(cond, timeout = 15000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { if (await evalJs(cond)) return; await pump(); await sleep(300); } throw new Error("timeout: " + cond.slice(0, 80)); }
const mouse = (type, x, y, held = false) =>
  send("Input.dispatchMouseEvent", type === "mouseMoved" && !held
    ? { type, x, y }
    : { type, x, y, button: "left", clickCount: 1 });
const keyEscape = async () => {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
};
const typeChar = async (ch) => {
  const vk = 48 + Number(ch);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, code: `Digit${ch}`, text: ch, unmodifiedText: ch, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch, code: `Digit${ch}`, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await pump(); await sleep(70);
};
const typeText = async (s) => { for (const ch of s) await typeChar(ch); };
/** Select-all in a native input: a REAL 1-2-3 click chain on the INPUT's
    own rect (Cmd+A is falsified on this build — the meta-modified event
    leaves the selection collapsed and maxLength blocks the append). */
const selectAllByTripleClick = async (tid) => {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  let prev = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 4000) {
    await pump(); await sleep(250);
    const r = await evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); const inp = el ? (el.tagName === "INPUT" ? el : el.querySelector("input")) : null; if (!inp) return JSON.stringify(null); const b = inp.getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`);
    if (!r) { await sleep(200); continue; }
    const c = JSON.parse(r);
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5) {
      presses += 3; // one selection action, three physical clicks
      await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
      for (const cc of [1, 2, 3]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: "left", clickCount: cc }); await pump(); await sleep(80);
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", clickCount: cc }); await pump(); await sleep(120);
      }
      await pump(); await sleep(150);
      return c;
    }
    prev = c;
  }
  note(`selectAllByTripleClick ${tid}: input rect never stabilized`, "no click sent");
  return null;
};

let passed = 0, failed = 0, notes = 0, presses = 0;
const TARGETED = process.env.TARGETED === "1";
const TARGETS = new Set([
  "range complete: caption start → end (one press each)",
  "REAL press on the disabled endpoint is refused (caption unchanged)",
  "out-of-range minute shows the error hint (demo-timeinput-error)",
  "error hint: body-small error color",
  "no commit while the pair is invalid (caption holds the last valid commit)",
  "blur normalizes 99 → 59 and commits",
  "stepper press moves by minuteStep 5 (10:59 → 11:04)",
  "AM/PM selector: 52×72 container (1dp outline), halves split the inner height",
]);
const ok = (name, cond, detail = "") => {
  if (TARGETED && !TARGETS.has(name)) { console.log(`SKIP ${name}`); return; }
  if (cond) { passed++; console.log(`PASS ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
const note = (name, detail = "") => { notes++; console.log(`NOTE ${name}${detail ? " — " + detail : ""}`); };
const okPoll = async (name, fn, pred, detailOf = (v) => JSON.stringify(v), timeout = 5000) => {
  if (TARGETED && !TARGETS.has(name)) { console.log(`SKIP ${name}`); return null; }
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < timeout) {
    last = await fn();
    try { if (pred(last)) { ok(name, true, detailOf(last)); return last; } } catch {}
    await pump(); await sleep(150);
  }
  ok(name, false, `${detailOf(last)} (never matched)`);
  return last;
};
/** Step log: what was actually read, how many presses were sent. */
const stepLog = async (label, readCtx) => {
  const ctx = readCtx ? await readCtx().catch((e) => `ctx-error: ${String(e).slice(0, 80)}`) : "";
  console.log(`STEP ${label} | presses=${presses}${ctx ? ` | ${ctx}` : ""}`);
};
const px = (v) => parseFloat(v) || 0;
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); if (!el) return JSON.stringify(null); const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
const styleOf = (tid, prop) =>
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? getComputedStyle(el).${prop} : null; })()`);
const exists = (tid) => evalJs(`!!document.querySelector('[data-testid="${tid}"]')`);
const attrOf = (tid, name) =>
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? el.getAttribute(${JSON.stringify(name)}) : null; })()`);
const borderOf = async (tid) => JSON.parse(await evalJs(`(() => {
  const el = document.querySelector('[data-testid="${tid}"]');
  if (!el) return JSON.stringify(null);
  const b = el.querySelector(".nsh-border") ?? el;
  const cs = getComputedStyle(b);
  return JSON.stringify({ bw: cs.borderTopWidth, bc: cs.borderTopColor });
})()`));
const textStyle = (tid, text, prop) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = [...root.querySelectorAll("*")].find((n) => n.children.length === 0 && n.textContent.trim() === ${JSON.stringify(text)});
  return el ? getComputedStyle(el).${prop} : null;
})()`);
const textRect = (tid, text) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return JSON.stringify(null);
  const el = [...root.querySelectorAll("*")].find((n) => n.children.length === 0 && n.textContent.trim() === ${JSON.stringify(text)});
  if (!el) return JSON.stringify(null);
  const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height, font: cs.fontSize, weight: cs.fontWeight, color: cs.color });
})()`).then((v) => JSON.parse(v));
const bodyIncludes = (literal) => evalJs(`document.body.textContent.includes(${JSON.stringify(literal)})`);
/** Wrapped captions read via their own data-testid element (Text testIDs
    register a div hook on this build) — squash-compare absorbs the word-
    box boundary-space loss; every literal token must still match. */
const squash = (s) => s.replace(/\s+/g, "");
const captionTextOf = (tid) => evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? el.textContent.trim() : null; })()`);
const draftTextOf = (tid) => evalJs(`(() => { const root = document.querySelector('[data-testid="${tid}-draft"]'); return root ? root.textContent.trim() : null; })()`);
const inputValue = (tid) =>
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); const inp = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") ? el : el?.querySelector("input, textarea"); return inp ? inp.value : null; })()`);
const mouseAway = async () => { await mouse("mouseMoved", 5, 5); await pump(); await sleep(400); };
async function centerOf(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  let prev = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 5000) {
    await pump(); await sleep(250);
    const r = await evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); if (!el) return JSON.stringify(null); const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`);
    if (!r) { await sleep(200); continue; }
    const c = JSON.parse(r);
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5) return c;
    prev = c;
  }
  return prev;
}
/** ONE press at an element's center. Never retried — a failed outcome is
    a finding, and retrying could re-fire a stateful control. */
async function pressOnce(tid) {
  const c = await centerOf(tid);
  if (!c) { note(`press ${tid}: element not found`, "no press sent"); return null; }
  presses++;
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(300);
  return c;
}
/** Bounded retry — NON-MUTATING navigation only (back/category/prev/next
    month). Never pointed at stateful selection controls. */
async function pressNav(tid, pred, tries = 3) {
  for (let i = 0; i < tries; i++) {
    await pressOnce(tid);
    const t0 = Date.now();
    while (Date.now() - t0 < 2200) {
      if (await pred()) return true;
      await pump(); await sleep(200);
    }
  }
  return await pred();
}
/** ONE raw press at viewport coords (scrim/card corners). */
const rawPress = async (x, y) => {
  presses++;
  await mouse("mouseMoved", x, y); await pump(); await sleep(120);
  await mouse("mousePressed", x, y); await pump(); await sleep(120);
  await mouse("mouseReleased", x, y); await pump(); await sleep(350);
};
/** Focus a native input by clicking the INPUT's OWN rect center (the
    wrapper center does not reliably focus on re-entry — experiment 1). */
async function clickInput(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  let prev = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 4000) {
    await pump(); await sleep(250);
    const r = await evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); const inp = el ? (el.tagName === "INPUT" ? el : el.querySelector("input")) : null; if (!inp) return JSON.stringify(null); const b = inp.getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`);
    if (!r) { await sleep(200); continue; }
    const c = JSON.parse(r);
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5) {
      presses++;
      await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
      await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
      await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
      return c;
    }
    prev = c;
  }
  note(`clickInput ${tid}: input rect never stabilized`, "no click sent");
  return null;
}
const boxOf = async (tid, w, h) => JSON.parse(await evalJs(`(() => {
  let el = document.querySelector('[data-testid="${tid}"]');
  for (let i = 0; el && i < 6; i++) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (Math.abs(r.width - ${w}) <= 2.5 && Math.abs(r.height - ${h}) <= 2.5)
      return JSON.stringify({ x: r.x, y: r.y, w: r.width, h: r.height, bg: cs.backgroundColor, rad: cs.borderTopLeftRadius, bw: cs.borderTopWidth, bcolor: cs.borderTopColor });
    el = el.parentElement;
  }
  return JSON.stringify(null);
})()`));

const ART = join(REPO, "artifacts", "r12-style", TARGETED ? `${SCHEME}-targeted` : SCHEME);
mkdirSync(ART, { recursive: true });
let shotN = 0;
const shot = async (label) => {
  const n = String(++shotN).padStart(2, "0");
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 390, height: 844, scale: 1 } });
  const p = join(ART, `${n}-${label}.png`);
  writeFileSync(p, Buffer.from(r.result.data, "base64"));
  console.log(`shot ${p}`);
};

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });

/* ═════════════════ PART A — FIXTURE (docked DatePicker knobs) ═════════ */
{
  const readCap = async () => (await evalJs(`(() => { const el = document.querySelector('[data-testid="pd-caption"]'); return el ? el.textContent.trim() : null; })()`));
  await send("Page.navigate", { url: `${FIXTURE_URL}?r12v=${Date.now()}` });
  await waitFor(`document.querySelectorAll(".nsh-run").length > 0`, 20000);
  await waitFor(`!!document.querySelector('[data-testid="pd"]')`, 15000);

  await okPoll("docked card: 360×456 surface-container-high, corner-large, level-3",
    async () => {
      const r = await rectOf("pd");
      return [r, await styleOf("pd", "backgroundColor"), await styleOf("pd", "borderTopLeftRadius"), await styleOf("pd", "boxShadow")];
    },
    ([r, bg, rad, shadow]) => !!r && Math.abs(r.w - DP.docked.width) <= 2 && Math.abs(r.h - DP.docked.height) <= 2
      && closeColor(bg, rgbStr(hexOf(DP.container.color))) && Math.abs(px(rad) - radiusOf(DP.docked.shape)) <= 1
      && hasLevel3(shadow),
    ([r, bg, rad]) => `w ${r?.w} h ${r?.h} bg ${bg} r ${rad}`);

  {
    const [card, grid] = [await rectOf("pd"), await rectOf("pd-grid")];
    ok("grid INSETS: 336 wide, 12dp inside the card, header+grid heights per JSON",
      !!grid && Math.abs(grid.w - 7 * DP.day.dateSize.docked.width) <= 2
        && Math.abs(grid.x - card.x - DP.container.horizontalPadding) <= 2
        && Math.abs((card.x + card.w - (grid.x + grid.w)) - DP.container.horizontalPadding) <= 2
        && Math.abs(grid.h - 7 * DP.day.dateSize.docked.height) <= 2.5,
      `grid ${JSON.stringify(grid)} card.x ${card?.x}`);
  }

  {
    const cell = await rectOf(`pd-day-${TODAY}`);
    ok("day cells are 48dp", !!cell && Math.abs(cell.w - DP.day.dateSize.docked.width) <= 1.5 && Math.abs(cell.h - DP.day.dateSize.docked.height) <= 1.5,
      JSON.stringify(cell));
    const bw = await borderOf(`pd-day-${TODAY}`);
    const lbl = await textStyle(`pd-day-${TODAY}`, String(Number(TODAY.slice(8))), "color");
    ok("today (unselected): 1dp primary ring (.nsh-border) + primary body-large label",
      px(bw?.bw) === DP.day.today.outlineWidth && closeColor(bw?.bc, rgbStr(hexOf(DP.day.today.outlineColor)))
        && closeColor(lbl, rgbStr(hexOf(DP.day.today.content)))
        && (await textStyle(`pd-day-${TODAY}`, String(Number(TODAY.slice(8))), "fontSize")) === fontPx(SYS.type.baseline.bodyLarge.size),
      `bw ${bw?.bw} bc ${bw?.bc} lbl ${lbl}`);
  }

  // DISABLED positive control. One press each; the enabled press is what
  // makes the refusal meaningful.
  {
    const lbl = await textStyle(`pd-day-${DISABLED_DAY}`, String(Number(DISABLED_DAY.slice(8))), "color");
    ok("disabled day label: on-surface @38% (androidx DisabledAlpha)",
      closeColor(lbl, rgbaStr(hexOf(DP.day.disabled.content), DP.day.disabled.opacity)), `lbl ${lbl}`);
    await pressOnce(`pd-day-${DISABLED_DAY}`);
    await okPoll("caption still none after the disabled press (refusal, pre-control)",
      readCap, (t) => t?.startsWith("Value: none") === true, (t) => t);
    await pressOnce(`pd-day-${TODAY}`);
    await okPoll("REAL press on the enabled day fires onChange (caption = today)",
      readCap, (t) => t?.includes(`Value: ${TODAY}`) === true, (t) => t);
    await mouseAway(); // rest pin: the press leaves its hover layer on the cell
    ok("selected today: primary fill + on-primary label (selected wins over today)",
      closeColor(await styleOf(`pd-day-${TODAY}`, "backgroundColor"), rgbStr(hexOf(DP.day.selected.container)))
        && closeColor(await textStyle(`pd-day-${TODAY}`, String(Number(TODAY.slice(8))), "color"), rgbStr(hexOf(DP.day.selected.content))),
      `bg ${await styleOf(`pd-day-${TODAY}`, "backgroundColor")}`);
    await pressOnce(`pd-day-${DISABLED_DAY}`);
    await okPoll("disabled day still refused with a selection live (caption unchanged)",
      readCap, (t) => t?.includes(`Value: ${TODAY}`) === true, (t) => t);
    await stepLog("fixture: selection + disabled refusal", readCap);
  }
  await shot("fixture-docked-today-selected");

  if (OUTSIDE_DAY) {
    const lbl = await textStyle(`pd-day-${OUTSIDE_DAY}`, "1", "color");
    ok("outside-month label: on-surface @38%", closeColor(lbl, rgbaStr(hexOf(DP.day.outsideMonth.content), DP.day.outsideMonth.opacity)), `lbl ${lbl}`);
    const r = await rectOf(`pd-day-${OUTSIDE_DAY}`);
    await rawPress(r.x + 12, r.y + 12);
    ok("REAL press on an outside-month label is inert (caption unchanged)",
      (await readCap())?.includes(`Value: ${TODAY}`) === true, await readCap());
  } else {
    note("outside-month cells absent this month (28-day February on Sunday)", "covered headlessly");
  }

  // Paging (month nav — bounded retry allowed).
  {
    const nextLbl = monthLabel(TM === 12 ? +TY + 1 : +TY, +TM % 12);
    await pressNav("pd-next", async () => (await textRect("pd", nextLbl)) !== null);
    const nextProbe = nextLbl.startsWith("January") ? `${Number(TY) + 1}-01-15` : `${TY}-${String(+TM % 12 + 1).padStart(2, "0")}-15`;
    ok("next month: label changes and the grid follows (prev month's cells gone)",
      (await textRect("pd", nextLbl)) !== null && (await exists(`pd-day-${TODAY}`)) === false
        && (await exists(`pd-day-${nextProbe}`)) === true,
      `label ${nextLbl}`);
    await pressNav("pd-prev", async () => (await textRect("pd", monthLabel(+TY, +TM - 1))) !== null);
    ok("prev month returns: label + today's cell back",
      (await exists(`pd-day-${TODAY}`)) === true, `label ${monthLabel(+TY, +TM - 1)}`);
    await stepLog("fixture: after paging", readCap);
  }

  // EXTERNAL controlled-value update: re-anchor + selection move.
  {
    await pressOnce("pd-set");
    await okPoll("external value: caption moves to 2026-03-10",
      readCap, (t) => t?.includes("Value: 2026-03-10") === true, (t) => t);
    await okPoll("external value: shown month re-anchors to March 2026",
      async () => textRect("pd", "March 2026"), (r) => r !== null, (r) => `label found: ${r !== null}`);
    const sel = "pd-day-2026-03-10";
    await okPoll("external value: the selection moved (primary fill + on-primary label)",
      async () => [await styleOf(sel, "backgroundColor"), await textStyle(sel, "10", "color")],
      ([bg, lbl]) => closeColor(bg, rgbStr(hexOf(DP.day.selected.container))) && closeColor(lbl, rgbStr(hexOf(DP.day.selected.content))),
      ([bg, lbl]) => `bg ${bg} lbl ${lbl}`);

    {
      const c = await centerOf(sel);
      await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(400);
      const hoverBg = await styleOf(sel, "backgroundColor");
      const expected = blendStr(hexOf(DP.day.selected.container), hexOf(DP.day.selected.content), Hover);
      ok("hover on the selected fill: on-primary @8% flat composite",
        closeColor(hoverBg, expected), `${hoverBg} (expected ${expected})`);
      await mouseAway();
      ok("mouse-away restores the selected fill exactly",
        closeColor(await styleOf(sel, "backgroundColor"), rgbStr(hexOf(DP.day.selected.container))));
    }
    {
      const u = "pd-day-2026-03-16";
      const c = await centerOf(u);
      await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(400);
      const hoverBg = await styleOf(u, "backgroundColor");
      const expected = rgbaStr(hexOf(DP.day.stateLayers.unselected), Hover);
      ok("hover on an unselected cell: on-surface-variant @8% (alpha over the card)",
        closeColor(hoverBg, expected), `${hoverBg} (expected ${expected})`);
      await mouseAway();
    }
    await stepLog("fixture: after external set", readCap);
  }
  await shot("fixture-external-value");
}

/* ═════════════════ PART B — SHOWCASE (category-inputs) ═════════════════ */
{
  const readMonth = async () => (await evalJs(`(() => {
    const root = document.querySelector('[data-testid="demo-daterange"]');
    if (!root) return "no-range-grid";
    const letters = ${JSON.stringify(MONTH_NAMES)};
    const t = root.textContent;
    const hit = letters.find((m) => t.includes(m + " "));
    return hit ? t.slice(t.indexOf(hit), t.indexOf(hit) + 14) : "no-month-label";
  })()`));
  await send("Page.navigate", { url: `${APP_URL}?r12v=${Date.now()}` });
  await waitFor(`document.querySelectorAll(".nsh-run").length > 0`, 20000);
  {
    for (let i = 0; i < 8; i++) {
      if (await evalJs(`!!document.querySelector('[data-testid="category-inputs"]')`)) break;
      if (!(await evalJs(`!!document.querySelector('[data-testid="back"]')`))) break;
      await pressOnce("back").catch(() => {});
      await pump(); await sleep(500);
    }
  }
  {
    let opened = false;
    for (let i = 0; i < 6 && !opened; i++) {
      if (!(await evalJs(`!!document.querySelector('[data-testid="category-inputs"]')`))) { opened = true; break; }
      await pressNav("category-inputs", async () => evalJs(`!!document.querySelector('[data-testid="demo-textfield-outlined"]')`), 1);
      try { await waitFor(`!!document.querySelector('[data-testid="demo-textfield-outlined"]')`, 4000); opened = true; } catch {}
    }
    if (!opened) throw new Error("inputs page never opened");
  }

  /* ── DatePickerDialog ─────────────────────────────────────────────── */
  {
    await pressOnce("demo-datepicker-dialog-open");
    await okPoll("date dialog open: 360×524 surface-container-high card, corner-extra-large, level-3",
      async () => [await rectOf("demo-datepicker-dialog"), await styleOf("demo-datepicker-dialog", "backgroundColor"), await styleOf("demo-datepicker-dialog", "borderTopLeftRadius"), await styleOf("demo-datepicker-dialog", "boxShadow")],
      ([r, bg, rad, shadow]) => !!r && Math.abs(r.w - DP.modal.width) <= 2 && Math.abs(r.h - DP.modal.height) <= 2
        && closeColor(bg, rgbStr(hexOf(DP.container.color))) && Math.abs(px(rad) - radiusOf(DP.modal.shape)) <= 1
        && hasLevel3(shadow),
      ([r, bg, rad]) => `w ${r?.w} h ${r?.h} bg ${bg} r ${rad}`);
    {
      const s = await rectOf("demo-datepicker-dialog-scrim");
      const expectedScrim = rgbaStr(hexOf(DP.scrim.color), DP.scrim.opacity);
      ok("scrim: 32% over the demo box (not the viewport — the demo hosts it)",
        !!s && Math.abs(s.h - 560) <= 4 && closeColor(await styleOf("demo-datepicker-dialog-scrim", "backgroundColor"), expectedScrim),
        `h ${s?.h} bg ${await styleOf("demo-datepicker-dialog-scrim", "backgroundColor")} (expected ${expectedScrim})`);
    }
    {
      const card = await rectOf("demo-datepicker-dialog");
      const sup = await textRect("demo-datepicker-dialog-supporting", "Select date");
      ok("header supporting text: label-large on-surface-variant at the title INSET",
        sup !== null && px(sup.font) === SYS.type.baseline.labelLarge.size && sup.weight === String(SYS.type.baseline.labelLarge.weight)
          && closeColor(sup.color, rgbStr(hexOf(DP.modal.header.supportingColor)))
          && Math.abs(sup.x - card.x - DP.modal.header.titlePadding.start) <= 3,
        `font ${sup?.font} Δx ${sup ? (sup.x - card.x).toFixed(1) : "?"} (inset ${DP.modal.header.titlePadding.start})`);
      const draft = await textRect("demo-datepicker-dialog-draft", "No date selected");
      ok("draft headline: headline-large on-surface-variant at the headline INSET",
        draft !== null && px(draft.font) === SYS.type.baseline.headlineLarge.size && draft.weight === String(SYS.type.baseline.headlineLarge.weight)
          && closeColor(draft.color, rgbStr(hexOf(DP.modal.header.headlineColor)))
          && Math.abs(draft.x - card.x - DP.modal.header.headlinePadding.start) <= 3,
        `font ${draft?.font} Δx ${draft ? (draft.x - card.x).toFixed(1) : "?"} (inset ${DP.modal.header.headlinePadding.start})`);
      const dv = await rectOf("demo-datepicker-dialog-divider");
      ok("divider: 1dp outline-variant, inset by the 12dp horizontal padding",
        !!dv && Math.abs(dv.h - DP.modal.actions.dividerHeight) <= 0.5
          && closeColor(await styleOf("demo-datepicker-dialog-divider", "backgroundColor"), rgbStr(hexOf(DP.modal.actions.dividerColor)))
          && Math.abs(dv.x - card.x - DP.container.horizontalPadding) <= 2,
        `h ${dv?.h} Δx ${dv ? (dv.x - card.x).toFixed(1) : "?"}`);
    }
    {
      const cell = await rectOf(`demo-datepicker-dialog-picker-day-${TODAY}`);
      ok("modal day cells are 40dp", !!cell && Math.abs(cell.w - DP.day.dateSize.modal.width) <= 1.5 && Math.abs(cell.h - DP.day.dateSize.modal.height) <= 1.5,
        JSON.stringify(cell));
      ok("modal today: 1dp primary ring (.nsh-border) + primary label (unselected)",
        px((await borderOf(`demo-datepicker-dialog-picker-day-${TODAY}`))?.bw) === DP.day.today.outlineWidth
          && closeColor(await textStyle(`demo-datepicker-dialog-picker-day-${TODAY}`, String(Number(TODAY.slice(8))), "color"), rgbStr(hexOf(DP.day.today.content))),
        `bw ${(await borderOf(`demo-datepicker-dialog-picker-day-${TODAY}`))?.bw}`);
    }
    await shot("date-dialog-open");

    await pressOnce(`demo-datepicker-dialog-picker-day-${TODAY}`);
    await okPoll("REAL day press moves the DRAFT (one press)",
      async () => draftTextOf("demo-datepicker-dialog"),
      (t) => typeof t === "string" && t !== "No date selected", (t) => `draft: ${t}`);
    await pressOnce("demo-datepicker-dialog-confirm");
    await okPoll("confirm commits: dialog gone + committed caption in the box",
      async () => [await exists("demo-datepicker-dialog"), await bodyIncludes(`${TODAY} · ${longOf(TODAY)}`)],
      ([open, cap]) => open === false && cap === true,
      ([open, cap]) => `dialog-open ${open} caption ${cap}`);
    await stepLog("dialog: after confirm", async () => `draft gone, caption has ${TODAY}`);

    await pressOnce("demo-datepicker-dialog-open");
    await okPoll("reopen re-seeds the draft from the committed value",
      async () => draftTextOf("demo-datepicker-dialog"),
      (t) => t === `${longOf(TODAY)}`, (t) => `draft: ${t}`);
    {
      const card = await rectOf("demo-datepicker-dialog");
      await rawPress(card.x + 8, card.y + 8);
      ok("card corner press is swallowed (dialog stays open)", (await exists("demo-datepicker-dialog")) === true);
    }
    {
      const s = await rectOf("demo-datepicker-dialog-scrim");
      await rawPress(s.x + 8, s.y + s.h - 8);
      await okPoll("scrim tap dismisses without committing",
        () => exists("demo-datepicker-dialog"), (v) => v === false, JSON.stringify);
    }
    await pressOnce("demo-datepicker-dialog-open");
    await okPoll("dialog reopened for the Escape path", () => exists("demo-datepicker-dialog"), (v) => v === true, JSON.stringify);
    await keyEscape();
    await okPoll("REAL Escape dismisses the date dialog",
      () => exists("demo-datepicker-dialog"), (v) => v === false, JSON.stringify);
    await stepLog("dialog: closed", readMonth);
  }

  /* ── DateRangePicker ──────────────────────────────────────────────── */
  {
    const grid = await rectOf("demo-daterange-grid");
    ok("range grid: 280 wide, 40dp cells",
      !!grid && Math.abs(grid.w - RP.grid.width) <= 2
        && Math.abs((await rectOf(`demo-daterange-day-${TODAY}`)).w - RP.day.size) <= 1.5,
      `grid ${JSON.stringify(grid)}`);
    {
      const sub = await textRect("demo-daterange", monthLabel(+TY, +TM - 1));
      ok("month subhead: title-small on-surface-variant",
        sub !== null && px(sub.font) === SYS.type.baseline.titleSmall.size && sub.weight === String(SYS.type.baseline.titleSmall.weight)
          && closeColor(sub.color, rgbStr(hexOf(RP.subhead.color))),
        `font ${sub?.font} color ${sub?.color}`);
      ok("day labels: body-large on-surface",
        (await textStyle(`demo-daterange-day-${BAND_DAY}`, String(Number(BAND_DAY.slice(8))), "fontSize")) === fontPx(SYS.type.baseline.bodyLarge.size)
          && closeColor(await textStyle(`demo-daterange-day-${BAND_DAY}`, String(Number(BAND_DAY.slice(8))), "color"), rgbStr(hexOf(RP.label.unselected))),
        `font ${await textStyle(`demo-daterange-day-${BAND_DAY}`, String(Number(BAND_DAY.slice(8))), "fontSize")}`);
    }
    ok("today (plain): 1dp primary ring (.nsh-border) + primary label",
      px((await borderOf(`demo-daterange-day-${TODAY}`))?.bw) === RP.todayOutline.width
        && closeColor((await borderOf(`demo-daterange-day-${TODAY}`))?.bc, rgbStr(hexOf(RP.todayOutline.color)))
        && closeColor(await textStyle(`demo-daterange-day-${TODAY}`, String(Number(TODAY.slice(8))), "color"), rgbStr(hexOf(RP.label.today))),
      `bw ${(await borderOf(`demo-daterange-day-${TODAY}`))?.bw}`);

    // Start endpoint: ONE press on today.
    await pressOnce(`demo-daterange-day-${TODAY}`);
    await okPoll("start endpoint press reports through the caption",
      () => bodyIncludes(`${TODAY} · ${longOf(TODAY)} → —`), (v) => v, JSON.stringify);
    await mouseAway();
    ok("start endpoint: primary circle + on-primary label, corner-full",
      closeColor(await styleOf(`demo-daterange-day-${TODAY}`, "backgroundColor"), rgbStr(hexOf(RP.day.selectedContainer)))
        && closeColor(await textStyle(`demo-daterange-day-${TODAY}`, String(Number(TODAY.slice(8))), "color"), rgbStr(hexOf(RP.label.selected)))
        && Math.abs(px(await styleOf(`demo-daterange-day-${TODAY}`, "borderTopLeftRadius")) - RP.day.size / 2) <= 1,
      `bg ${await styleOf(`demo-daterange-day-${TODAY}`, "backgroundColor")}`);
    {
      const c = await centerOf(`demo-daterange-day-${TODAY}`);
      await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(400);
      const hoverBg = await styleOf(`demo-daterange-day-${TODAY}`, "backgroundColor");
      const expected = blendStr(hexOf(RP.day.selectedContainer), hexOf(RP.label.selected), Hover);
      ok("endpoint hover: on-primary @8% flat composite",
        closeColor(hoverBg, expected), `${hoverBg} (expected ${expected})`);
      await mouseAway();
    }
    await shot("range-start-endpoint");

    // Page to the end month (nav retry allowed), ONE press on the end day.
    const pageTo = async (label, dir) => {
      for (let i = 0; i < 4; i++) {
        if ((await textRect("demo-daterange", label)) !== null) return true;
        await pressOnce(dir === "next" ? "demo-daterange-next" : "demo-daterange-prev");
        await pump(); await sleep(450);
      }
      return (await textRect("demo-daterange", label)) !== null;
    };
    if (START_MONTH !== monthLabel(+TY, +TM - 1)) await pageTo(START_MONTH, "prev");
    await pressOnce(`demo-daterange-day-${START_DAY}`);
    await okPoll("range start reports", () => bodyIncludes(`${START_DAY} · ${longOf(START_DAY)} → —`), (v) => v, JSON.stringify);
    await pageTo(END_MONTH, "next");
    await pressOnce(`demo-daterange-day-${END_DAY}`);
    // The completed caption wraps (2 lines in the 326px demo box) and the
    // renderer's word-boxes drop the boundary space ("·November") — the
    // squash-compare keeps the full literal contract (recon 2026-10-29).
    const completedLiteral = `${START_DAY} · ${longOf(START_DAY)} → ${END_DAY} · ${longOf(END_DAY)}`;
    await okPoll("range complete: caption start → end (one press each)",
      () => captionTextOf("demo-daterange-value"),
      (t) => typeof t === "string" && squash(t).includes(squash(completedLiteral)),
      (t) => JSON.stringify(t));
    await stepLog("range: complete", readMonth);

    // The grid re-anchored to the END month; page back to the START month
    // to read the band and today cells (reads only — no presses).
    await pageTo(START_MONTH, "prev");
    ok("band cell: secondary-container fill, square (band tiles), on-secondary-container label",
      closeColor(await styleOf(`demo-daterange-day-${BAND_DAY}`, "backgroundColor"), rgbStr(hexOf(RP.band.container)))
        && px(await styleOf(`demo-daterange-day-${BAND_DAY}`, "borderTopLeftRadius")) === 0
        && closeColor(await textStyle(`demo-daterange-day-${BAND_DAY}`, String(Number(BAND_DAY.slice(8))), "color"), rgbStr(hexOf(RP.label.inRange))),
      `bg ${await styleOf(`demo-daterange-day-${BAND_DAY}`, "backgroundColor")} r ${await styleOf(`demo-daterange-day-${BAND_DAY}`, "borderTopLeftRadius")}`);
    ok("today in-band: secondary-container fill + 1dp primary ring (.nsh-border) + in-range label",
      closeColor(await styleOf(`demo-daterange-day-${TODAY}`, "backgroundColor"), rgbStr(hexOf(RP.band.container)))
        && px((await borderOf(`demo-daterange-day-${TODAY}`))?.bw) === RP.todayOutline.width
        && closeColor((await borderOf(`demo-daterange-day-${TODAY}`))?.bc, rgbStr(hexOf(RP.todayOutline.color)))
        && closeColor(await textStyle(`demo-daterange-day-${TODAY}`, String(Number(TODAY.slice(8))), "color"), rgbStr(hexOf(RP.label.inRange))),
      `bg ${await styleOf(`demo-daterange-day-${TODAY}`, "backgroundColor")}`);
    await shot("range-band");

    // The disable-today knob: ONE press, then reads + the refusal control.
    await pressOnce("demo-daterange-disable-today");
    await okPoll("knob toggled to disabled",
      () => bodyIncludes("Today disabled — tap to allow"), (v) => v, JSON.stringify);
    ok("disabled in-band today: dimmed label, ring stays (.nsh-border), band stays full-alpha",
      closeColor(await textStyle(`demo-daterange-day-${TODAY}`, String(Number(TODAY.slice(8))), "color"), rgbaStr(hexOf(RP.label.unselected), RP.disabled.contentOpacity))
        && px((await borderOf(`demo-daterange-day-${TODAY}`))?.bw) === RP.todayOutline.width
        && closeColor(await styleOf(`demo-daterange-day-${TODAY}`, "backgroundColor"), rgbStr(hexOf(RP.band.container))),
      `lbl ${await textStyle(`demo-daterange-day-${TODAY}`, String(Number(TODAY.slice(8))), "color")}`);
    await pressOnce(`demo-daterange-day-${TODAY}`);
    // The refusal pred derives from the ACTUAL completed caption read
    // just before the press (not a re-typed literal), squash-compare.
    const capBeforeRefusal = await captionTextOf("demo-daterange-value");
    await okPoll("REAL press on the disabled endpoint is refused (caption unchanged)",
      () => captionTextOf("demo-daterange-value"),
      (t) => typeof t === "string" && squash(t) === squash(capBeforeRefusal ?? "")
        && squash(capBeforeRefusal ?? "").includes(squash(completedLiteral)),
      (t) => `before ${JSON.stringify(capBeforeRefusal ?? null)} now ${JSON.stringify(t)}`);
    await pressOnce(`demo-daterange-day-${BAND_DAY}`);
    await okPoll("enabled cell on the same grid still fires (range restarts)",
      () => bodyIncludes(`${BAND_DAY} · ${longOf(BAND_DAY)} → —`), (v) => v, JSON.stringify);
    await pressOnce("demo-daterange-disable-today");
    await okPoll("knob restored", () => bodyIncludes("Disable today"), (v) => v, JSON.stringify);
    await stepLog("range: knob control done", readMonth);
  }

  /* ── TimeInput ────────────────────────────────────────────────────── */
  {
    const hourBox = await boxOf("demo-timeinput-hour", TP.field.container.width, TP.field.container.height);
    const minuteBox = await boxOf("demo-timeinput-minute", TP.field.container.width, TP.field.container.height);
    ok("field pair: 96×72 small-corner filled boxes on surface-container-highest",
      !!hourBox && !!minuteBox
        && closeColor(hourBox.bg, rgbStr(hexOf(TP.field.container.color)))
        && Math.abs(px(hourBox.rad) - radiusOf(TP.field.container.shape)) <= 1
        && Math.abs(minuteBox.x - (hourBox.x + hourBox.w + TP.separator.width)) <= 2.5,
      `hour ${JSON.stringify(hourBox)}`);
    {
      const sep = await rectOf("demo-timeinput-separator");
      ok("separator: 24dp slot, display-large on-surface ':'",
        !!sep && Math.abs(sep.w - TP.separator.width) <= 1.5
          && (await textStyle("demo-timeinput-separator", ":", "fontSize")) === fontPx(SYS.type.baseline.displayLarge.size)
          && closeColor(await textStyle("demo-timeinput-separator", ":", "color"), rgbStr(hexOf(TP.separator.color))),
        `w ${sep?.w} font ${await textStyle("demo-timeinput-separator", ":", "fontSize")}`);
    }

    // REAL key typing: hour 10, minute 45 → the committed caption moves.
    await clickInput("demo-timeinput-hour");
    await typeText("10");
    await clickInput("demo-timeinput-minute");
    await typeText("45");
    await okPoll("REAL typing commits 10:45 through onChange (caption)",
      () => bodyIncludes("10:45 · 10:45 AM"), (v) => v, JSON.stringify, 7000);
    ok("native input values follow the buffers",
      (await inputValue("demo-timeinput-hour")) === "10" && (await inputValue("demo-timeinput-minute")) === "45",
      `hh ${await inputValue("demo-timeinput-hour")} mm ${await inputValue("demo-timeinput-minute")}`);

    // Out-of-range: triple-click-select the MINUTE (Cmd+A is falsified on
    // this build — the selection stays collapsed and maxLength blocks the
    // append; the triple-click IS the focus click), type 99 → the error
    // hint; no commit while invalid; blur normalizes 99 → 59 and commits.
    await selectAllByTripleClick("demo-timeinput-minute");
    await typeText("99");
    await okPoll("out-of-range minute shows the error hint (demo-timeinput-error)",
      () => exists("demo-timeinput-error"), (v) => v, JSON.stringify, 6000);
    {
      const hint = "Enter a valid time: hour 0–23, minute 0–59.";
      ok("error hint: body-small error color",
        (await textStyle("demo-timeinput-error", hint, "fontSize")) === fontPx(SYS.type.baseline.bodySmall.size)
          && closeColor(await textStyle("demo-timeinput-error", hint, "color"), rgbStr(hexOf(TP.supportingText.errorColor))),
        `color ${await textStyle("demo-timeinput-error", hint, "color")}`);
    }
    // The first "9" committed 10:09 (every valid digit commits); the second
    // made the pair invalid — the caption holds that last valid commit and
    // no "10:99" ever lands (the frozen "10:45" pass was an artifact of the
    // swallowed typing under the broken Cmd+A path).
    ok("no commit while the pair is invalid (caption holds the last valid commit)",
      (await bodyIncludes("10:09 · 10:09 AM")) === true && (await bodyIncludes("10:99")) === false,
      `caption has 10:09: ${await bodyIncludes("10:09 · 10:09 AM")} mm ${await inputValue("demo-timeinput-minute")}`);
    await clickInput("demo-timeinput-hour"); // focus move = minute blur
    await okPoll("blur normalizes 99 → 59 and commits",
      () => bodyIncludes("10:59 · 10:59 AM"), (v) => v, JSON.stringify, 7000);

    // Steppers move by minuteStep (5 in the showcase demo): ONE press.
    await pressOnce("demo-timeinput-step-up");
    await okPoll("stepper press moves by minuteStep 5 (10:59 → 11:04)",
      () => bodyIncludes("11:04 · 11:04 AM"), (v) => v, JSON.stringify, 6000);
    await shot("time-input");

    // 12h selector: the 52×72 container + radio halves at rest, then ONE flip.
    {
      const cont = await boxOf("demo-timeinput-12h-ampm", TP.periodSelector.container.width, TP.periodSelector.container.height);
      const bord = await borderOf("demo-timeinput-12h-ampm"); // the 1dp outline renders on the .nsh-border overlay child (recon: host reads 0px)
      const am = await rectOf("demo-timeinput-12h-ampm-AM");
      const pm = await rectOf("demo-timeinput-12h-ampm-PM");
      ok("AM/PM selector: 52×72 container (1dp outline), halves split the inner height",
        !!cont && !!bord && px(bord.bw) === TP.periodSelector.outline.width
          && closeColor(bord.bc, rgbStr(hexOf(TP.periodSelector.outline.color)))
          && !!am && !!pm && Math.abs(am.w - 50) <= 1.5 && Math.abs(am.h - 35) <= 1.5 && Math.abs(pm.h - 35) <= 1.5
          && Math.abs(pm.x - am.x) <= 1 && Math.abs(pm.y - (am.y + am.h)) <= 2,
        `cont ${JSON.stringify(cont)} border ${JSON.stringify(bord)} AM ${JSON.stringify(am)}`);
      ok("AM selected: tertiary-container fill + on-tertiary-container title-medium",
        closeColor(await styleOf("demo-timeinput-12h-ampm-AM", "backgroundColor"), rgbStr(hexOf(TP.periodSelector.selected.container)))
          && closeColor(await textStyle("demo-timeinput-12h-ampm-AM", "AM", "color"), rgbStr(hexOf(TP.periodSelector.selected.label)))
          && (await textStyle("demo-timeinput-12h-ampm-AM", "AM", "fontSize")) === fontPx(SYS.type.baseline.titleMedium.size),
        `bg ${await styleOf("demo-timeinput-12h-ampm-AM", "backgroundColor")}`);
      ok("PM unselected: transparent fill + on-surface-variant label",
        (await styleOf("demo-timeinput-12h-ampm-PM", "backgroundColor")) === "rgba(0, 0, 0, 0)"
          && closeColor(await textStyle("demo-timeinput-12h-ampm-PM", "PM", "color"), rgbStr(hexOf(TP.periodSelector.unselected.label))),
        `bg ${await styleOf("demo-timeinput-12h-ampm-PM", "backgroundColor")}`);
      const role = await attrOf("demo-timeinput-12h-ampm-AM", "role");
      const checked = await attrOf("demo-timeinput-12h-ampm-AM", "aria-checked");
      if (role === "radio") {
        ok("AM half reports role=radio + checked (AM)", checked === "true", `role ${role} checked ${checked}`);
        ok("PM half unchecked", (await attrOf("demo-timeinput-12h-ampm-PM", "aria-checked")) === "false");
      } else {
        note("role=radio not exposed as a DOM attribute on web", `got ${JSON.stringify(role)} — hub a11y contract covered headlessly`);
      }
      // Seed a value then ONE flip to PM: the commit reports via the caption.
      await clickInput("demo-timeinput-12h-hour");
      await typeText("9");
      await clickInput("demo-timeinput-12h-minute");
      await typeText("5");
      await okPoll("12h typing commits 09:05 AM", () => bodyIncludes("09:05 · 9:05 AM"), (v) => v, JSON.stringify, 7000);
      await pressOnce("demo-timeinput-12h-ampm-PM");
      await okPoll("REAL PM press re-commits as 21:05 (positive control)",
        () => bodyIncludes("21:05 · 9:05 PM"), (v) => v, JSON.stringify);
      await mouseAway(); // rest pin (the press leaves its hover layer on PM)
      ok("selection flipped: PM now tertiary-container, AM transparent",
        closeColor(await styleOf("demo-timeinput-12h-ampm-PM", "backgroundColor"), rgbStr(hexOf(TP.periodSelector.selected.container)))
          && (await styleOf("demo-timeinput-12h-ampm-AM", "backgroundColor")) === "rgba(0, 0, 0, 0)",
        `PM ${await styleOf("demo-timeinput-12h-ampm-PM", "backgroundColor")}`);
      await stepLog("time input: 12h flip done", readMonth);
    }
  }

  /* ── TimePickerDialog ─────────────────────────────────────────────── */
  {
    await pressOnce("demo-timepicker-open");
    await okPoll("time dialog opened", () => exists("demo-timepicker"), (v) => v === true, JSON.stringify);
    const card = await rectOf("demo-timepicker");
    ok("time dialog card: min-328 surface-container-high, corner-extra-large, level-3",
      !!card && card.w >= 328 - 2 && card.w <= 520
        && closeColor(await styleOf("demo-timepicker", "backgroundColor"), rgbStr(hexOf(TP.container.color)))
        && Math.abs(px(await styleOf("demo-timepicker", "borderTopLeftRadius")) - radiusOf(TP.container.shape)) <= 1
        && hasLevel3(await styleOf("demo-timepicker", "boxShadow")),
      `w ${card?.w} bg ${await styleOf("demo-timepicker", "backgroundColor")}`);
    {
      const head = await textRect("demo-timepicker-headline", "Select time");
      ok("headline: headline-small on-surface at the 24dp content INSET",
        head !== null && px(head.font) === SYS.type.baseline.headlineSmall.size
          && closeColor(head.color, rgbStr(hexOf(TP.dialog.title.color)))
          && Math.abs(head.x - card.x - TP.container.padding) <= 3,
        `font ${head?.font} Δx ${head ? (head.x - card.x).toFixed(1) : "?"}`);
      const draft = await textRect("demo-timepicker-draft", "No time selected");
      ok("draft line: body-medium on-surface-variant", draft !== null && px(draft.font) === SYS.type.baseline.bodyMedium.size
          && closeColor(draft.color, rgbStr(hexOf("onSurfaceVariant"))),
        `font ${draft?.font} color ${draft?.color}`);
    }
    {
      const hourBox = await boxOf("demo-timepicker-input-hour", TP.field.container.width, TP.field.container.height);
      ok("dialog fields keep the 96×72 filled geometry", !!hourBox && closeColor(hourBox.bg, rgbStr(hexOf(TP.field.container.color))),
        JSON.stringify(hourBox));
      const sep = await rectOf("demo-timepicker-input-separator");
      ok("dialog separator: 24dp", !!sep && Math.abs(sep.w - TP.separator.width) <= 1.5, `w ${sep?.w}`);
      const stepDown = await rectOf("demo-timepicker-input-step-down");
      note("steppers wrap under the fields in the dialog (96+24+96+24+52 > content width)",
        stepDown && hourBox ? `stepper y ${stepDown.y.toFixed(0)} vs field row y ${hourBox.y.toFixed(0)}` : "geometry unreadable");
    }
    ok("quick picks present (now/0900/1200/1800)",
      (await exists("demo-timepicker-now")) === true && (await exists("demo-timepicker-0900")) === true
        && (await exists("demo-timepicker-1200")) === true && (await exists("demo-timepicker-1800")) === true);

    // Invalid draft gates confirm: type 99 in the dialog hour, ONE confirm press.
    await clickInput("demo-timepicker-input-hour");
    await typeText("99");
    await okPoll("invalid draft shows the hint inside the dialog",
      () => exists("demo-timepicker-input-error"), (v) => v, JSON.stringify, 6000);
    await pressOnce("demo-timepicker-confirm");
    await okPoll("confirm press with an invalid draft is REFUSED (dialog open, nothing committed)",
      async () => [await exists("demo-timepicker"), await bodyIncludes("No time committed")],
      ([open, none]) => open === true && none === true,
      ([open, none]) => `dialog-open ${open} "No time committed" present ${none}`);
    // A quick pick recovers the draft; confirm commits.
    await pressOnce("demo-timepicker-1200");
    await okPoll("quick pick 12:00 moves the draft",
      async () => draftTextOf("demo-timepicker"), (t) => t === "12:00 · 12:00 PM", (t) => `draft: ${t}`);
    await shot("time-dialog-quick-pick");
    await pressOnce("demo-timepicker-confirm");
    await okPoll("confirm commits the recovered draft (caption 12:00)",
      async () => [await exists("demo-timepicker"), await bodyIncludes("No time committed")],
      ([open, none]) => open === false && none === false,
      ([open, none]) => `dialog-open ${open} "No time committed" present ${none}`);

    await pressOnce("demo-timepicker-open");
    await okPoll("reopen re-seeds the draft from the committed value",
      async () => draftTextOf("demo-timepicker"), (t) => t === "12:00 · 12:00 PM", (t) => `draft: ${t}`);
    await keyEscape();
    await okPoll("REAL Escape dismisses the time dialog",
      () => exists("demo-timepicker"), (v) => v === false, JSON.stringify);
    await pressOnce("demo-timepicker-open");
    await okPoll("dialog reopened for the scrim path", () => exists("demo-timepicker"), (v) => v === true, JSON.stringify);
    {
      const s = await rectOf("demo-timepicker-scrim");
      await rawPress(s.x + 8, s.y + s.h - 8);
      await okPoll("scrim tap dismisses the time dialog",
        () => exists("demo-timepicker"), (v) => v === false, JSON.stringify);
    }
    await stepLog("time dialog: closed", readMonth);
  }
}

console.log(`\nR12 PROBE (${SCHEME}${TARGETED ? ", TARGETED" : ""}): ${passed} passed, ${failed} failed, ${notes} notes | presses sent: ${presses}`);
process.exit(failed ? 1 : 0);
