/**
 * Actions-family style probe: verifies the REBUILT token-stack Actions
 * components (R1–R3: IconButton, FAB, SegmentedButton, ConnectedButtonGroup,
 * SplitButton, FabMenu — plus FloatingToolbar once the showcase exposes it)
 * on the packaged web build through CDP computed styles + real mouse input —
 * what the headless suite cannot read (the deferred R3c evidence wave).
 *
 * Covered, from live computed styles and DOM geometry:
 *   1. IconButton: per-variant container colors (filled/tonal/outlined/
 *      standard × selected), the outlined border overlay, circle shape,
 *      40dp size, the live toggle flip, disabled containers.
 *      (Canvas icon content colors stay unreadable by computed styles —
 *      recorded boundary; resolver-level only.)
 *   2. FAB: colorway containers (primary/secondary/tertiary/surface),
 *      sizes 40/56/96, extended label, L3 rest shadow, press squash 0.97.
 *   3. SegmentedButton: selected/unselected segment colors, the root
 *      outline border (this set uses `outline`, not outline-variant),
 *      press-to-select flip.
 *   4. ConnectedButtonGroup: the 2dp gap, per-segment rounded rects
 *      (outer full / inner 8 rest / selected facing edge full), press
 *      expansion redistributes to the held segment (token contract 15%;
 *      the packaged web build renders a smaller gain — deviation recorded
 *      at the assert), no group fill.
 *   5. SplitButton: outer pill + inner rest corners (extra-small 4 at
 *      md), the attached menu open → item press → close cycle.
 *   6. FabMenu: closed/open anchor transform colors, item container +
 *      label span colors + title-medium size, the staggered entrances
 *      (item 0 leads item 2), the disabled item's label alpha.
 *   7. FloatingToolbar: container/shape/cross-size (once exposed — the
 *      probe FAILS on absence so the showcase gap cannot hide).
 *
 * Same prerequisites as cdp-smoke.mjs: packaged web build served on :8799,
 * Chrome's CDP on :9222 (never launched by this script). Run after
 * `nsh package App.tsx --target web`. SCHEME=dark runs the same assertions
 * against the dark scheme (theme switching has real visual effect).
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme — AUTHORITATIVE source: /theme.json md-* cssVars
// (rgb() as Chrome reports), the same table src/md3/theme.ts role() resolves
// through. The rows below were re-derived from theme.json after the 0xde-class
// hex-conversion errors (0xde = 222, not 223; #4a4458 = 74,68,88 — not
// 77,67,87; #633b48 = 99,59,72 — not 83,67,87).
const T = SCHEME === "light"
  ? {
      primary: "rgb(103, 80, 164)", primaryContainer: "rgb(234, 221, 255)", // #6750a4 / #eaddff
      onPrimaryContainer: "rgb(33, 0, 93)", secondary: "rgb(98, 91, 113)", // #21005d / #625b71
      secondaryContainer: "rgb(232, 222, 248)", tertiaryContainer: "rgb(255, 216, 228)", // #e8def8 / #ffd8e4
      surfaceContainer: "rgb(243, 237, 247)", surfaceContainerHigh: "rgb(236, 230, 240)", // #f3edf7 / #ece6f0
      outline: "rgb(121, 116, 126)", outlineVariant: "rgb(202, 196, 208)", // #79747e / #cac4d0
      onSurface38: "rgba(29, 27, 32, 0.38)", // on-surface #1d1b20 @ md.sys.state 0.38
    }
  : {
      primary: "rgb(208, 188, 255)", primaryContainer: "rgb(79, 55, 139)", // #d0bcff / #4f378b
      onPrimaryContainer: "rgb(234, 221, 255)", secondary: "rgb(204, 194, 220)", // #eaddff / #ccc2dc
      secondaryContainer: "rgb(74, 68, 88)", tertiaryContainer: "rgb(99, 59, 72)", // #4a4458 / #633b48
      surfaceContainer: "rgb(33, 31, 38)", surfaceContainerHigh: "rgb(43, 41, 48)", // #211f26 / #2b2930
      outline: "rgb(147, 143, 153)", outlineVariant: "rgb(73, 69, 79)", // #938f99 / #49454f
      onSurface38: "rgba(230, 224, 233, 0.38)", // on-surface #e6e0e9 @ 0.38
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
const exists = (tid) => evalJs(`!!document.querySelector('[data-testid="${tid}"]')`);
async function centerOf(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(300);
  return JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`));
}
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
/** Move the pointer to a neutral viewport corner (nothing interactive
 *  there) so no target sits under a hover state. */
const park = async () => { await mouse("mouseMoved", 4, 4); await pump(); };
/** Rest-state read: scroll the target into view, then park the pointer
 *  at a neutral corner — scrollIntoView slides elements UNDER the parked
 *  pointer, and the pre-blended HOVER layer would paint (the R4 evidence:
 *  rgb(216,206,232) = exactly blend(#e8def8, #1d192b, 0.08)). Wait for
 *  the state-layer transition to settle (value stable across 2 samples
 *  ~150 ms apart), then read. */
async function restStyle(tid, prop, timeout = 4000) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  await pump(); await sleep(200);
  await park();
  let prev = await styleOf(tid, prop);
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    await pump(); await sleep(150);
    const cur = await styleOf(tid, prop);
    if (cur === prev) return cur;
    prev = cur;
  }
  return prev;
}
async function pressCenter(tid) {
  const c = await centerOf(tid);
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
}

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
await send("Page.navigate", { url: process.env.APP_URL ?? "http://127.0.0.1:8799/" });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);

// open the buttons page
await pressCenter("category-buttons");
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Icon buttons"))`, 12000);

/* 1 — IconButton containers & geometry */
{
  const cases = [
    ["demo-iconbutton-standard", "transparent", "standard unselected container"],
    ["demo-iconbutton-filled", T.surfaceContainer, "filled unselected container"],
    ["demo-iconbutton-filled-selected", T.primary, "filled SELECTED container"],
    ["demo-iconbutton-tonal", T.secondaryContainer, "tonal unselected container"],
    ["demo-iconbutton-tonal-selected", T.secondary, "tonal SELECTED container"],
    ["demo-iconbutton-outlined", "transparent", "outlined unselected container"],
  ];
  for (const [tid, want, name] of cases) {
    const bg = await restStyle(tid, "backgroundColor");
    const good = want === "transparent" ? bg === "rgba(0, 0, 0, 0)" : bg === want;
    ok(`iconbutton ${name}`, good, `${tid} got ${bg} want ${want}`);
  }
  const r = await rectOf("demo-iconbutton-filled");
  ok("iconbutton 40×40", Math.abs(r.w - 40) <= 1 && Math.abs(r.h - 40) <= 1, `${r.w}×${r.h}`);
  const radius = px(await styleOf("demo-iconbutton-filled", "borderRadius"));
  ok("iconbutton circle (r=20)", Math.abs(radius - 20) <= 1, `got ${radius}`);
  // outlined border overlay (web renderer draws borders on .nsh-border child)
  await centerOf("demo-iconbutton-outlined");
  const border = JSON.parse(await evalJs(`(() => {
    const b = document.querySelector('[data-testid="demo-iconbutton-outlined"]');
    const o = [...b.children].find(ch => ch.classList.contains("nsh-border"));
    if (!o) return JSON.stringify(null);
    const cs = getComputedStyle(o);
    return JSON.stringify({ w: cs.borderTopWidth, c: cs.borderTopColor });
  })()`));
  ok("outlined has a border overlay", border !== null);
  ok(`outlined border 1px ${SCHEME} outline-variant`,
    border && Math.abs(parseFloat(border.w) - 1) <= 0.01 && border.c === T.outlineVariant,
    `got ${border?.w} ${border?.c}`);
  // live toggle: press flips the shared state → the pressed button's container.
  // The FLIP target is the tonal toggle (toggle-3): per icon-button.json only
  // filled/tonal/outlined change their CONTAINER on select (standard's selected
  // container row is null — its feedback is the icon recolor, invisible to
  // backgroundColor). tonal: unselected secondaryContainer → selected secondary.
  const before = await restStyle("demo-iconbutton-toggle-3", "backgroundColor");
  await pressCenter("demo-iconbutton-toggle-3");
  const after = await restStyle("demo-iconbutton-toggle-3", "backgroundColor");
  ok("iconbutton toggle press flips the container (tonal rows)",
    before === T.secondaryContainer && after === T.secondary,
    `${before} → ${after} (want ${T.secondaryContainer} → ${T.secondary})`);
}

/* 2 — FAB colorways, sizes, elevation, press squash */
{
  const fabs = [
    ["demo-fab-medium", T.primaryContainer, "primary"],
    ["demo-fab-secondary", T.secondaryContainer, "secondary"],
    ["demo-fab-tertiary", T.tertiaryContainer, "tertiary"],
    ["demo-fab-surface", T.surfaceContainerHigh, "surface"],
  ];
  for (const [tid, want, name] of fabs) {
    const bg = await restStyle(tid, "backgroundColor");
    ok(`fab ${name} colorway container`, bg === want, `got ${bg} want ${want}`);
  }
  let r = await rectOf("demo-fab-medium");
  ok("fab medium 56×56", Math.abs(r.w - 56) <= 1 && Math.abs(r.h - 56) <= 1, `${r.w}×${r.h}`);
  const mr = px(await styleOf("demo-fab-medium", "borderRadius"));
  ok("fab medium corner large 16", Math.abs(mr - 16) <= 1, `got ${mr}`);
  r = await rectOf("demo-fab-small");
  ok("fab small 40×40", Math.abs(r.w - 40) <= 1 && Math.abs(r.h - 40) <= 1, `${r.w}×${r.h}`);
  r = await rectOf("demo-fab-large");
  ok("fab large 96×96", Math.abs(r.w - 96) <= 1 && Math.abs(r.h - 96) <= 1, `${r.w}×${r.h}`);
  r = await rectOf("demo-fab-extended");
  ok("fab extended 56 high + wider than 56", Math.abs(r.h - 56) <= 1 && r.w > 56, `${r.w}×${r.h}`);
  await centerOf("demo-fab-medium");
  await park(); await pump(); await sleep(300); // hover lifts the FAB to L4 — read the rest shadow un-hovered
  const shadow = await styleOf("demo-fab-medium", "boxShadow");
  ok("fab rests at L3 (real shadow)", shadow !== "none" && shadow.includes(")"), shadow.slice(0, 50));
  // press squash: hold → scale 0.97 (transform scaleX)
  const c = await centerOf("demo-fab-medium");
  await mouse("mousePressed", c.x, c.y);
  let heldScale = 1;
  for (let i = 0; i < 12; i++) {
    await pump(); await sleep(15);
    const tr = await styleOf("demo-fab-medium", "transform");
    const m = tr.match(/matrix\(([\d.]+)/);
    if (m) heldScale = Math.min(heldScale, parseFloat(m[1]));
  }
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(300);
  ok("fab press squash ≈0.97", Math.abs(heldScale - 0.97) <= 0.03, `min scaleX ${heldScale}`);
}

/* 3 — SegmentedButton colors + border + press-to-select */
{
  await centerOf("demo-segmented-single");
  const monBg = await restStyle("demo-segmented-single-Mon", "backgroundColor");
  const tueBg = await restStyle("demo-segmented-single-Tue", "backgroundColor");
  ok("segmented selected = secondary-container", monBg === T.secondaryContainer, `got ${monBg}`);
  ok("segmented unselected = transparent", tueBg === "rgba(0, 0, 0, 0)", `got ${tueBg}`);
  const rootBorder = JSON.parse(await evalJs(`(() => {
    const b = document.querySelector('[data-testid="demo-segmented-single"]');
    const o = [...b.children].find(ch => ch.classList.contains("nsh-border"));
    if (!o) return JSON.stringify(null);
    const cs = getComputedStyle(o);
    return JSON.stringify({ w: cs.borderTopWidth, c: cs.borderTopColor });
  })()`));
  ok("segmented root outline border (1px `outline`)", rootBorder && Math.abs(parseFloat(rootBorder.w) - 1) <= 0.01 && rootBorder.c === T.outline, `got ${JSON.stringify(rootBorder)}`);
  await pressCenter("demo-segmented-single-Tue");
  await park(); await pump(); await sleep(300); // release leaves the pointer on Tue — its hover layer would contaminate
  const tueAfter = await restStyle("demo-segmented-single-Tue", "backgroundColor");
  const monAfter = await restStyle("demo-segmented-single-Mon", "backgroundColor");
  ok("segmented press selects (Tue fills, Mon clears)",
    tueAfter === T.secondaryContainer && monAfter === "rgba(0, 0, 0, 0)",
    `Tue ${tueAfter} Mon ${monAfter}`);
}

/* 4 — ConnectedButtonGroup geometry: 2dp gap, per-segment corners,
       press expansion, no group fill */
{
  await centerOf("demo-buttongroup");
  const groupBg = await restStyle("demo-buttongroup", "backgroundColor");
  ok("group container has NO fill", groupBg === "rgba(0, 0, 0, 0)", `got ${groupBg}`);
  // Geometry per button-group.json size.md: betweenSpace 2, shape full
  // (h/2 = 28), innerCorner small (8), selectedInnerCorner full (the hub's
  // "50 percent" row — a SELECTED segment's facing edge takes the outer
  // radius). The showcase's initial state has "All" selected, so the first
  // segment reads full/full; the unselected MIDDLE segment carries the
  // inner rest corners (8/8).
  const a = await rectOf("demo-buttongroup-All");
  const b = await rectOf("demo-buttongroup-Starred");
  const m = await rectOf("demo-buttongroup-Shared");
  ok("group gap = 2dp", Math.abs((b.x - (a.x + a.w)) - 2) <= 0.75, `gap ${b.x - (a.x + a.w)}`);
  const radAll = JSON.parse(await evalJs(`(() => {
    const cs = getComputedStyle(document.querySelector('[data-testid="demo-buttongroup-All"]'));
    return JSON.stringify({ tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius });
  })()`));
  ok("first segment outer corner full (h/2)", Math.abs(px(radAll.tl) - a.h / 2) <= 1, `tl ${radAll.tl} vs h/2 ${a.h / 2}`);
  ok("first segment SELECTED facing corner full (the 50-percent row)", Math.abs(px(radAll.tr) - a.h / 2) <= 1, `tr ${radAll.tr} vs h/2 ${a.h / 2}`);
  const radMid = JSON.parse(await evalJs(`(() => {
    const cs = getComputedStyle(document.querySelector('[data-testid="demo-buttongroup-Starred"]'));
    return JSON.stringify({ tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius });
  })()`));
  ok("unselected inner corners small 8 both facing edges", Math.abs(px(radMid.tl) - 8) <= 1 && Math.abs(px(radMid.tr) - 8) <= 1, `tl ${radMid.tl} tr ${radMid.tr}`);
  const radEnd = JSON.parse(await evalJs(`(() => {
    const cs = getComputedStyle(document.querySelector('[data-testid="demo-buttongroup-Shared"]'));
    return JSON.stringify({ tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius });
  })()`));
  ok("last segment inner 8 + outer corner full (h/2)", Math.abs(px(radEnd.tl) - 8) <= 1 && Math.abs(px(radEnd.tr) - m.h / 2) <= 1, `tl ${radEnd.tl} tr ${radEnd.tr} vs h/2 ${m.h / 2}`);
  // press expansion: hold the MIDDLE segment → the width redistributes to
  // it (button-group.json motion.pressExpand, weighted-share model) and
  // settles with the ONE LayoutAnimation spring (250 ms), so poll to the
  // settled value (stable ×2) instead of sampling mid-spring.
  // MECHANISM NOTE (R4d root cause, fixed component-side 2026-10-28): the
  // layout engine (taffy, all targets) floors every flex item's basis at
  // its padding+border sum, so the component's old flexBasis-0 weights on
  // the padded segments redistributed only the leftover pool (measured
  // +4 of 108 ≈ 3.7% on the R4d build). The weights now ride padding-free
  // shells (button-group.tsx), so the full width redistributes and the
  // gain is the contracted 15% — probe-button-style.mjs §10 asserts that
  // quantitatively; this section keeps the structural checks (pressed
  // wider + both neighbors narrower + total conserved + release) and
  // prints the measured percentage.
  const rest = await rectOf("demo-buttongroup-Starred");
  const restL = await rectOf("demo-buttongroup-All");
  const restR = await rectOf("demo-buttongroup-Shared");
  const restTotal = restL.w + rest.w + restR.w;
  const c = await centerOf("demo-buttongroup-Starred");
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y);
  let held = null, heldL = null, heldR = null;
  {
    let prev = await rectOf("demo-buttongroup-Starred");
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      await pump(); await sleep(120);
      const cur = await rectOf("demo-buttongroup-Starred");
      if (Math.abs(cur.w - prev.w) <= 0.5) {
        held = cur; heldL = await rectOf("demo-buttongroup-All"); heldR = await rectOf("demo-buttongroup-Shared");
        break;
      }
      prev = cur;
    }
  }
  await mouse("mouseReleased", c.x, c.y);
  let back = null;
  {
    let prev = await rectOf("demo-buttongroup-Starred");
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      await pump(); await sleep(120);
      const cur = await rectOf("demo-buttongroup-Starred");
      if (Math.abs(cur.w - prev.w) <= 0.5) { back = cur; break; }
      prev = cur;
    }
  }
  const grew = held ? held.w - rest.w : -1;
  const heldTotal = held ? heldL.w + held.w + heldR.w : -1;
  ok("press expansion redistributes to the held segment (neighbors narrow)",
    held !== null && grew > 2 && heldL.w < restL.w - 0.5 && heldR.w < restR.w - 0.5,
    `pressed +${grew.toFixed(1)} (rest ${rest.w} → held ${held?.w}), neighbors ${restL.w}→${heldL?.w} / ${restR.w}→${heldR?.w}; web gain ≈${((grew / rest.w) * 100).toFixed(1)}% vs token 15% (routed deviation)`);
  ok("expansion conserves the group width", Math.abs(heldTotal - restTotal) <= 1.5, `rest ${restTotal} → held ${heldTotal}`);
  ok("expansion releases", back !== null && Math.abs(back.w - rest.w) <= 1.5, `back ${back?.w} vs rest ${rest.w}`);
}

/* 5 — SplitButton: pill + inner corners + menu cycle. The showcase
   contract (split-button.tsx) maps testID to -action/-menu/-panel/-item-<id>
   — there is no root element, so scroll via -action. Rest inner corners
   per split-button.json size.md: innerCornerRest extra-small (4; the hub
   Measurements note: XS/S/M 4dp at rest), outerCorner full (h/2 = 28). */
{
  await centerOf("demo-splitbutton-action");
  await park(); await pump(); await sleep(300); // hovered inner corners morph to medium 12 — read the REST corners un-hovered
  const act = await rectOf("demo-splitbutton-action");
  const actRad = JSON.parse(await evalJs(`(() => {
    const cs = getComputedStyle(document.querySelector('[data-testid="demo-splitbutton-action"]'));
    return JSON.stringify({ tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius });
  })()`));
  ok("split leading outer corner full", Math.abs(px(actRad.tl) - act.h / 2) <= 1, `tl ${actRad.tl} vs ${act.h / 2}`);
  ok("split leading inner corner 4 (md rest = extra-small)", Math.abs(px(actRad.tr) - 4) <= 1.5, `tr ${actRad.tr}`);
  const trRad = JSON.parse(await evalJs(`(() => {
    const cs = getComputedStyle(document.querySelector('[data-testid="demo-splitbutton-menu"]'));
    return JSON.stringify({ tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius });
  })()`));
  const tr = await rectOf("demo-splitbutton-menu");
  ok("split trailing inner corner 4 (md rest = extra-small)", Math.abs(px(trRad.tl) - 4) <= 1.5, `tl ${trRad.tl}`);
  ok("split trailing outer corner full", Math.abs(px(trRad.tr) - tr.h / 2) <= 1, `tr ${trRad.tr} vs ${tr.h / 2}`);
  // menu cycle
  ok("split menu panel closed", !(await exists("demo-splitbutton-item-draft")));
  await pressCenter("demo-splitbutton-menu");
  await waitFor(`!!document.querySelector('[data-testid="demo-splitbutton-item-draft"]')`, 8000);
  ok("split menu panel opens", await exists("demo-splitbutton-item-draft"));
  await pressCenter("demo-splitbutton-item-draft");
  await waitFor(`!document.querySelector('[data-testid="demo-splitbutton-item-draft"]')`, 8000);
  ok("split menu closes after item press", !(await exists("demo-splitbutton-item-draft")));
}

/* 6 — FabMenu: transform, item colors, stagger, disabled label */
{
  await centerOf("demo-fabmenu-toggle");
  const closedBg = await restStyle("demo-fabmenu-fab", "backgroundColor");
  ok("fabmenu closed anchor = FAB colorway container", closedBg === T.primaryContainer, `got ${closedBg}`);
  const t = await centerOf("demo-fabmenu-toggle");
  await mouse("mouseMoved", t.x, t.y); await pump(); await sleep(150);
  await mouse("mousePressed", t.x, t.y); await pump(); await sleep(120);
  await mouse("mouseReleased", t.x, t.y); await pump();
  // sample the stagger: item-post (delay 0) should lead item-live (delay 80ms)
  let postLead = false, sawBoth = false;
  const opOf = (tid) => evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? getComputedStyle(el).opacity : null; })()`);
  for (let i = 0; i < 40; i++) {
    await pump(); await sleep(20);
    const p = await opOf("demo-fabmenu-item-post");
    const l = await opOf("demo-fabmenu-item-live");
    if (p !== null && l !== null) {
      sawBoth = true;
      const pv = parseFloat(p), lv = parseFloat(l);
      if (pv > lv + 0.08) postLead = true;
      if (pv >= 0.98 && lv >= 0.98) break;
    }
  }
  ok("fabmenu items mount", sawBoth);
  ok("fabmenu stagger: item-post's alpha leads item-live's", postLead);
  // anchor transform: open = the close-button set (PLAIN primary,
  // fab-menu.json closeButtonColor.primary.container)
  await park(); await pump(); await sleep(600);
  const openBg = await restStyle("demo-fabmenu-fab", "backgroundColor");
  ok("fabmenu open anchor = plain primary", openBg === T.primary, `got ${openBg} want ${T.primary}`);
  // item container + label span colors + typescale (title-medium 16)
  const itemBg = await restStyle("demo-fabmenu-item-post", "backgroundColor");
  ok("fabmenu item container = primary-container set", itemBg === T.primaryContainer, `got ${itemBg}`);
  const label = JSON.parse(await evalJs(`(() => {
    // The styled node is the LEAF text span (nsh wraps it in plain divs
    // whose computed color is the engine default, not the token) — match
    // leaves only.
    const el = [...document.querySelectorAll('[data-testid="demo-fabmenu-item-post"] *, [data-testid="demo-fabmenu-item-post"]')].find(e => e.textContent.trim() === "New post" && e.children.length === 0);
    if (!el) return JSON.stringify(null);
    const cs = getComputedStyle(el);
    return JSON.stringify({ c: cs.color, fs: cs.fontSize, fw: cs.fontWeight });
  })()`));
  ok("fabmenu label = on-primary-container", label && label.c === T.onPrimaryContainer, `got ${label?.c}`);
  ok("fabmenu label title-medium 16/500", label && Math.abs(parseFloat(label.fs) - 16) <= 0.5 && parseInt(label.fw) === 500, `got ${label?.fs}/${label?.fw}`);
  const disLabel = JSON.parse(await evalJs(`(() => {
    const el = [...document.querySelectorAll('[data-testid="demo-fabmenu-item-live"] *, [data-testid="demo-fabmenu-item-live"]')].find(e => e.textContent.trim() === "Go live" && e.children.length === 0);
    return el ? JSON.stringify({ c: getComputedStyle(el).color }) : JSON.stringify(null);
  })()`));
  ok("fabmenu disabled label = on-surface @0.38", disLabel && disLabel.c === T.onSurface38, `got ${disLabel?.c}`);
  // close via item press
  await pressCenter("demo-fabmenu-item-story");
  await waitFor(`!document.querySelector('[data-testid="demo-fabmenu-item-story"]')`, 8000);
  ok("fabmenu closes after item press", !(await exists("demo-fabmenu-item-story")));
}

/* 7 — FloatingToolbar (showcase-dependent; FAILS while unexposed so the
       gap stays visible until the showcase wave adds it) */
{
  const present = await exists("demo-floatingtoolbar");
  if (present) {
    await centerOf("demo-floatingtoolbar");
    const bg = await restStyle("demo-floatingtoolbar", "backgroundColor");
    ok("toolbar container = surface-container", bg === T.surfaceContainer, `got ${bg}`);
    const r = await rectOf("demo-floatingtoolbar");
    const cross = Math.min(r.w, r.h);
    ok("toolbar 64dp cross-size", Math.abs(cross - 64) <= 1.5, `cross ${cross} (${r.w}×${r.h})`);
    const radius = px(await styleOf("demo-floatingtoolbar", "borderRadius"));
    ok("toolbar corner full (32)", Math.abs(radius - cross / 2) <= 1, `got ${radius}`);
    const shadow = await styleOf("demo-floatingtoolbar", "boxShadow");
    ok("toolbar rests at L3", shadow !== "none", shadow.slice(0, 40));
  } else {
    ok("floating-toolbar exposed in showcase (R4d)", false, "no demo-floatingtoolbar testID on the buttons page");
  }
}

console.log(`\nACTIONS PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
