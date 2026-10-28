/**
 * Selection-family style probe: verifies the REBUILT token-stack selection
 * components (R2/R5: Checkbox, Radio/RadioGroup, Switch, Slider) on the
 * packaged web build through CDP computed styles + real mouse input —
 * what the headless suite cannot read (the components render no text; the
 * headless evidence is resolver-level, docs/tokens.md).
 *
 * Covered, from live computed styles, DOM geometry and REAL mouse presses:
 *   1. Checkbox: 18dp box inside the 40dp corner-full press host; the
 *      unchecked/checked/mixed/error/disabled color sets (checked fill +
 *      no outline, mixed 9×2 dash in on-primary, error outline, disabled
 *      on-surface @0.38); real press toggles (captions by testID); the
 *      tri-state select-all parent resolving mixed → all; the PRESSED
 *      ink at the hub's swapped primary row + the box's pressed outline
 *      (on-surface) while the mouse is held.
 *   2. Radio: 48dp rows at corner 12, the 40dp circle, 20dp ring (2dp
 *      border) and 10dp dot; selected vs unselected glyph colors and the
 *      resident dot's opacity; group single-select through real presses
 *      (a → caption, b's dot fades); pressing the SELECTED row does not
 *      deselect; the row's pressed ink (unselected pressed = primary).
 *   3. Switch: 52×32 track at corner-full with the 2dp off-outline; on vs
 *      off track/handle colors; the 16→24 handle size change and the
 *      ≈20dp thumb travel (rect deltas); the icons variant (24dp handles
 *      in BOTH states + the on-icon layer); the disabled set (@0.12 track
 *      / @0.38 handle); real press toggles; pressed ink = on-surface @0.1.
 *   4. Slider: 44dp root, 16dp active track (round outer corner, square
 *      inner corner), secondary-container inactive track + the trailing
 *      end stop; the 4×44 handle at 50%; a REAL drag (press, moves with
 *      the button held, release) updating the caption and snapping to the
 *      5-grid; the 4→2dp handle narrowing mid-drag; the labeled value
 *      indicator (inverse-surface pill) appearing while dragging with the
 *      live value and unmounting after release; tap-to-seek; range mode:
 *      both slots in the caption, a real slot0 drag ACROSS slot1 proving
 *      crossing + slot-order reporting, and the drawn span sorting the
 *      crossed slots.
 *
 * Canvas icon content (the check/close glyphs) stays unreadable by
 * computed styles — resolver-level only, per the engine-source ruling in
 * tools/README.md.
 *
 * Same prerequisites as cdp-smoke.mjs: packaged web build served on :8799,
 * Chrome's CDP on :9222 (never launched by this script). Run after
 * `nsh package App.tsx --target web`. SCHEME=dark reruns every assertion
 * against the dark scheme (theme switching has real visual effect).
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme (theme.json cssVars; rgb() as Chrome reports).
const T = SCHEME === "light"
  ? {
      primary: "rgb(103, 80, 164)", onPrimary: "rgb(255, 255, 255)",
      error: "rgb(179, 38, 30)",
      onSurfaceVariant: "rgb(73, 69, 79)", onSurface: "rgb(29, 27, 32)",
      onSurface38: "rgba(29, 27, 32, 0.38)",
      surfaceContainerHighest: "rgb(230, 224, 233)", sch12: "rgba(230, 224, 233, 0.12)",
      secondaryContainer: "rgb(232, 222, 248)", onSecondaryContainer: "rgb(29, 25, 43)",
      outline: "rgb(121, 116, 126)", outline12: "rgba(121, 116, 126, 0.12)",
      onSurface12: "rgba(29, 27, 32, 0.12)",
      inverseSurface: "rgb(50, 47, 53)", inverseOnSurface: "rgb(245, 239, 247)",
    }
  : {
      primary: "rgb(208, 188, 255)", onPrimary: "rgb(56, 30, 114)",
      error: "rgb(242, 184, 181)",
      onSurfaceVariant: "rgb(202, 196, 208)", onSurface: "rgb(230, 224, 233)",
      onSurface38: "rgba(230, 224, 233, 0.38)",
      surfaceContainerHighest: "rgb(54, 52, 59)", sch12: "rgba(54, 52, 59, 0.12)",
      secondaryContainer: "rgb(74, 68, 88)", onSecondaryContainer: "rgb(232, 222, 248)",
      outline: "rgb(147, 143, 153)", outline12: "rgba(147, 143, 153, 0.12)",
      onSurface12: "rgba(230, 224, 233, 0.12)",
      inverseSurface: "rgb(230, 224, 233)", inverseOnSurface: "rgb(50, 47, 53)",
    };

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
    ? { type, x, y } // hover checks ride buttonless moves
    : { type, x, y, button: "left", clickCount: 1 }); // presses + drags carry the button

let passed = 0, failed = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
/** An assertion over an async poll that must eventually hold — a timeout
    records a FAIL with the last value instead of crashing the run. */
const okPoll = async (name, fn, pred, detailOf = (v) => JSON.stringify(v), timeout = 4000) => {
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
const px = (v) => parseFloat(v) || 0;
const styleOf = (tid, prop) =>
  evalJs(`getComputedStyle(document.querySelector('[data-testid="${tid}"]')).${prop}`);
const testidText = async (tid) =>
  String((await evalJs(`document.querySelector('[data-testid="${tid}"]')?.textContent ?? "MISSING:${tid}"`)).trim());
const numbers = (s) => (String(s).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const exists = (tid) => evalJs(`!!document.querySelector('[data-testid="${tid}"]')`);
async function centerOf(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(300);
  return JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`));
}
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
async function pressCenter(tid) {
  const c = await centerOf(tid);
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
}
/** Move the (hover) pointer to a neutral corner so rest styles re-resolve. */
const mouseAway = async () => { await mouse("mouseMoved", 5, 5); await pump(); await sleep(400); };
/** Bring a testID into the viewport (gestures only land in-viewport; the
 * web renderer positions ALL children absolutely, so computed-style reads
 * work off-screen but Input.dispatchMouseEvent coordinates do not). */
async function scrollToTid(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(300);
}
/** Poll a caption by testID until `pred` holds; throws with the last text. */
async function captionIs(tid, pred, timeout = 6000) {
  const t0 = Date.now();
  let last = "";
  while (Date.now() - t0 < timeout) {
    last = await testidText(tid);
    if (pred(last)) return last;
    await pump(); await sleep(200);
  }
  throw new Error(`caption ${tid} never matched (last: "${last}")`);
}
/** Caption assertion that degrades to a FAIL line instead of a crash. */
const okCaption = async (name, tid, pred) => {
  try { ok(name, true, await captionIs(tid, pred)); }
  catch (e) { ok(name, false, String(e.message ?? e).slice(0, 160)); }
};
/**
 * Real hold: hover → press → poll `sampler` until it returns a value
 * (sampling while the button is DOWN) → release. The press lands at
 * [x, y]; the release fires the control's press action afterwards.
 */
async function holdSample(x, y, sampler, tries = 30) {
  await mouse("mouseMoved", x, y); await pump(); await sleep(150);
  await mouse("mousePressed", x, y);
  let sampled = null;
  for (let i = 0; i < tries && !sampled; i++) { await pump(); await sleep(30); sampled = await sampler(); }
  await mouse("mouseReleased", x, y); await pump(); await sleep(300);
  return sampled;
}
/**
 * A REAL drag: press at `from`, moves WITH the left button held (the
 * pan-recognizer claims on horizontal intent), release at `to`. An
 * optional `sampler` runs mid-drag (second half) while the button is down.
 */
async function drag(from, to, steps = 10, sampler) {
  await mouse("mouseMoved", from.x, from.y); await pump(); await sleep(150);
  await mouse("mousePressed", from.x, from.y); await pump(); await sleep(200);
  let sampled = null;
  for (let i = 1; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    await mouse("mouseMoved", x, y, true); await pump(); await sleep(40);
    if (sampler && i >= Math.ceil(steps / 2) && !sampled) sampled = await sampler();
  }
  await pump(); await sleep(120);
  await mouse("mouseReleased", to.x, to.y); await pump(); await sleep(400);
  return sampled;
}

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
await send("Page.navigate", { url: process.env.APP_URL ?? "http://127.0.0.1:8799/" });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);

// open the selection page (mirrors cdp-smoke step 3)
await pressCenter("category-selection");
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Checkbox"))`, 12000);
await waitFor(`!!document.querySelector('[data-testid="demo-slider-range"]')`, 12000);

/* ── Component-specific DOM finders ─────────────────────────────────── */

/** A checkbox's 18dp box (the web renderer positions ALL children
 * absolutely — probe-button-style §9 — so children are identified by
 * SIZE: the ink is a big cover circle (w ≥ 40), the box is 18.) */
const boxInfo = (tid) => evalJs(`(() => {
  const host = document.querySelector('[data-testid="${tid}"]');
  if (!host) return JSON.stringify(null);
  const byW = (min, max) => [...host.children].find(ch => !ch.classList.contains("nsh-border") && (() => { const w = parseFloat(getComputedStyle(ch).width); return w >= min && w <= max; })());
  const box = byW(15, 22);
  if (!box) return JSON.stringify(null);
  const cs = getComputedStyle(box);
  const hb = host.getBoundingClientRect(), bb = box.getBoundingClientRect();
  const border = [...box.children].find(ch => ch.classList.contains("nsh-border"));
  const bc = border ? getComputedStyle(border) : null;
  const dash = [...box.children].find(ch => !ch.classList.contains("nsh-border") && Math.abs(parseFloat(getComputedStyle(ch).width) - 9) <= 2);
  const db = dash ? dash.getBoundingClientRect() : null;
  return JSON.stringify({
    host: { w: hb.width, h: hb.height, r: parseFloat(getComputedStyle(host).borderRadius) },
    box: { w: bb.width, h: bb.height, r: parseFloat(cs.borderRadius), bg: cs.backgroundColor, dx: bb.x - hb.x, dy: bb.y - hb.y },
    border: bc ? { w: bc.borderTopWidth, c: bc.borderTopColor } : null,
    dash: db ? { w: db.width, h: db.height, bg: getComputedStyle(dash).backgroundColor } : null,
  });
})()`).then((s) => JSON.parse(s));

/** The pressed ink (the host's absolute child) — bg color + alpha. */
const inkInfo = (tid) => evalJs(`(() => {
  const host = document.querySelector('[data-testid="${tid}"]');
  if (!host) return JSON.stringify(null);
  const ink = [...host.children].find(ch => !ch.classList.contains("nsh-border") && getComputedStyle(ch).position === "absolute");
  if (!ink) return JSON.stringify(null);
  const cs = getComputedStyle(ink);
  return JSON.stringify({ bg: cs.backgroundColor, op: parseFloat(cs.opacity) });
})()`).then((s) => JSON.parse(s));

/** A radio row's geometry + glyph (circle → ring + border overlay → dot),
 * children identified by size (all web children are position:absolute). */
const radioInfo = (tid) => evalJs(`(() => {
  const byW = (el, min, max) => [...el.children].find(ch => !ch.classList.contains("nsh-border") && (() => { const w = parseFloat(getComputedStyle(ch).width); return w >= min && w <= max; })());
  const row = document.querySelector('[data-testid="${tid}"]');
  if (!row) return JSON.stringify(null);
  const rb = row.getBoundingClientRect();
  const circle = byW(row, 35, 45);
  if (!circle) return JSON.stringify(null);
  const cb = circle.getBoundingClientRect();
  const ring = byW(circle, 17, 23);
  if (!ring) return JSON.stringify(null);
  const rg = ring.getBoundingClientRect();
  const ringBorder = [...ring.children].find(ch => ch.classList.contains("nsh-border"));
  const rbc = ringBorder ? getComputedStyle(ringBorder) : null;
  const dot = byW(ring, 7, 13);
  const dcs = dot ? getComputedStyle(dot) : null;
  return JSON.stringify({
    row: { h: rb.height, r: parseFloat(getComputedStyle(row).borderRadius) },
    circle: { w: cb.width, h: cb.height, r: parseFloat(getComputedStyle(circle).borderRadius) },
    ring: { w: rg.width, h: rg.height, border: rbc ? { w: rbc.borderTopWidth, c: rbc.borderTopColor } : null },
    dot: dcs ? { w: parseFloat(dcs.width), h: parseFloat(dcs.height), r: parseFloat(dcs.borderRadius), bg: dcs.backgroundColor, op: parseFloat(dcs.opacity) } : null,
  });
})()`).then((s) => JSON.parse(s));

/** A switch track's geometry + the handle (identified by size: the ink is
 * a big cover circle, the border overlay is the full track width, the
 * handle is ≤28dp) + the icon layer ops. */
const switchInfo = (tid) => evalJs(`(() => {
  const track = document.querySelector('[data-testid="${tid}"]');
  if (!track) return JSON.stringify(null);
  const tcs = getComputedStyle(track);
  const tb = track.getBoundingClientRect();
  const border = [...track.children].find(ch => ch.classList.contains("nsh-border"));
  const bc = border ? getComputedStyle(border) : null;
  const handle = [...track.children].find(ch => !ch.classList.contains("nsh-border") && (() => { const w = parseFloat(getComputedStyle(ch).width); return w >= 10 && w <= 30; })());
  let hd = null, iconOps = [];
  if (handle) {
    const hcs = getComputedStyle(handle);
    const hb = handle.getBoundingClientRect();
    hd = { w: hb.width, h: hb.height, r: parseFloat(hcs.borderRadius), bg: hcs.backgroundColor, dx: hb.x - tb.x };
    iconOps = [...handle.children].filter(ch => getComputedStyle(ch).position === "absolute").map(ch => parseFloat(getComputedStyle(ch).opacity));
  }
  return JSON.stringify({
    track: { w: tb.width, h: tb.height, r: parseFloat(tcs.borderRadius), bg: tcs.backgroundColor },
    border: bc ? { w: bc.borderTopWidth, c: bc.borderTopColor } : null,
    handle: hd, iconOps,
  });
})()`).then((s) => JSON.parse(s));

/** A slider's geometry: active/inactive track inners, handle bar, end stop. */
const sliderInfo = (tid) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return JSON.stringify(null);
  const rb = root.getBoundingClientRect();
  const of = (el) => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return { x: b.x, y: b.y, w: b.width, h: b.height, bg: cs.backgroundColor, rTL: parseFloat(cs.borderTopLeftRadius), rTR: parseFloat(cs.borderTopRightRadius) }; };
  const activeInner = [...root.querySelectorAll("*")].find(el => {
    const cs = getComputedStyle(el);
    return cs.backgroundColor === "${T.primary}" && Math.abs(parseFloat(cs.height) - 16) < 0.6;
  });
  const inactiveInner = [...root.querySelectorAll("*")].find(el => getComputedStyle(el).backgroundColor === "${T.secondaryContainer}");
  const bars = [...root.querySelectorAll("*")].filter(el => {
    const cs = getComputedStyle(el);
    return cs.backgroundColor === "${T.primary}" && Math.abs(parseFloat(cs.height) - 44) < 0.6 && parseFloat(cs.width) <= 5;
  });
  const endStop = [...root.querySelectorAll("*")].find(el => {
    const cs = getComputedStyle(el);
    return Math.abs(parseFloat(cs.width) - 4) < 0.6 && Math.abs(parseFloat(cs.height) - 4) < 0.6 && cs.backgroundColor === "${T.onSecondaryContainer}";
  });
  return JSON.stringify({
    root: { x: rb.x, y: rb.y, w: rb.width, h: rb.height },
    active: activeInner ? of(activeInner) : null,
    inactive: inactiveInner ? of(inactiveInner) : null,
    bar: bars.length ? of(bars[bars.length - 1]) : null,
    endStop: !!endStop,
  });
})()`).then((s) => JSON.parse(s));

/** The labeled value indicator (demo-slider's) while a drag is held. */
const indicatorInfo = () => evalJs(`(() => {
  const ind = document.querySelector('[data-testid="demo-slider-value-indicator"]');
  if (!ind) return JSON.stringify(null);
  const pill = [...ind.querySelectorAll("*")].find(el => getComputedStyle(el).backgroundColor === "${T.inverseSurface}");
  const text = [...ind.querySelectorAll("*")].map(el => el.textContent).find(t => t && t.trim());
  return JSON.stringify({ pill: !!pill, text: text ? text.trim() : null });
})()`).then((s) => JSON.parse(s));

/* ═══════════════════════ 1 — CHECKBOX ═══════════════════════ */
{
  await mouseAway();
  const basic = await boxInfo("demo-checkbox-basic");
  ok("checkbox host is the 40dp corner-full state-layer circle",
    basic && Math.abs(basic.host.w - 40) <= 1 && Math.abs(basic.host.h - 40) <= 1 && Math.abs(basic.host.r - 20) <= 1,
    `${basic?.host.w}×${basic?.host.h} r${basic?.host.r}`);
  ok("checkbox box is 18×18 at corner 2, centered in the host",
    basic && Math.abs(basic.box.w - 18) <= 1 && Math.abs(basic.box.h - 18) <= 1 && Math.abs(basic.box.r - 2) <= 1
      && Math.abs(basic.box.dx - 11) <= 1.5 && Math.abs(basic.box.dy - 11) <= 1.5,
    `${basic?.box.w}×${basic?.box.h} r${basic?.box.r} at +${basic?.box.dx}/+${basic?.box.dy}`);
  ok("unchecked box: transparent fill + 2dp on-surface-variant outline",
    basic && basic.box.bg === "rgba(0, 0, 0, 0)" && basic.border && Math.abs(px(basic.border.w) - 2) <= 0.01 && basic.border.c === T.onSurfaceVariant,
    `bg ${basic?.box.bg} border ${JSON.stringify(basic?.border)}`);

  const checked = await boxInfo("demo-checkbox-checked");
  ok("checked box: primary fill, outline gone",
    checked && checked.box.bg === T.primary && checked.border === null,
    `bg ${checked?.box.bg} border ${JSON.stringify(checked?.border)}`);

  const mixed = await boxInfo("demo-checkbox-mixed");
  ok("mixed box: primary fill with the 9×2 dash in on-primary",
    mixed && mixed.box.bg === T.primary && mixed.dash
      && Math.abs(mixed.dash.w - 9) <= 1 && Math.abs(mixed.dash.h - 2) <= 0.6 && mixed.dash.bg === T.onPrimary,
    `box ${mixed?.box.bg} dash ${JSON.stringify(mixed?.dash)}`);

  const err = await boxInfo("demo-checkbox-error");
  ok("error box: error-colored outline (unchecked error set)",
    err && err.box.bg === "rgba(0, 0, 0, 0)" && err.border && err.border.c === T.error,
    `border ${JSON.stringify(err?.border)}`);

  const dis = await boxInfo("demo-checkbox-disabled");
  ok("disabled box: on-surface @38% outline",
    dis && dis.border && dis.border.c === T.onSurface38,
    `border ${JSON.stringify(dis?.border)}`);

  // Real presses toggle the caption (the press host is the 40dp circle).
  await pressCenter("demo-checkbox-basic");
  await okCaption("basic press toggles → caption 'checked'", "demo-checkbox-basic-caption", (t) => t === "checked");
  await pressCenter("demo-checkbox-basic");
  await okCaption("second press toggles back → caption 'unchecked'", "demo-checkbox-basic-caption", (t) => t === "unchecked");

  await pressCenter("demo-checkbox-disabled");
  ok("disabled press is a no-op (caption stays unchecked)",
    (await testidText("demo-checkbox-disabled-caption")) === "unchecked");

  ok("select-all parent starts mixed · 1 of 3",
    (await testidText("demo-checkbox-mixed-caption")) === "mixed · 1 of 3");
  await pressCenter("demo-checkbox-mixed");
  await okCaption("mixed parent press resolves ALL → 'on · 3 of 3'", "demo-checkbox-mixed-caption", (t) => t === "on · 3 of 3");
  await pressCenter("demo-selectall-mail"); // 2 of 3 → mixed again
  await okCaption("unchecking a child returns the parent to mixed · 2 of 3", "demo-checkbox-mixed-caption", (t) => t === "mixed · 2 of 3");

  // Pressed feedback while the mouse is HELD: the hub's swapped pressed
  // ink (unselected → primary) at the pressed alpha, and the box's
  // per-state pressed outline row (on-surface — hover already darkened
  // it, so the value is stable the moment the ink appears).
  const c = await centerOf("demo-checkbox-basic");
  const held = await holdSample(c.x, c.y, async () => {
    const ink = await inkInfo("demo-checkbox-basic");
    const b = await boxInfo("demo-checkbox-basic");
    if (ink && ink.op > 0.05 && b?.border) return { ink, border: b.border };
    return null;
  });
  ok("pressed ink carries the swapped PRIMARY pressed row",
    !!held && held.ink.bg === T.primary, JSON.stringify(held?.ink));
  ok("pressed ink runs at the pressed state-layer alpha (0.1)",
    !!held && Math.abs(held.ink.op - 0.1) <= 0.03, `op ${held?.ink.op}`);
  ok("held box outline = on-surface (per-state pressed row)",
    !!held && held.border.c === T.onSurface, JSON.stringify(held?.border));
  await okCaption("hold-release completes the toggle → caption 'checked'", "demo-checkbox-basic-caption", (t) => t === "checked");
  await pressCenter("demo-checkbox-basic"); // restore unchecked
  await captionIs("demo-checkbox-basic-caption", (t) => t === "unchecked").catch(() => {});
  await mouseAway();
  const rest = await boxInfo("demo-checkbox-basic");
  ok("outline swaps back to on-surface-variant at rest",
    !!rest && rest.border && rest.border.c === T.onSurfaceVariant, JSON.stringify(rest?.border));
}

/* ═══════════════════════ 2 — RADIO ═══════════════════════ */
{
  await mouseAway();
  const a = await radioInfo("demo-radio-group-a");
  const b = await radioInfo("demo-radio-group-b");
  ok("group rows are 48dp tall at corner 12",
    a && Math.abs(a.row.h - 48) <= 1 && Math.abs(a.row.r - 12) <= 1, `${a?.row.h} r${a?.row.r}`);
  ok("glyph circle is the 40dp corner-full state layer",
    a && Math.abs(a.circle.w - 40) <= 1 && Math.abs(a.circle.h - 40) <= 1 && Math.abs(a.circle.r - 20) <= 1,
    `${a?.circle.w}×${a?.circle.h} r${a?.circle.r}`);
  ok("ring is 20dp with a 2dp border",
    a && Math.abs(a.ring.w - 20) <= 1 && Math.abs(a.ring.h - 20) <= 1 && a.ring.border && Math.abs(px(a.ring.border.w) - 2) <= 0.01,
    `ring ${a?.ring.w} border ${JSON.stringify(a?.ring.border)}`);
  ok("dot is the 10dp rendered circle",
    a && a.dot && Math.abs(a.dot.w - 10) <= 1 && Math.abs(a.dot.h - 10) <= 1 && Math.abs(a.dot.r - 5) <= 1,
    `${a?.dot?.w}×${a?.dot?.h} r${a?.dot?.r}`);
  ok("selected row (b): ring = primary",
    !!b && b.ring.border && b.ring.border.c === T.primary, JSON.stringify(b?.ring.border));
  ok("selected row (b): dot visible in primary",
    !!b && b.dot && b.dot.op >= 0.95 && b.dot.bg === T.primary, `op ${b?.dot?.op} bg ${b?.dot?.bg}`);
  ok("unselected row (a): ring = on-surface-variant",
    !!a && a.ring.border && a.ring.border.c === T.onSurfaceVariant, JSON.stringify(a?.ring.border));
  ok("unselected row (a): resident dot hidden",
    !!a && a.dot && a.dot.op <= 0.05, `op ${a?.dot?.op}`);

  await pressCenter("demo-radio-group-a");
  await okCaption("pressing row a selects it → caption 'Current: Alpha'", "demo-radio-caption", (t) => t === "Current: Alpha");
  const a2 = await okPoll("a becomes the selected glyph (primary ring, visible dot)",
    () => radioInfo("demo-radio-group-a"),
    (r) => r && r.ring.border && r.ring.border.c === T.primary && r.dot && r.dot.op >= 0.95,
    (r) => `ring ${r?.ring?.border?.c} op ${r?.dot?.op}`);
  const b2 = await okPoll("b deselected (ring back, dot faded)",
    () => radioInfo("demo-radio-group-b"),
    (r) => r && r.ring.border && r.ring.border.c === T.onSurfaceVariant && r.dot && r.dot.op <= 0.05,
    (r) => `ring ${r?.ring?.border?.c} op ${r?.dot?.op}`);

  await pressCenter("demo-radio-group-a");
  ok("pressing the SELECTED row does not deselect (caption stays Alpha)",
    (await testidText("demo-radio-caption")) === "Current: Alpha");

  // Pressed ink on an unselected row: pressed base = primary @0.1.
  const c = await centerOf("demo-radio-group-c");
  const held = await holdSample(c.x, c.y, async () => {
    const ink = await inkInfo("demo-radio-group-c");
    return ink && ink.op > 0.05 ? ink : null;
  });
  ok("pressed row ink = primary at the 0.1 pressed alpha",
    !!held && held.bg === T.primary && Math.abs(held.op - 0.1) <= 0.03, JSON.stringify(held));
  await okCaption("release selects c → caption 'Current: Gamma'", "demo-radio-caption", (t) => t === "Current: Gamma");
}

/* ═══════════════════════ 3 — SWITCH ═══════════════════════ */
{
  await mouseAway();
  const off = await switchInfo("demo-switch-off");
  const on = await switchInfo("demo-switch-on");
  ok("track is 52×32 at corner-full",
    off && Math.abs(off.track.w - 52) <= 1 && Math.abs(off.track.h - 32) <= 1 && Math.abs(off.track.r - 16) <= 1,
    `${off?.track.w}×${off?.track.h} r${off?.track.r}`);
  ok("off track = surface-container-highest",
    !!off && off.track.bg === T.surfaceContainerHighest, off?.track.bg);
  ok("off track outline = 2dp outline",
    !!off && off.border && Math.abs(px(off.border.w) - 2) <= 0.01 && off.border.c === T.outline,
    JSON.stringify(off?.border));
  ok("on track = primary",
    !!on && on.track.bg === T.primary, on?.track.bg);
  ok("off handle = 16dp in outline",
    !!off && off.handle && Math.abs(off.handle.w - 16) <= 1 && off.handle.bg === T.outline,
    `${off?.handle?.w} ${off?.handle?.bg}`);
  ok("on handle = 24dp in on-primary",
    !!on && on.handle && Math.abs(on.handle.w - 24) <= 1 && on.handle.bg === T.onPrimary,
    `${on?.handle?.w} ${on?.handle?.bg}`);
  ok("thumb travels ≈20dp between states",
    !!off && !!on && off.handle && on.handle && Math.abs(on.handle.dx - off.handle.dx - 20) <= 1.5,
    `off dx ${off?.handle?.dx} on dx ${on?.handle?.dx}`);

  const icons = await switchInfo("demo-switch-icons");
  ok("icons variant: 24dp handle while on",
    !!icons && icons.handle && Math.abs(icons.handle.w - 24) <= 1, `${icons?.handle?.w}`);
  ok("icons variant: on-icon layer visible in the handle",
    !!icons && icons.iconOps.some((o) => o >= 0.9), `[${icons?.iconOps}]`);
  await pressCenter("demo-switch-icons");
  await okCaption("icons press → caption 'Dark theme off'", "demo-switch-caption", (t) => t.includes("Dark theme off"));
  const iconsOff = await okPoll("icons variant OFF keeps the 24dp with-icon handle + visible off-icon",
    () => switchInfo("demo-switch-icons"),
    (r) => r && r.handle && Math.abs(r.handle.w - 24) <= 1 && r.iconOps.some((o) => o >= 0.9),
    (r) => `w ${r?.handle?.w} ops [${r?.iconOps}]`);

  const dis = await switchInfo("demo-switch-disabled");
  ok("disabled track = surface-container-highest @0.12",
    !!dis && dis.track.bg === T.sch12, dis?.track.bg);
  ok("disabled track outline = on-surface @0.12 (androidx-composited row)",
    !!dis && dis.border && dis.border.c === T.onSurface12, JSON.stringify(dis?.border));
  ok("disabled handle = on-surface @0.38",
    !!dis && dis.handle && dis.handle.bg === T.onSurface38, dis?.handle?.bg);
  const disBefore = dis?.handle?.dx;
  await pressCenter("demo-switch-disabled");
  const disAfter = await switchInfo("demo-switch-disabled");
  ok("disabled press is a no-op (handle + caption unchanged)",
    !!disAfter && disAfter.handle && Math.abs(disAfter.handle.dx - disBefore) <= 0.5
      && (await testidText("demo-switch-caption")).includes("Guest off"),
    `dx ${disBefore} → ${disAfter?.handle?.dx}`);

  // Pressed ink while HELD on the off switch: the unselected state layer
  // (on-surface) at the pressed alpha; the release toggles it on.
  const c = await centerOf("demo-switch-off");
  const held = await holdSample(c.x, c.y, async () => {
    const ink = await inkInfo("demo-switch-off");
    return ink && ink.op > 0.05 ? ink : null;
  });
  ok("pressed switch ink = on-surface @0.1 (unselected state layer)",
    !!held && held.bg === T.onSurface && Math.abs(held.op - 0.1) <= 0.03, JSON.stringify(held));
  await okCaption("hold-release toggles → caption 'Airplane on'", "demo-switch-caption", (t) => t.includes("Airplane on"));
  await okPoll("toggled track = primary (real press flipped the colors)",
    () => switchInfo("demo-switch-off"),
    (r) => r && r.track.bg === T.primary, (r) => r?.track?.bg);
  await pressCenter("demo-switch-off"); // restore off
  await okCaption("second press restores the off caption", "demo-switch-caption", (t) => t.includes("Airplane off"));
  await mouseAway();
  await okPoll("second press restores the off track color",
    () => switchInfo("demo-switch-off"),
    (r) => r && r.track.bg === T.surfaceContainerHighest, (r) => r?.track?.bg);
}

/* ═══════════════════════ 4 — SLIDER ═══════════════════════ */
{
  await mouseAway();

  // ── FIRST-INTERACTION drag (no warm-up) ──
  // demo-slider-fresh's VERY FIRST gesture is the real drag itself — no
  // tap, no prior press on this instance (and it runs before any other
  // slider gesture on the page). The R5a width<=0 path must
  // measure-then-seek and still follow the drag to its destination.
  ok("fresh slider starts untouched (caption 'Fresh: 20')",
    (await testidText("demo-slider-fresh-caption")) === "Fresh: 20");
  await scrollToTid("demo-slider-fresh");
  const f = await sliderInfo("demo-slider-fresh");
  const fFrom = { x: f.bar.x + f.bar.w / 2, y: f.bar.y + f.bar.h / 2 };
  const fTo = { x: f.root.x + f.root.w * 0.45, y: fFrom.y };
  await drag(fFrom, fTo, 10);
  await okCaption("slider first-gesture drag (no warm-up): 20 → 45",
    "demo-slider-fresh-caption", (t) => t === "Fresh: 45");

  await scrollToTid("demo-slider");
  let s = await sliderInfo("demo-slider");
  ok("slider root is the 44dp handle-height host",
    !!s && Math.abs(s.root.h - 44) <= 1, `${s?.root.h}`);
  ok("active track is the 16dp primary span with the round outer corner",
    !!s && s.active && Math.abs(s.active.h - 16) <= 0.6 && s.active.bg === T.primary && Math.abs(s.active.rTL - 8) <= 1,
    `h ${s?.active?.h} bg ${s?.active?.bg} rTL ${s?.active?.rTL}`);
  ok("inner corner facing the handle is square",
    !!s && s.active && s.active.rTR === 0, `rTR ${s?.active?.rTR}`);
  ok("inactive track = secondary-container",
    !!s && s.inactive && s.inactive.bg === T.secondaryContainer, s?.inactive?.bg);
  ok("trailing end stop present (4dp, on-secondary-container)",
    !!s && s.endStop);
  const barCx = s?.bar ? s.bar.x + s.bar.w / 2 - s.root.x : -1;
  ok("handle is the 4×44 primary bar resting at 50%",
    !!s && s.bar && Math.abs(s.bar.w - 4) <= 1 && Math.abs(s.bar.h - 44) <= 1
      && Math.abs(barCx - s.root.w * 0.5) <= 2,
    `bar ${s?.bar?.w}×${s?.bar?.h} cx ${barCx.toFixed(1)} of ${s?.root.w}`);

  // REAL drag: press on the handle, moves WITH the button, release. A
  // warm-up tap on the resting handle first: the very first gesture on a
  // slider races the async track measure (slider.tsx R5a note — moves
  // no-op while width <= 0), so measure once with a no-op seek at 50%.
  const warm = { x: s.root.x + s.root.w * 0.5, y: s.root.y + s.root.h / 2 };
  await mouse("mouseMoved", warm.x, warm.y); await pump(); await sleep(150);
  await mouse("mousePressed", warm.x, warm.y); await pump(); await sleep(120);
  await mouse("mouseReleased", warm.x, warm.y); await pump(); await sleep(400);
  s = await sliderInfo("demo-slider");
  const from = { x: s.bar.x + s.bar.w / 2, y: s.bar.y + s.bar.h / 2 };
  const to = { x: s.root.x + s.root.w * 0.6, y: from.y };
  const mid = await drag(from, to, 10, async () => {
    const bar = (await sliderInfo("demo-slider")).bar;
    const ind = await indicatorInfo();
    if (bar && bar.w <= 2.6 && ind) return { barW: bar.w, ind, caption: await testidText("demo-slider-caption") };
    return null;
  });
  ok("handle narrows to 2dp while dragging",
    !!mid && Math.abs(mid.barW - 2) <= 0.6, `barW ${mid?.barW}`);
  ok("labeled value indicator appears while dragging",
    !!mid?.ind, JSON.stringify(mid?.ind));
  ok("indicator pill = inverse-surface",
    mid?.ind?.pill === true);
  ok("indicator text tracks the live caption value",
    !!mid && mid.ind.text === String(numbers(mid.caption)[0]),
    `indicator "${mid?.ind?.text}" caption "${mid?.caption}"`);
  await okCaption("real drag updates the caption (50 → 60)", "demo-slider-caption", (t) => t === "Value: 60");
  const cap1 = await testidText("demo-slider-caption");
  ok("drag value snaps to the 5-grid",
    numbers(cap1)[0] % 5 === 0, cap1);
  await waitFor(`!document.querySelector('[data-testid="demo-slider-value-indicator"]')`, 5000);
  ok("indicator unmounts after release", !(await exists("demo-slider-value-indicator")));
  s = await sliderInfo("demo-slider");
  ok("handle width restores to 4dp after release",
    !!s && s.bar && Math.abs(s.bar.w - 4) <= 1, `${s?.bar?.w}`);

  // Tap-to-seek: a press+release at 20% of the track.
  const tapAt = { x: s.root.x + s.root.w * 0.2, y: s.root.y + s.root.h / 2 };
  await mouse("mouseMoved", tapAt.x, tapAt.y); await pump(); await sleep(150);
  await mouse("mousePressed", tapAt.x, tapAt.y); await pump(); await sleep(120);
  await mouse("mouseReleased", tapAt.x, tapAt.y); await pump(); await sleep(400);
  await okCaption("tap seeks to the landing point (20 → caption 'Value: 20')", "demo-slider-caption", (t) => t === "Value: 20");

  // ── Range mode ──
  const rcap0 = await testidText("demo-slider-range-caption");
  ok("range caption reports both slots in slot order (25 · 75)",
    rcap0 === "Range: 25 · 75", rcap0);
  await scrollToTid("demo-slider-range");
  let r = await sliderInfo("demo-slider-range");
  const rWarm = { x: r.root.x + r.root.w * 0.25, y: r.root.y + r.root.h / 2 }; // slot0's spot
  await mouse("mouseMoved", rWarm.x, rWarm.y); await pump(); await sleep(150);
  await mouse("mousePressed", rWarm.x, rWarm.y); await pump(); await sleep(120);
  await mouse("mouseReleased", rWarm.x, rWarm.y); await pump(); await sleep(400);
  const rFrom = { x: r.root.x + r.root.w * 0.25, y: r.root.y + r.root.h / 2 }; // slot0's handle
  const rTo = { x: r.root.x + r.root.w * 0.9, y: rFrom.y };
  const rMid = await drag(rFrom, rTo, 12, async () => ({
    indMain: await exists("demo-slider-value-indicator"),
    indRange: await exists("demo-slider-range-value-indicator"),
  }));
  ok("range drag is unlabeled (no value indicator on either slider)",
    !!rMid && rMid.indMain === false && rMid.indRange === false, JSON.stringify(rMid));
  await okCaption("slot0 dragged ACROSS slot1, reported in SLOT order",
    "demo-slider-range-caption",
    (t) => { const n = numbers(t); return n.length >= 2 && n[0] === 90 && n[1] === 75; });
  const rn = numbers(await testidText("demo-slider-range-caption"));
  ok("crossing allowed: slot0 (90) now sits past slot1 (75)",
    rn[0] > rn[1], `${rn[0]} > ${rn[1]}`);
  r = await sliderInfo("demo-slider-range");
  const expLeft = r.root.x + (75 / 100) * r.root.w + 6;
  const expRight = r.root.x + (90 / 100) * r.root.w - 6;
  ok("drawn active span sorts the crossed slots (75 → 90)",
    !!r && r.active
      && Math.abs(r.active.x - expLeft) <= 4
      && Math.abs(r.active.x + r.active.w - expRight) <= 4,
    `span ${r?.active?.x.toFixed(1)}..${(r?.active ? r.active.x + r.active.w : 0).toFixed(1)} want ${expLeft.toFixed(1)}..${expRight.toFixed(1)}`);
}

console.log(`\nSELECTION PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
