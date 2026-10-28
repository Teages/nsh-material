/**
 * Input-family style probe: verifies the REBUILT token-stack input
 * components (R7a TextField, R7b SearchBar) on the packaged web build
 * through CDP computed styles + REAL mouse/key input — what the headless
 * suite cannot read (the headless evidence is resolver-level, docs/
 * tokens.md; the web renderer encodes only View testIDs as data-testid,
 * so all probe captions are View-wrapped).
 *
 * Covered, from live computed styles, DOM geometry and real input:
 *   1. TextField rest containers: outlined = transparent fill + 4dp
 *      corners on the View + the border as ONE Canvas-drawn segmented
 *      path (an absolute inset-0 child) — the stroke color/width and
 *      the label notch are DOM-UNREADABLE as computed styles (the
 *      web compositor draws off-DOM), so the probe pins the canvas
 *      child's full-bleed presence/geometry and leaves stroke rows to
 *      the resolver-level headless evidence; filled =
 *      surface-container-highest fill, extra-small-top corners (4 top /
 *      0 bottom), 56dp minimum, and the bottom active indicator at its
 *      1dp rest height in on-surface-variant. The filled HOVER
 *      pre-blend (state-layer composited into the background — no
 *      overlay child) via a real buttonless mouse move.
 *   2. Floating label: idle = hidden (opacity 0) resting +12px down;
 *      a REAL click into the input floats it (opacity 1, moved UP into
 *      the border STRADDLE — translateY −16 centers the body-small line
 *      on the top edge; direction pinned, exact positions tolerant
 *      ±4dp), recolors on-surface-variant → primary; focus keeps the
 *      canvas border full-bleed with NO layout shift (a stroke-width
 *      change redraws, never reflows — the width/color rows themselves
 *      are DOM-unreadable). REAL key typing (CDP
 *      Input.dispatchKeyEvent) fills the field, the showcase value
 *      caption tracks it; after blur the POPULATED label stays floated
 *      but returns to the rest color.
 *   3. Error: the password field starts in error (empty < 8 chars) —
 *      error label/supporting recolor (readable); the error OUTLINE
 *      row is canvas-drawn (DOM-unreadable) (not asserted here — resolver-level).
 *      Typing 9+ chars clears the error through the caption + the
 *      label's return to the rest color.
 *   4. Disabled rows: filled container on-surface @0.04 with the
 *      @0.38 indicator + label + input text; outlined disabled label
 *      @0.38 (the outlined disabled OUTLINE row is canvas-drawn (DOM-unreadable) —
 *      resolver-level only).
 *   5. Prefix/suffix spans in the input-text color.
 *   6. SearchBar: 56dp corner-full pill on surface-container-high with
 *      the contained 24dp rest margin; focus via a real click moves the
 *      margin to 12 (the Expressive margin morph) WITHOUT changing the
 *      container color; real typing raises the trailing clear
 *      affordance and the caption tracks the query; clicking clear
 *      empties the value, removes the affordance and KEEPS INPUT FOCUS
 *      (behavior.clearKeepsFocus — coordinator ruling: hub + androidx
 *      silent; focused margin stays 12, focus caption yes).
 *
 * EVERY expected value is resolved at runtime from the repo data files —
 * theme.json cssVars (per scheme) + tokens/text-field.json +
 * tokens/search-bar.json (+ sys.json state-layer opacities) — never
 * eyeballed. Colors compare with ±2/255 channel and ±0.02 alpha
 * tolerance to absorb the renderer's hex-alpha rounding.
 *
 * Canvas icon content stays unreadable by computed styles — resolver-
 * level only, per the engine-source ruling in tools/README.md.
 *
 * Same prerequisites as cdp-smoke.mjs: packaged web build served on
 * :8799 (re-run `nsh package App.tsx --target web` after source
 * changes), Chrome's CDP on :9222 (never launched by this script).
 * SCHEME=dark reruns every assertion against the dark scheme.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";
const REPO = fileURLToPath(new URL("..", import.meta.url));

/* ── Expected values, resolved from the L1 data files ──────────────── */

const cssVars = JSON.parse(readFileSync(join(REPO, "theme.json"))).cssVars[SCHEME];
const TF = JSON.parse(readFileSync(join(REPO, "src/md3/tokens/text-field.json")));
const SB = JSON.parse(readFileSync(join(REPO, "src/md3/tokens/search-bar.json")));
const SYS = JSON.parse(readFileSync(join(REPO, "src/md3/tokens/sys.json")));

/** Role name ("surfaceContainerHighest") → theme.json cssVar hex. */
const hex = (roleName) => {
  const key = "md-" + roleName.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
  const v = cssVars[key];
  if (!v) throw new Error(`no cssVar ${key} for scheme ${SCHEME}`);
  return v;
};
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.replace("#", "").slice(i, i + 2), 16));
/** A token color cell (role name, or {color, opacity} for the disabled
 * rows) → {r,g,b,a} floats. */
const cell = (spec) => {
  const [r, g, b] = rgb(hex(typeof spec === "string" ? spec : spec.color));
  return { r, g, b, a: typeof spec === "string" ? 1 : spec.opacity };
};
/** Flat source-over composite — theme.ts blend (opaque result). */
const blendC = (c, o, alpha) => {
  const a = o.a * alpha;
  return {
    r: o.r * a + c.r * (1 - a),
    g: o.g * a + c.g * (1 - a),
    b: o.b * a + c.b * (1 - a),
    a: 1,
  };
};
const parseCss = (s) => {
  const m = String(s).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(",").map((x) => parseFloat(x));
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
};
/** Channel tolerance ±2/255, alpha ±0.02 (hex-alpha rounding). */
const sameColor = (act, exp) => {
  const p = parseCss(act);
  return !!p
    && Math.abs(p.r - exp.r) <= 2 && Math.abs(p.g - exp.g) <= 2 && Math.abs(p.b - exp.b) <= 2
    && Math.abs(p.a - exp.a) <= 0.02;
};
const fmt = (c) => `rgba(${[c.r, c.g, c.b].map(Math.round).join(", ")}, ${+c.a.toFixed(3)})`;

const G = TF.geometry;
const FLOAT_TY = G.labelFloatShift.value; // the floated label STRADDLES the border (−16)
const HOVER_BLEND = blendC(cell(TF.color.filled.rest.container), cell(TF.color.filled.rest.stateLayer),
  SYS.state.stateLayerOpacity.hover);

/* ── CDP plumbing (probe-selection-style harness) ──────────────────── */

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

let passed = 0, failed = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
const okPoll = async (name, fn, pred, detailOf = (v) => JSON.stringify(v), timeout = 6000) => {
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
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? getComputedStyle(el).${prop} : "MISSING:${tid}"; })()`);
const testidText = async (tid) =>
  String(await evalJs(`document.querySelector('[data-testid="${tid}"]')?.textContent ?? "MISSING:${tid}"`)).trim();
const exists = (tid) => evalJs(`!!document.querySelector('[data-testid="${tid}"]')`);
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]')?.getBoundingClientRect(); return b ? JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }) : "null"; })()`));
async function centerOf(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(300);
  const r = await rectOf(tid);
  if (!r) throw new Error("no rect for " + tid);
  return { x: Math.min(r.x + r.w / 2, 388), y: Math.min(r.y + r.h / 2, 842) }; // clamp into the 390×844 viewport
}
async function pressCenter(tid) {
  const c = await centerOf(tid);
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
}
const mouseAway = async () => { await mouse("mouseMoved", 4, 4); await pump(); await sleep(400); };
async function scrollToTid(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(300);
}
/** A real click at raw coordinates (blur lands here — a non-focusable
 * spot moves focus to <body>). */
async function clickXY(x, y) {
  await mouse("mouseMoved", x, y); await pump(); await sleep(120);
  await mouse("mousePressed", x, y); await pump(); await sleep(120);
  await mouse("mouseReleased", x, y); await pump(); await sleep(300);
}
const captionIs = async (tid, pred, timeout = 6000) => {
  const t0 = Date.now();
  let last = "";
  while (Date.now() - t0 < timeout) {
    last = await testidText(tid);
    if (pred(last)) return last;
    await pump(); await sleep(200);
  }
  throw new Error(`caption ${tid} never matched (last: "${last}")`);
};
const okCaption = async (name, tid, pred) => {
  try { ok(name, true, await captionIs(tid, pred)); }
  catch (e) { ok(name, false, String(e.message ?? e).slice(0, 160)); }
};
/** REAL typing: CDP key events into the focused input (the nsh web
 * Input is a native <input>/<textarea>; per-char keyDown carries the
 * text, the runtime's field branch never preventDefaults regular keys). */
async function typeText(text) {
  for (const ch of text) {
    const upper = ch.toUpperCase();
    const isDigit = ch >= "0" && ch <= "9";
    const vk = isDigit ? 48 + Number(ch) : upper.charCodeAt(0);
    const code = isDigit ? "Digit" + ch : "Key" + upper;
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, code, text: ch, unmodifiedText: ch, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await pump(); await sleep(70);
  }
}
const inputValue = (tid) =>
  // The testid lands on the wrapper DIV the renderer positions; the
  // native <input>/<textarea> is its child — read the value from the
  // native field (the wrapper has no .value property).
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); const inp = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") ? el : el?.querySelector("input, textarea"); return inp ? inp.value : null; })()`);

/* ── Component-specific DOM finders (the web renderer positions ALL
      children absolutely — probe-button-style §9 — so children are
      identified by size/offset, never DOM order) ──────────────────── */

/** The outlined border's CANVAS: the one absolute inset-0 child (the
 * segmented path with the label notch is drawn off-DOM by the
 * compositor — stroke color/width/gap are DOM-unreadable; only the
 * child's presence + full-bleed geometry are assertible). */
const canvasBorderInfo = (tid) => evalJs(`(() => {
  const host = document.querySelector('[data-testid="${tid}-field"]');
  if (!host) return JSON.stringify(null);
  const cv = [...host.children].find(ch => {
    if (ch.classList.contains("nsh-border")) return false;
    const cs = getComputedStyle(ch);
    return cs.position === "absolute" && parseFloat(cs.top) === 0 && parseFloat(cs.bottom) === 0
      && parseFloat(cs.left) === 0 && parseFloat(cs.right) === 0;
  });
  if (!cv) return JSON.stringify(null);
  const hb = host.getBoundingClientRect(), cb = cv.getBoundingClientRect();
  return JSON.stringify({
    fullBleed: Math.abs(cb.x - hb.x) <= 0.5 && Math.abs(cb.y - hb.y) <= 0.5
      && cb.width >= hb.width - 1 && cb.height >= hb.height - 1,
    w: cb.width, h: cb.height,
  });
})()`).then((s) => JSON.parse(s));

/** The filled field's bottom active indicator: absolute, bottom-anchored,
 * full-width, ≤2.5dp tall. */
const indicatorInfo = (tid) => evalJs(`(() => {
  const host = document.querySelector('[data-testid="${tid}-field"]');
  if (!host) return JSON.stringify(null);
  const ind = [...host.children].find(ch => {
    if (ch.classList.contains("nsh-border")) return false;
    const cs = getComputedStyle(ch);
    return cs.position === "absolute" && parseFloat(cs.bottom) === 0 && parseFloat(cs.height) <= 2.5;
  });
  if (!ind) return JSON.stringify(null);
  const cs = getComputedStyle(ind);
  return JSON.stringify({ h: parseFloat(cs.height), bg: cs.backgroundColor });
})()`).then((s) => JSON.parse(s));

/** The floating-label slot: the 16dp transformed child that hosts no
 * input. ty/scale from the matrix; y = on-screen top; color from the
 * label Text. Label GEOMETRY may move under the notch task — only
 * direction + tolerant positions are asserted. */
const labelInfo = (tid, text) => evalJs(`(() => {
  const host = document.querySelector('[data-testid="${tid}-field"]');
  if (!host) return JSON.stringify(null);
  const wrap = [...host.children].find(ch => {
    const cs = getComputedStyle(ch);
    return Math.abs(parseFloat(cs.height) - ${G.vertical.labelSlotLineHeight}) <= 1.5
      && cs.transform !== "none" && !ch.querySelector(".nsh-field");
  });
  if (!wrap) return JSON.stringify(null);
  const cs = getComputedStyle(wrap);
  const m = cs.transform.match(/matrix\\(([^)]+)\\)/);
  const parts = m ? m[1].split(",").map(Number) : [1, 0, 0, 1, 0, 0];
  // The renderer splits the label into per-character SPAN leaves and
  // applies the themed color THERE — the first matching node (the
  // wrapper DIV) only inherits the app default. Take the LAST match
  // (the leaf run) — measurement fix R7, documented in
  // docs/verification-r7.md.
  const el = [...wrap.querySelectorAll("*")].filter(x => x.textContent.trim() === ${JSON.stringify(text)}).pop();
  return JSON.stringify({
    op: parseFloat(cs.opacity), ty: parts[5], scale: parts[0],
    y: wrap.getBoundingClientRect().y,
    color: el ? getComputedStyle(el).color : null,
  });
})()`).then((s) => JSON.parse(s));

/** A bare text span inside a field by exact trimmed text (prefix/suffix;
 * the input itself is excluded). */
const spanColor = (tid, text) => evalJs(`(() => {
  const host = document.querySelector('[data-testid="${tid}-field"]');
  if (!host) return null;
  const el = [...host.querySelectorAll("*")].find(x =>
    x.classList && !x.classList.contains("nsh-field") && x.children.length === 0
    && x.textContent.trim() === ${JSON.stringify(text)});
  return el ? getComputedStyle(el).color : null;
})()`);

/* ═══════════════════════ Navigate ═══════════════════════ */

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
await send("Page.navigate", { url: process.env.APP_URL ?? "http://127.0.0.1:8799/" });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);

// open the inputs page (mirrors cdp-smoke's category press)
await pressCenter("category-inputs");
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Text fields"))`, 12000);
await waitFor(`!!document.querySelector('[data-testid="demo-textfield-outlined"]')`, 12000);

/* ═══════════════════════ 1 — TextField containers at rest ═══════════════════════ */
{
  await mouseAway();
  const oField = "demo-textfield-outlined-field";
  // The border (incl. the label notch) is ONE Canvas path drawn off-DOM
  // — stroke color/width/gap are DOM-unreadable; assert the canvas
  // child's presence + full-bleed geometry (resolver-level evidence
  // covers the 1dp outline color row headlessly).
  const oCanvas = await canvasBorderInfo("demo-textfield-outlined");
  ok("outlined container: transparent fill, extra-small corners, full-bleed canvas border overlay",
    (await styleOf(oField, "backgroundColor")) === "rgba(0, 0, 0, 0)"
      && Math.abs(px(await styleOf(oField, "borderTopLeftRadius")) - G.container.shape.cornerValue) <= 1
      && Math.abs(px(await styleOf(oField, "borderBottomLeftRadius")) - G.container.shape.cornerValue) <= 1
      && !!oCanvas && oCanvas.fullBleed,
    `r ${await styleOf(oField, "borderTopLeftRadius")} canvas ${JSON.stringify(oCanvas)}`);

  const fBg = await styleOf("demo-textfield-filled-field", "backgroundColor");
  const fRect = await rectOf("demo-textfield-filled-field");
  ok("filled container = surface-container-highest, extra-small-TOP corners (4 top / 0 bottom)",
    sameColor(fBg, cell(TF.color.filled.rest.container))
      && Math.abs(px(await styleOf("demo-textfield-filled-field", "borderTopLeftRadius")) - G.container.shape.cornerValue) <= 1
      && px(await styleOf("demo-textfield-filled-field", "borderBottomLeftRadius")) <= 0.5,
    `${fBg} want ${fmt(cell(TF.color.filled.rest.container))} rTL ${await styleOf("demo-textfield-filled-field", "borderTopLeftRadius")} rBL ${await styleOf("demo-textfield-filled-field", "borderBottomLeftRadius")}`);
  ok("filled field is at least the 56dp minimum",
    !!fRect && fRect.h >= G.container.minHeight - 1, `h ${fRect?.h}`);

  const ind = await indicatorInfo("demo-textfield-filled");
  ok("rest active indicator = 1dp in on-surface-variant",
    !!ind && Math.abs(ind.h - G.activeIndicator.restHeight) <= 0.6
      && sameColor(ind.bg, cell(TF.color.filled.rest.indicator)),
    `h ${ind?.h} bg ${ind?.bg} want ${fmt(cell(TF.color.filled.rest.indicator))}`);

  // Filled hover pre-blend: real buttonless move onto the container's
  // padding (avoids the input so hover stays a container event).
  await scrollToTid("demo-textfield-filled-field");
  const fr = await rectOf("demo-textfield-filled-field");
  await mouse("mouseMoved", fr.x + 8, fr.y + fr.h / 2); await pump(); await sleep(450);
  const hBg = await styleOf("demo-textfield-filled-field", "backgroundColor");
  ok("hover pre-blends the on-surface 8% layer into the fill (flat, no overlay)",
    sameColor(hBg, HOVER_BLEND), `${hBg} want ${fmt(HOVER_BLEND)}`);
  await mouseAway();

  await scrollToTid("demo-textfield-outlined-field");
  const idle = await labelInfo("demo-textfield-outlined", "Name");
  ok("idle label is hidden (opacity 0) resting below its float rest",
    !!idle && idle.op <= 0.05 && idle.ty >= G.vertical.labelIdleShift - 4,
    `op ${idle?.op} ty ${idle?.ty} (want ≥ ${G.vertical.labelIdleShift - 4})`);
}

/* ═══════════════════════ 2 — Focus: label straddle + real typing ═══════════════════════ */
{
  await scrollToTid("demo-textfield-outlined-input"); // same scroll position for both label reads
  const idle = await labelInfo("demo-textfield-outlined", "Name");
  await pressCenter("demo-textfield-outlined-input"); // REAL click into the field
  const fl = await okPoll("click focuses: label floats in (opacity 1)",
    () => labelInfo("demo-textfield-outlined", "Name"),
    (l) => !!l && l.op >= 0.95, (l) => `op ${l?.op}`);
  ok("floated label recolors to primary",
    !!fl && sameColor(fl.color, cell(TF.color.outlined.focus.label)),
    `${fl?.color} want ${fmt(cell(TF.color.outlined.focus.label))}`);
  ok("label moved UP into the border straddle (idle +12 → floated −16; position ±4dp)",
    !!fl && !!idle && idle.y - fl.y >= 6 && Math.abs(fl.ty - FLOAT_TY) <= 4,
    `y ${idle?.y?.toFixed(1)} → ${fl?.y?.toFixed(1)} ty ${fl?.ty} (want ${FLOAT_TY})`);

  // The 1→3dp stroke-width and outline→primary recolor live INSIDE the
  // canvas path (DOM-unreadable as computed styles); the readable
  // focus equivalents are that the border canvas stays mounted and
  // full-bleed and that nothing reflows (a stroke-width change redraws,
  // never reflows).
  const hBefore = (await rectOf("demo-textfield-outlined-field")).h;
  const fCanvas = await okPoll("focus keeps the border canvas mounted + full-bleed",
    () => canvasBorderInfo("demo-textfield-outlined"),
    (c) => !!c && c.fullBleed, (c) => JSON.stringify(c));
  const hAfter = (await rectOf("demo-textfield-outlined-field")).h;
  ok("stroke-width change never reflows (no layout shift on focus)",
    !!fCanvas && Math.abs(hAfter - hBefore) <= 0.5, `h ${hBefore} → ${hAfter}`);

  await typeText("R7a");
  await okCaption("REAL typing lands: value caption tracks the typed text", "demo-textfield-value", (t) => t === "Typed: R7a");

  // Blur via a REAL click into another field's input — mousedown on a
  // non-focusable caption does not move focus on web (browser rule), so
  // a caption click cannot blur (measurement fix R7, documented in
  // docs/verification-r7.md). The filled field is inert for the later
  // sections' reads.
  await pressCenter("demo-textfield-filled-input");
  const pop = await okPoll("populated blur keeps the label floated (populated anatomy)",
    () => labelInfo("demo-textfield-outlined", "Name"),
    (l) => !!l && l.op >= 0.95, (l) => `op ${l?.op}`);
  ok("populated label returns to the rest color (on-surface-variant)",
    !!pop && sameColor(pop.color, cell(TF.color.outlined.rest.label)),
    `${pop?.color} want ${fmt(cell(TF.color.outlined.rest.label))}`);
}

/* ═══════════════════════ 3 — Error ═══════════════════════ */
{
  await mouseAway();
  await scrollToTid("demo-textfield-error-field");
  // DOM-UNREADABLE: the error outline row (error color, 1dp) draws in
  // the canvas path — resolver-level only; the readable error surfaces
  // are the label + supporting text below.
  const eLabel = await labelInfo("demo-textfield-error", "Password");
  ok("error label recolors to error (the idle slot already carries the state color)",
    !!eLabel && eLabel.op <= 0.05 && sameColor(eLabel.color, cell(TF.color.outlined.error.label)),
    `op ${eLabel?.op} ${eLabel?.color} want ${fmt(cell(TF.color.outlined.error.label))}`);
  const eSup = await evalJs(`(() => {
    const host = document.querySelector('[data-testid="demo-textfield-error"]');
    if (!host) return null;
    const el = [...host.querySelectorAll("*")].find(x => x.children.length === 0 && x.textContent.trim() === "Password is too short");
    return el ? getComputedStyle(el).color : null;
  })()`);
  ok("error supporting text recolors to error",
    !!eSup && sameColor(eSup, cell(TF.color.outlined.error.supporting)),
    `${eSup} want ${fmt(cell(TF.color.outlined.error.supporting))}`);

  await pressCenter("demo-textfield-error-input");
  await typeText("fixated99"); // 9 chars ≥ 8 → error clears
  await okCaption("typing 9 chars clears the error through the caption",
    "demo-textfield-error-caption", (t) => t === "Password: 9 characters");
  await pressCenter("demo-textfield-filled-input"); // blur → rest row (real click into another input)
  await okPoll("cleared field: label resolves back to the rest color (error → rest)",
    () => labelInfo("demo-textfield-error", "Password"),
    (l) => !!l && sameColor(l.color, cell(TF.color.outlined.rest.label)),
    (l) => `${l?.color} want ${fmt(cell(TF.color.outlined.rest.label))}`);
}

/* ═══════════════════════ 4 — Disabled rows ═══════════════════════ */
{
  await mouseAway();
  const dContainer = await styleOf("demo-textfield-disabled-field", "backgroundColor");
  ok("filled disabled container = on-surface @0.04",
    sameColor(dContainer, cell(TF.color.filled.disabled.container)),
    `${dContainer} want ${fmt(cell(TF.color.filled.disabled.container))}`);
  const dInd = await indicatorInfo("demo-textfield-disabled");
  ok("filled disabled indicator = on-surface @0.38",
    !!dInd && sameColor(dInd.bg, cell(TF.color.filled.disabled.indicator)),
    `${dInd?.bg} want ${fmt(cell(TF.color.filled.disabled.indicator))}`);
  const dLabel = await labelInfo("demo-textfield-disabled", "Employee ID");
  // Same wrapper/native-field split as inputValue: the themed color sits
  // on the native <input> INSIDE the testid wrapper.
  const dInput = await evalJs(`(() => { const el = document.querySelector('[data-testid="demo-textfield-disabled-input"]'); const inp = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") ? el : el?.querySelector("input, textarea"); return inp ? getComputedStyle(inp).color : null; })()`);
  ok("disabled content rows @0.38 (label + input text)",
    !!dLabel && sameColor(dLabel.color, cell(TF.color.filled.disabled.label))
      && !!dInput && sameColor(dInput, cell(TF.color.filled.disabled.input)),
    `label ${dLabel?.color} input ${dInput} want ${fmt(cell(TF.color.filled.disabled.label))}`);
  const doLabel = await labelInfo("demo-textfield-disabled-outlined", "Region");
  ok("outlined disabled label = on-surface @0.38 (outline row canvas-drawn (DOM-unreadable) — resolver-level)",
    !!doLabel && sameColor(doLabel.color, cell(TF.color.outlined.disabled.label)),
    `${doLabel?.color} want ${fmt(cell(TF.color.outlined.disabled.label))}`);
}

/* ═══════════════════════ 5 — Prefix / suffix ═══════════════════════ */
{
  await mouseAway();
  const pre = await spanColor("demo-textfield-prefix", "$");
  ok("prefix span renders in the input-text row color (on-surface-variant)",
    !!pre && sameColor(pre, cell(TF.color.outlined.rest.prefix)),
    `${pre} want ${fmt(cell(TF.color.outlined.rest.prefix))}`);
  const suf = await spanColor("demo-textfield-prefix", "USD");
  ok("suffix span renders in the input-text row color (on-surface-variant)",
    !!suf && sameColor(suf, cell(TF.color.outlined.rest.suffix)),
    `${suf} want ${fmt(cell(TF.color.outlined.rest.suffix))}`);
}

/* ═══════════════════════ 6 — SearchBar ═══════════════════════ */
{
  await mouseAway();
  await scrollToTid("demo-searchbar");
  const bRect = await rectOf("demo-searchbar");
  ok("bar is the 56dp corner-full pill (radius 28)",
    !!bRect && Math.abs(bRect.h - SB.container.height) <= 1
      && Math.abs(px(await styleOf("demo-searchbar", "borderRadius")) - SB.container.height / 2) <= 1,
    `h ${bRect?.h} r ${await styleOf("demo-searchbar", "borderRadius")}`);
  const bBg = await styleOf("demo-searchbar", "backgroundColor");
  ok("bar container = surface-container-high",
    sameColor(bBg, cell(SB.container.color)), `${bBg} want ${fmt(cell(SB.container.color))}`);
  // The web layout engine CONSUMES margin into the absolutely-positioned
  // frame (left/top/width/height — computed marginLeft is always 0px),
  // so the margin morph is measured as the bar's inset from its parent's
  // content box (measurement fix R7, documented in
  // docs/verification-r7.md).
  const barInset = async () => JSON.parse(await evalJs(`(() => {
    const el = document.querySelector('[data-testid="demo-searchbar"]');
    const p = el.parentElement;
    const b = el.getBoundingClientRect(), pb = p.getBoundingClientRect();
    return JSON.stringify({ inset: b.x - pb.x - parseFloat(getComputedStyle(p).paddingLeft), w: b.width });
  })()`));
  const restG = await barInset();
  ok("contained rest margin = 24dp",
    Math.abs(restG.inset - SB.focus.marginMorph.unfocused) <= 1, `inset ${restG.inset.toFixed(1)} w ${restG.w.toFixed(1)}`);

  await pressCenter("demo-searchbar-input"); // REAL click focuses the input
  await okPoll("focus morphs the margin to 12dp (search grows wider)",
    barInset,
    (g) => Math.abs(g.inset - SB.focus.marginMorph.focused) <= 1
      && g.w >= restG.w + (SB.focus.marginMorph.unfocused - SB.focus.marginMorph.focused) * 2 - 2,
    (g) => `inset ${g.inset.toFixed(1)} w ${g.w.toFixed(1)} (rest w ${restG.w.toFixed(1)})`);
  await okCaption("focus caption reports yes", "demo-searchbar-focus", (t) => t === "focus: yes");
  // The real pointer rests INSIDE the bar while it focuses it, so the
  // hover state layer legitimately composites over the fill (the M3
  // focus row changes nothing; hover adds the on-surface 8% layer).
  // Expected: exactly the flat hover pre-blend — no separate focus fill
  // (measurement fix R7, documented in docs/verification-r7.md).
  const SB_HOVER = blendC(cell(SB.container.color), cell("onSurface"), SYS.state.stateLayerOpacity.hover);
  ok("focused (pointer inside = hovered) container = the hover pre-blend, no separate focus fill",
    sameColor(await styleOf("demo-searchbar", "backgroundColor"), SB_HOVER),
    await styleOf("demo-searchbar", "backgroundColor"));
  await pressCenter("demo-search-input"); // blur via a REAL click into the other bar's input (captions can't take focus — browser rule)
  await okPoll("blur restores the 24dp margin and the focus caption reports no",
    async () => ({ g: await barInset(), cap: await testidText("demo-searchbar-focus") }),
    (v) => Math.abs(v.g.inset - SB.focus.marginMorph.unfocused) <= 1 && v.cap === "focus: no",
    (v) => `inset ${v.g.inset.toFixed(1)} cap "${v.cap}"`);

  ok("clear affordance absent while empty", !(await exists("demo-searchbar-clear")));
  await pressCenter("demo-searchbar-input");
  await typeText("hello");
  await okPoll("REAL typing fills the bar's input",
    () => inputValue("demo-searchbar-input"),
    (v) => v === "hello", (v) => String(v));
  await okCaption("bar value caption tracks the query", "demo-searchbar-caption", (t) => t === "query: hello");
  await okPoll("typing raises the trailing clear affordance",
    () => exists("demo-searchbar-clear"), (v) => v === true, (v) => String(v));

  await pressCenter("demo-searchbar-clear");
  await okCaption("clicking clear empties the value through the caption",
    "demo-searchbar-caption", (t) => t === "query:"); // textContent trims the trailing space
  await okPoll("clear affordance unmounts when empty",
    () => exists("demo-searchbar-clear"), (v) => v === false, (v) => String(v));
  // Clear KEEPS INPUT FOCUS — this assert follows the RULING
  // (tokens/search-bar.json behavior.clearKeepsFocus: coordinator ruling
  // 2026-10-31, hub + androidx SILENT on focus-after-clear; ruled by
  // affordance placement + platform precedents), not merely the
  // implementation (search-bar.tsx: onChange("") then input.focus()).
  // The bar settles in the focused 12dp morph with the focus caption yes.
  await okPoll("clear keeps input focus (RULING — sources silent): caption yes, margin stays 12",
    async () => ({ g: await barInset(), cap: await testidText("demo-searchbar-focus") }),
    (v) => Math.abs(v.g.inset - SB.focus.marginMorph.focused) <= 1 && v.cap === "focus: yes",
    (v) => `inset ${v.g.inset.toFixed(1)} cap "${v.cap}"`);
}

/* ═══════════════════════ 7 — SearchView ═══════════════════════ */
{
  await mouseAway();
  // The rebuilt view embeds the SearchBar under the SAME base testID, so
  // the header input is demo-searchview-input, the clear affordance
  // demo-searchview-clear and the back affordance demo-searchview-back
  // (the component's derivation — no extra demo ids needed).
  await scrollToTid("demo-searchview-open");
  await pressCenter("demo-searchview-open"); // REAL click opens the view
  await okPoll("trigger click mounts the view (embedded bar input present)",
    () => exists("demo-searchview-input"), (v) => v === true, (v) => String(v));
  await pressCenter("demo-searchview-input"); // real click focuses the header input
  await okCaption("embedded input focus reports yes", "demo-searchview-focus", (t) => t === "focus: yes");
  await typeText("sat");
  await okCaption("REAL typing echoes through the query caption", "demo-searchview-caption", (t) => t === "query: sat");
  await okPoll("typing raises the bar's trailing clear affordance",
    () => exists("demo-searchview-clear"), (v) => v === true, (v) => String(v));
  await pressCenter("demo-searchview-clear");
  await okCaption("clicking clear empties the query", "demo-searchview-caption", (t) => t === "query:");
  // Escape is a real key event; the view binds escape while open (with
  // when:"always" so it fires while the input holds focus), close()
  // dismisses the keyboard and animates the surface out.
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await okPoll("Escape unmounts the view (exit animation settles)",
    () => exists("demo-searchview-input"), (v) => v === false, (v) => String(v), 8000);
  await pressCenter("demo-searchview-open"); // reopen works
  await okPoll("reopening mounts the view again (query state preserved)",
    async () => ({ present: await exists("demo-searchview-input"), cap: await testidText("demo-searchview-caption") }),
    (v) => v.present === true && v.cap === "query:", (v) => JSON.stringify(v));
  await pressCenter("demo-searchview-back"); // the header back affordance
  await okPoll("the back affordance closes the view too",
    () => exists("demo-searchview-input"), (v) => v === false, (v) => String(v), 8000);
}

console.log(`\nINPUTS PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
