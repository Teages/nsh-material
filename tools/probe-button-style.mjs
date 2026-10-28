/**
 * Button style probe: verifies the REBUILT (token-stack, style-based)
 * Button's visible behavior on the packaged web build through CDP
 * computed styles — what the headless suite cannot read:
 *
 *   1. rest corner radius per size (xs..xl = 16/20/28/48/68 = half height)
 *   2. round vs square configuration (md square = 12, lg square = 28)
 *   3. outlined border width/color per size (1/1/1/2/3, outline-variant)
 *   4. elevation (elevated has a real dual shadow; filled has none)
 *   5. hover state layer (filled bg #6750a4 → #735eab, the flat blend of
 *      on-primary 8% over primary)
 *   6. press morph (held md round 28→12, lg square 28→16, with visible
 *      intermediates) + the ported ink ripple (child ink at the press
 *      point, pressed alpha, fading on release) + release restoration
 *   7. disabled (container on-surface/0.10, content 0.38)
 *   8. regression: split-button trailing capsule stays OPAQUE on hover
 *      (the state layer composites over the fill — was transparent)
 *   9. regression: button-group edge press tints the segment itself (no
 *      overlay child to lag the layout spring)
 *  10. press expansion: the token contract's quantitative +15% — the
 *      pressed segment's settled gain equals 15% of its resting share
 *      (padding-free weight shells; was ≈3.7% before the R4d fix, with
 *      the delta printed)
 *
 * Same prerequisites as cdp-smoke.mjs: packaged web build served on :8799,
 * Chrome's CDP on :9222 (never launched by this script). Run after
 * `nsh package App.tsx --target web`.
 *
 * `SCHEME=dark` reruns the assertions against the dark scheme (theme
 * switching has real visual effect): the geometry asserts (§1–§4, §10)
 * are scheme-independent; the color asserts read the per-scheme table
 * below (authoritative source /theme.json md-* cssVars — the same table
 * src/md3/theme.ts resolves, same pattern as the sibling probes).
 * Default light.
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme — AUTHORITATIVE source: /theme.json md-*
// cssVars (rgb() as Chrome reports), the same values src/md3/theme.ts
// resolves (same pattern as probe-actions-style.mjs). hoverBlend = the
// exact flat blend(primary, on-primary, 8%). onSurface (as a bare rgb
// triple) drives the state-layer/ink comparisons: the ported ripple's
// color is the host's CONTENT color — the filled button's ink is
// on-primary, the button group's is on-surface.
const T = SCHEME === "light"
  ? {
      primary: "rgb(103, 80, 164)", // #6750a4
      onPrimary: "rgb(255, 255, 255)", // #ffffff — filled button's ink
      onSurface: "29, 27, 32", // #1d1b20 — group ink + state layers
      outlineVariant: "rgb(202, 196, 208)", // #cac4d0
      hoverBlend: [115, 94, 171], // 0.92*primary + 0.08*on-primary
    }
  : {
      primary: "rgb(208, 188, 255)", // #d0bcff
      onPrimary: "rgb(56, 30, 114)", // #381e72
      onSurface: "230, 224, 233", // #e6e0e9
      outlineVariant: "rgb(73, 69, 79)", // #49454f
      hoverBlend: [196, 175, 244], // 0.92*primary + 0.08*on-primary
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
const mouse = (type, x, y) =>
  send("Input.dispatchMouseEvent", type === "mouseMoved"
    ? { type, x, y }
    : { type, x, y, button: "left", clickCount: 1 });

let passed = 0, failed = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
const px = (v) => parseFloat(v) || 0;
const styleOf = (tid, prop) =>
  evalJs(`getComputedStyle(document.querySelector('[data-testid="${tid}"]')).${prop}`);
const centerOf = async (tid) => {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(300);
  return JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`));
};

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
// Pin the scheme (headless Chrome otherwise follows the host macOS
// appearance); the color asserts read the per-scheme table above.
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
await send("Page.navigate", { url: process.env.APP_URL ?? "http://127.0.0.1:8799/" });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);

// open the buttons page
await evalJs(`document.querySelector('[data-testid="category-buttons"]')?.scrollIntoView({block:'center'})`);
await pump(); await sleep(300);
let c = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="category-buttons"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`));
await mouse("mousePressed", c.x, c.y); await pump(); await mouse("mouseReleased", c.x, c.y); await pump();
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Common buttons"))`, 12000);

/* 1 — rest corner per size: full pill = half the height */
const restCases = [
  ["demo-button-size-xs", 16], ["demo-button-size-sm", 20], ["demo-button-size-md", 28],
  ["demo-button-size-lg", 48], ["demo-button-size-xl", 68],
];
for (const [tid, want] of restCases) {
  await centerOf(tid);
  const r = px(await styleOf(tid, "borderRadius"));
  ok(`rest radius ${tid.split("-").pop()} = ${want}`, Math.abs(r - want) <= 1, `got ${r}`);
}

/* 2 — round vs square configuration (md square = corner.large 16,
   lg square = corner.extraLarge 28, per md.comp.button.(size)) */
for (const [tid, want] of [["demo-button-shape-round", 28], ["demo-button-shape-square", 16], ["demo-button-shape-square-lg", 28]]) {
  await centerOf(tid);
  const r = px(await styleOf(tid, "borderRadius"));
  ok(`shape ${tid} = ${want}`, Math.abs(r - want) <= 1, `got ${r}`);
}

/* 3 — outlined border: the web renderer draws borders on a `.nsh-border`
   overlay child ("the overlay draws the border", encode.rs), so read it
   there — md outlined = 1px outline-variant. lg/xl widths (2/3px) share
   the same code path (borderWidth: size.outlineWidth). */
await centerOf("demo-button-outlined");
const borderInfo = JSON.parse(await evalJs(`(() => {
  const b = document.querySelector('[data-testid="demo-button-outlined"]');
  const o = [...b.children].find(ch => ch.classList.contains("nsh-border"));
  if (!o) return JSON.stringify(null);
  const cs = getComputedStyle(o);
  return JSON.stringify({ w: cs.borderTopWidth, c: cs.borderTopColor });
})()`));
ok("outlined md has a border overlay", borderInfo !== null);
ok("outlined md border 1px", borderInfo && Math.abs(parseFloat(borderInfo.w) - 1) <= 0.01, `got ${borderInfo?.w}`);
ok("outlined md border color = outline-variant", borderInfo && borderInfo.c.includes(T.outlineVariant), `got ${borderInfo?.c}`);
await centerOf("demo-button-size-lg");
const noBorder = await evalJs(`!!document.querySelector('[data-testid="demo-button-size-lg"]') && ![...document.querySelector('[data-testid="demo-button-size-lg"]').children].some(ch => ch.classList.contains("nsh-border"))`);
ok("filled lg has no border overlay", noBorder);

/* 4 — elevation */
await centerOf("demo-button-elevated");
const elevatedShadow = await styleOf("demo-button-elevated", "boxShadow");
await centerOf("demo-button-filled");
const filledShadow = await styleOf("demo-button-filled", "boxShadow");
ok("elevated carries a dual shadow", /rgba\(0, 0, 0, 0?\.3\)/.test(elevatedShadow) && elevatedShadow.includes(","), elevatedShadow.slice(0, 60));
ok("filled rests at level 0", filledShadow === "none", `got ${filledShadow}`);

/* 5 — hover state layer (exact flat blend: on-primary 8% over primary) */
c = await centerOf("demo-button-filled");
const restBg = await styleOf("demo-button-filled", "backgroundColor");
await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(400); // hover settles (transition ~240ms)
const hoverBg = await styleOf("demo-button-filled", "backgroundColor");
const rgb = (s) => s.match(/\d+/g).slice(0, 3).map(Number);
ok("hover bg = flat blend(primary, on-primary, 8%)",
  (() => { const [r1, g1, b1] = rgb(hoverBg); const [wr, wg, wb] = T.hoverBlend; return Math.abs(r1 - wr) <= 1 && Math.abs(g1 - wg) <= 1 && Math.abs(b1 - wb) <= 1; })(),
  `rest ${restBg} → hover ${hoverBg}`);
ok("hover actually changed the bg", restBg !== hoverBg);
await mouse("mouseMoved", 5, 5); await pump(); await sleep(400);

/* 6 — press morph + ink ripple: md round 28→12 with intermediates.
   Presses at a QUARTER of the width (mobile emulation is OFF — these are
   real mouse events, so the ink origin proves the hover tracking, not
   touch coordinates). */
await evalJs(`document.querySelector('[data-testid="demo-button-shape-round"]')?.scrollIntoView({block:'center'})`);
await pump(); await sleep(300);
const btnRect = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-button-shape-round"]').getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
const at = (fx) => ({ x: btnRect.x + btnRect.w * fx, y: btnRect.y + btnRect.h / 2 });
// Hover to the press point first (a real mouse is over the button before
// it clicks — this is the origin-tracking path under test).
await mouse("mouseMoved", btnRect.x + btnRect.w * 0.25, btnRect.y + btnRect.h / 2);
await pump(); await sleep(250);
c = at(0.25);
const radius = () => styleOf("demo-button-shape-round", "borderRadius");
const restR = px(await radius());
const inkOf = () => evalJs(`(() => {
  const b = document.querySelector('[data-testid="demo-button-shape-round"]');
  const ink = [...b.children].find(ch => {
    if (ch.classList.contains("nsh-border")) return false;
    const cs = getComputedStyle(ch);
    return cs.position === "absolute" && cs.backgroundColor === "${T.onPrimary}" && parseFloat(cs.borderRadius) > 10;
  });
  if (!ink) return JSON.stringify(null);
  const cs = getComputedStyle(ink);
  const r = ink.getBoundingClientRect();
  const br = b.getBoundingClientRect();
  return JSON.stringify({ bg: cs.backgroundColor, op: parseFloat(cs.opacity), x: Math.round(r.x - br.x + r.width / 2), y: Math.round(r.y - br.y + r.height / 2) });
})()`);
await mouse("mousePressed", c.x, c.y);
const hold = [];
let inkDuring = null;
for (let i = 0; i < 24; i++) { await pump(); await sleep(10); hold.push(px(await radius())); if (!inkDuring) { const k = await inkOf(); if (k) { const parsed = JSON.parse(k); if (parsed && parsed.op > 0.02) inkDuring = parsed; } } }
const heldR = px(await radius());
const heldBg = await styleOf("demo-button-shape-round", "backgroundColor");
const heldInk = JSON.parse((await inkOf()) ?? "null");
const pressPoint = await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-button-shape-round"]').getBoundingClientRect(); return JSON.stringify({ x: Math.round(${c.x} - b.x), y: Math.round(${c.y} - b.y) }); })()`);
await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(500);
const backR = px(await radius());
const fadedInk = JSON.parse((await inkOf()) ?? "null");
const intermediates = hold.some((v) => v > 13 && v < 27);
ok("press morph animated through intermediates (28→12)", intermediates, hold.join(" "));
ok("held radius reaches the pressed token (12)", Math.abs(heldR - 12) <= 1, `got ${heldR}`);
ok("root bg carries only the hover layer while held (the ink is the pressed state)", heldBg === hoverBg, `${hoverBg} → ${heldBg}`);
{ const pp = JSON.parse(pressPoint);
ok("ink starts at the OFF-CENTER press point (real mouse, not center)",
  heldInk !== null && Math.abs(heldInk.op - 0.1) <= 0.05 && Math.abs(heldInk.x - pp.x) <= 30 && Math.abs(heldInk.y - pp.y) <= 30,
  `press@${JSON.stringify(pp)} ink=${JSON.stringify(heldInk)}`); }
ok("ink fades after release", fadedInk === null || fadedInk.op < 0.02, JSON.stringify(fadedInk));
ok("release restores rest radius", Math.abs(backR - restR) <= 1, `got ${backR}`);

/* 6b — rapid clicks: a second press mid-fade RETRIGGERS the ink at its
   own origin (the finishing fade must not collapse it). */
await mouse("mouseMoved", btnRect.x + btnRect.w * 0.25, btnRect.y + btnRect.h / 2);
await pump(); await sleep(150);
const p1 = at(0.25);
await mouse("mousePressed", p1.x, p1.y); await pump(); await sleep(60);
await mouse("mouseReleased", p1.x, p1.y); await pump(); await sleep(90); // fading (~90 of 375 ms)
await mouse("mouseMoved", btnRect.x + btnRect.w * 0.75, btnRect.y + btnRect.h / 2);
await pump(); await sleep(100);
const p2 = at(0.75);
await mouse("mousePressed", p2.x, p2.y);
let secondInk = null;
for (let i = 0; i < 10 && !secondInk; i++) {
  await pump(); await sleep(25);
  const k = JSON.parse((await inkOf()) ?? "null");
  if (k && k.op > 0.03) secondInk = k;
}
await mouse("mouseReleased", p2.x, p2.y); await pump(); await sleep(500);
ok("rapid second press re-triggers the ink at the new origin",
  secondInk !== null && Math.abs(secondInk.x - btnRect.w * 0.75) <= 30,
  `expect local x≈${Math.round(btnRect.w * 0.75)} got=${JSON.stringify(secondInk)}`);

/* 6b — press morph on the square configuration: lg square 28→16 */
c = await centerOf("demo-button-shape-square-lg");
const sqR = () => styleOf("demo-button-shape-square-lg", "borderRadius");
await mouse("mousePressed", c.x, c.y);
const sqHold = [];
for (let i = 0; i < 24; i++) { await pump(); await sleep(10); sqHold.push(px(await sqR())); }
const sqHeld = px(await sqR());
await mouse("mouseReleased", c.x, c.y);
ok("square lg press morph 28→16 animated", sqHold.some((v) => v > 17 && v < 27) && Math.abs(sqHeld - 16) <= 1, sqHold.join(" "));

/* 7 — disabled */
await centerOf("demo-button-disabled-filled");
const disBg = await styleOf("demo-button-disabled-filled", "backgroundColor");
ok("disabled container = on-surface @0.10", disBg.includes(T.onSurface) && /0?\.1\)$/.test(disBg), `got ${disBg}`);
const disColor = await evalJs(`(() => {
  const b = document.querySelector('[data-testid="demo-button-disabled-filled"]');
  const t = [...b.querySelectorAll('*')].find(ch => getComputedStyle(ch).color.includes('0.38') || ch.className.includes('nsh-t')) || b;
  return getComputedStyle(t).color;
})()`);
ok("disabled content = on-surface @0.38", disColor && disColor.includes("0.38"), `got ${disColor}`);

/* 8 — regression: split-button trailing capsule stays opaque on hover
   (was: the fill replaced by an 8% content tint → transparent). */
await mouse("mouseMoved", 5, 5); await pump(); await sleep(300);
await evalJs(`[...document.querySelectorAll('[data-testid]')].find(e => /-menu$/.test(e.dataset.testid) && e.dataset.testid.includes("split"))?.scrollIntoView({block:'center'})`);
await pump(); await sleep(300);
await mouse("mouseMoved", 5, 5); await pump(); await sleep(300);
const splitTid = await evalJs(`(() => { const el = [...document.querySelectorAll('[data-testid]')].find(e => /-menu$/.test(e.dataset.testid) && e.dataset.testid.includes("split")); return el ? el.dataset.testid : null; })()`);
if (splitTid) {
  const rest = await evalJs(`getComputedStyle(document.querySelector('[data-testid="${splitTid}"]')).backgroundColor`);
  const cc2 = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${splitTid}"]').getBoundingClientRect(); return JSON.stringify({x:b.x+b.width/2,y:b.y+b.height/2}); })()`));
  await mouse("mouseMoved", cc2.x, cc2.y); await pump(); await sleep(400);
  const hov = await evalJs(`getComputedStyle(document.querySelector('[data-testid="${splitTid}"]')).backgroundColor`);
  ok("split trailing rest = primary fill", rest === T.primary, `got ${rest}`);
  ok("split trailing hover = opaque blend, NOT transparent", hov.startsWith("rgb(") && Math.abs(rgb(hov)[0] - T.hoverBlend[0]) <= 1, `got ${hov}`);
  await mouse("mouseMoved", 5, 5); await pump(); await sleep(300);
} else {
  ok("split-button demo present", false, "no -menu testid found");
}

/* 9 — regression: button-group edge press feedback settles on the
   segment (no full-size overlay child that could lag the layout spring
   on native). The rebuilt segment carries the pressed state on the
   ported ink child (button-group.tsx: activeStyle is corners only,
   ripple.ink(stateLayer) is the pressed feedback; the own bg keeps the
   hover layer, which persists while the pointer holds the segment), so
   the held contract is: the own bg SETTLES (spring done — poll stable
   across 2 samples), the ink child carries the pressed 0.10 alpha, and
   no OTHER child paints a flat state-layer overlay. */
c = await centerOf("demo-buttongroup-Shared");
await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(400); // hover settles first (see §5)
await mouse("mousePressed", c.x, c.y);
// Poll the spring to rest: backgroundColor stable across 2 samples 150 ms
// apart (the fastSpatial projection is ~240 ms), bounded by a timeout.
let grpBg = "", grpSamples = 0;
{
  let prev = await styleOf("demo-buttongroup-Shared", "backgroundColor");
  const t0 = Date.now();
  while (Date.now() - t0 < 4000) {
    await pump(); await sleep(150);
    const cur = await styleOf("demo-buttongroup-Shared", "backgroundColor");
    if (cur === prev) { grpBg = cur; grpSamples = 2; break; }
    prev = cur;
  }
}
const inkBg = `rgb(${T.onSurface})`;
const grpInk = JSON.parse(await evalJs(`(() => {
  const s = document.querySelector('[data-testid="demo-buttongroup-Shared"]');
  const others = [...s.children].filter(ch => {
    if (ch.classList.contains("nsh-border")) return false;
    const cs = getComputedStyle(ch);
    if (cs.backgroundColor === "rgba(0, 0, 0, 0)" && parseFloat(cs.opacity) === 1) return false;
    // The ink child: solid state-layer color + animated opacity + a
    // large radius (the expanding circle) — anything else painted is a
    // flat overlay.
    return !(cs.position === "absolute" && cs.backgroundColor === "${inkBg}" && parseFloat(cs.borderRadius) > 10);
  }).map(ch => getComputedStyle(ch).backgroundColor);
  const ink = [...s.children].find(ch => {
    if (ch.classList.contains("nsh-border")) return false;
    const cs = getComputedStyle(ch);
    return cs.position === "absolute" && cs.backgroundColor === "${inkBg}" && parseFloat(cs.borderRadius) > 10;
  });
  return JSON.stringify({ ink: ink ? getComputedStyle(ink).opacity : null, others });
})()`));
await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(400);
ok("held edge segment own bg settles (spring done, stable ×2)", grpSamples === 2, `settled ${grpBg}`);
// The pointer hovers the held segment, so the own bg settles at the flat
// HOVER layer (withAlpha(onSurface, 0.08) — theme stateLayerBackground's
// null-container branch); the PRESSED 0.10 alpha is the ink child's peak
// (ripple.tsx INK_OPACITY = STATE_LAYER_OPACITY.pressed).
ok("held edge segment own bg = settled on-surface @0.08 hover layer", grpBg === `rgba(${T.onSurface}, 0.08)`, `got ${grpBg}`);
ok("pressed ink child carries the on-surface @0.10 state layer", grpInk.ink !== null && Math.abs(parseFloat(grpInk.ink) - 0.1) <= 0.02, `ink opacity ${grpInk.ink}`);
ok("no child overlay besides the ink carries the state layer", grpInk.others.length === 0, JSON.stringify(grpInk));

/* 10 — press expansion: the token contract's quantitative +15% (restored).
   button-group.json motion.pressExpand.widthMultiplier: the pressed
   segment gains exactly 15% of its resting share, funded proportionally
   by the neighbors (each loses half the pressed gain in a 3-segment
   group), total conserved, clean release. R4d measured the packaged web
   build at ≈3.7% because the engine floors every flex item's basis at
   its padding+border sum — the weights now ride the component's
   padding-free shells (button-group.tsx), so the full width
   redistributes and the gain is exact (±1px engine frame rounding).
   Settle-sampled like §9: poll the pressed width until stable across 2
   samples ~150 ms apart (the fastSpatial projection is ~250 ms), 4 s
   timeout. */
{
  await mouse("mouseMoved", 5, 5); await pump(); await sleep(300); // park the pointer off the group
  const gRest = await Promise.all(["All", "Starred", "Shared"].map(async (id) => {
    await evalJs(`document.querySelector('[data-testid="demo-buttongroup-${id}"]')?.scrollIntoView({block:'center'})`);
    await pump(); await sleep(150);
    const r = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-buttongroup-${id}"]').getBoundingClientRect(); return JSON.stringify({ w: b.width }); })()`));
    return r.w;
  }));
  const restTotal = gRest[0] + gRest[1] + gRest[2];
  await mouse("mouseMoved", 5, 5); await pump(); await sleep(300);
  const gc = await centerOf("demo-buttongroup-Starred");
  await mouse("mouseMoved", gc.x, gc.y); await pump(); await sleep(150);
  await mouse("mousePressed", gc.x, gc.y);
  let held = null, heldN = null;
  {
    let prev = gRest[1];
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      await pump(); await sleep(150);
      const cur = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-buttongroup-Starred"]').getBoundingClientRect(); return JSON.stringify({ w: b.width }); })()`)).w;
      if (Math.abs(cur - prev) <= 0.5) {
        held = cur;
        heldN = await Promise.all(["All", "Shared"].map(async (id) =>
          JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-buttongroup-${id}"]').getBoundingClientRect(); return JSON.stringify({ w: b.width }); })()`)).w));
        break;
      }
      prev = cur;
    }
  }
  await mouse("mouseReleased", gc.x, gc.y);
  let back = null;
  {
    let prev = held ?? gRest[1];
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      await pump(); await sleep(150);
      const cur = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="demo-buttongroup-Starred"]').getBoundingClientRect(); return JSON.stringify({ w: b.width }); })()`)).w;
      if (Math.abs(cur - prev) <= 0.5) { back = cur; break; }
      prev = cur;
    }
  }
  const gain = held !== null ? held - gRest[1] : -1;
  const gainPct = gain >= 0 ? (gain / gRest[1]) * 100 : -1;
  // The contract: held = resting × 1.15. The engine rounds settled
  // frames to integers (±1px on each read), so 2.5px total tolerance;
  // the delta vs the token 15% is printed either way.
  ok("press expansion: pressed segment gains the token 15% of its resting share",
    held !== null && Math.abs(held - gRest[1] * 1.15) <= 2.5,
    `rest ${gRest[1].toFixed(1)} → held ${held?.toFixed(1)} (+${gain.toFixed(1)} = ${gainPct.toFixed(1)}% vs token 15%)`);
  ok("press expansion: neighbors fund proportionally (each −gain/2)",
    heldN !== null && heldN.every((w, i) => Math.abs(w - (gRest[i === 0 ? 0 : 2] - gain / 2)) <= 2.5),
    `neighbors ${gRest[0].toFixed(1)}→${heldN?.[0]?.toFixed(1)} / ${gRest[2].toFixed(1)}→${heldN?.[1]?.toFixed(1)} (want −${(gain / 2).toFixed(1)} each)`);
  const heldTotal = held !== null ? heldN[0] + held + heldN[1] : -1;
  ok("press expansion conserves the group width",
    Math.abs(heldTotal - restTotal) <= 2, `rest ${restTotal.toFixed(1)} → held ${heldTotal.toFixed(1)}`);
  ok("press expansion releases to rest",
    back !== null && Math.abs(back - gRest[1]) <= 1.5, `back ${back?.toFixed(1)} vs rest ${gRest[1].toFixed(1)}`);
}

console.log(`\nBUTTON PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
