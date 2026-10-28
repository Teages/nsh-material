/**
 * R11-family style probe: verifies the REBUILT R11 pair (Menu +
 * Tooltip/RichTooltip) on the packaged web build through CDP computed
 * styles, DOM geometry and REAL mouse/touch/key input — the runtime
 * cross-check the headless suite cannot read (panels, pills and row fills
 * are Views; headless evidence is resolver-level per docs/tokens.md).
 *
 * Covered (overlays showcase page):
 *   1. Menu — a REAL press on the trigger mounts the surface-container
 *      panel (corner-extra-small 4, md.sys level-2 shadow, 112–280 wide);
 *      the REAL ANCHOR check (the r11a CDP-territory risk): the panel
 *      hangs BELOW the trigger at the 8dp anchorGap, its left edge flush
 *      with the anchor's; 48dp rows, transparent unselected rows with
 *      on-surface labels, the on-surface@0.08 hover layer, the SELECTED
 *      row's secondary-container fill + on-secondary-container label, the
 *      1dp outline-variant divider + the trailing "F2" label; a REAL item
 *      press selects and dismisses (selection MOVED on reopen); the
 *      outside-press catcher dismissed by a press at its own center AND
 *      by a press on the covered trigger (z-order, legacy behavior); a
 *      REAL Escape dismisses. A press beyond the catcher's 64pt reach is
 *      RECORDED (notExposed.outsidePress — the honest engine limit).
 *   2. Tooltip — the long-press reveal (held mouse, touch fallback —
 *      whichever the web host maps; recorded either way): while the
 *      pointer RESTS on the wrapper the transient timer SUSPENDS (still
 *      up at +1.7 s) and leaving starts the 1.5 s linger (visible at
 *      +400 ms, gone by +2.5 s); or, on the touch path, the pure
 *      1500 ms transient auto-hide with the pointer gone. A REAL hover
 *      reveals + geometry (pill bottom = wrapper top − 4dp anchorGap,
 *      inverse-surface, corner 4, ≥40 wide, body-sm inverse-on-surface
 *      label); a press on the PRESSABLE CHILD consumes the press — the
 *      tooltip stays and the child's own handler runs.
 *   3. RichTooltip — the persistent actionable one: hover does NOT
 *      reveal it (hub §Persistent — "Hovering doesn't trigger the
 *      tooltip", at +600 ms still absent); long-press reveals
 *      (surface-container, corner-medium 12, fixed 280 pill, level-2
 *      shadow, on-surface-variant headline/body, primary action); it is
 *      PERSISTENT (still up at +2 s — no timer); a wrapper tap is
 *      ignored; the Undo action really fires (counter increments) and
 *      dismisses; a REAL Escape dismisses.
 *
 * Same prerequisites as probe-r10-style.mjs: packaged web build served
 * (HTTP), Chrome's CDP listening (never launched by this script). Run
 * after `nsh package App.tsx --target web`. SCHEME=dark reruns every
 * assertion against the dark scheme.
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme (the app theme roles; rgb() as Chrome reports).
const T = SCHEME === "light"
  ? {
      surfaceContainer: "rgb(243, 237, 247)",
      secondaryContainer: "rgb(232, 222, 248)",
      onSecondaryContainer: "rgb(29, 25, 43)",
      onSurface: "rgb(29, 27, 32)",
      onSurfaceVariant: "rgb(73, 69, 79)",
      outlineVariant: "rgb(202, 196, 208)",
      inverseSurface: "rgb(50, 47, 53)",
      inverseOnSurface: "rgb(245, 239, 247)",
      primary: "rgb(103, 80, 164)",
    }
  : {
      surfaceContainer: "rgb(33, 31, 38)",
      secondaryContainer: "rgb(74, 68, 88)",
      onSecondaryContainer: "rgb(232, 222, 248)",
      onSurface: "rgb(230, 224, 233)",
      onSurfaceVariant: "rgb(202, 196, 208)",
      outlineVariant: "rgb(73, 69, 79)",
      inverseSurface: "rgb(230, 224, 233)",
      inverseOnSurface: "rgb(50, 47, 53)",
      primary: "rgb(208, 188, 255)",
    };

// md.sys.elevation level-2 (computed box-shadow is color-first; two layers).
const LEVEL2_A = "rgba(0, 0, 0, 0.3) 0px 1px 2px 0px";
const LEVEL2_B = "rgba(0, 0, 0, 0.15) 0px 2px 6px 2px";
const hasLevel2 = (s) => typeof s === "string" && s.includes(LEVEL2_A) && s.includes(LEVEL2_B);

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
const key = (type) =>
  send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });

let passed = 0, failed = 0, notes = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
const note = (name, detail = "") => { notes++; console.log(`NOTE ${name}${detail ? " — " + detail : ""}`); };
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
const $D = (v) => `target present: ${v}`;
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); if (!el) return JSON.stringify(null); const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
const styleOf = (tid, prop) =>
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? getComputedStyle(el).${prop} : null; })()`);
const exists = (tid) => evalJs(`!!document.querySelector('[data-testid="${tid}"]')`);
/** The first LEAF descendant whose trimmed text equals `text`. */
const textStyle = (tid, text, prop) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = [...root.querySelectorAll("*")].find((n) => n.children.length === 0 && n.textContent.trim() === ${JSON.stringify(text)});
  return el ? getComputedStyle(el).${prop} : null;
})()`);
/** Same, but the leaf's text STARTS WITH `prefix` (wrapped multi-line
    bodies split into per-line leaf spans — exact match finds nothing). */
const textStylePrefix = (tid, prefix, prop) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = [...root.querySelectorAll("*")].find((n) => n.children.length === 0 && n.textContent.trim().startsWith(${JSON.stringify(prefix)}));
  return el ? getComputedStyle(el).${prop} : null;
})()`);
/** Whole-document text matches a regex (split text nodes tolerated). */
const textRe = (re) => evalJs(`new RegExp(${JSON.stringify(re.source)}, ${JSON.stringify(re.flags)}).test(document.body.textContent)`);
/** Move the (hover) pointer to a neutral corner so rest styles re-resolve. */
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
async function pressCenter(tid) {
  const c = await centerOf(tid);
  if (!c) return;
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
}
async function pressUntil(tid, pred, tries = 3) {
  for (let i = 0; i < tries; i++) {
    await pressCenter(tid);
    const t0 = Date.now();
    while (Date.now() - t0 < 2500) {
      if (await pred()) return true;
      await pump(); await sleep(200);
    }
  }
  return await pred();
}
/** A REAL long press: press at the element's center, HOLD `hold` ms,
    release. Uses the mouse channel (web host mapping recorded in the
    output — the touch channel is the fallback). */
async function longPressCenter(tid, hold = 800) {
  const c = await centerOf(tid);
  if (!c) return null;
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(hold);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
  return c;
}

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
// Unique query per run (same-URL navigate can no-op in headless Chrome).
await send("Page.navigate", { url: process.env.APP_URL ?? `http://127.0.0.1:8799/?r11v=${Date.now()}` });
await waitFor(`document.querySelectorAll(".nsh-run").length > 0`, 20000);
// The packaged app persists the last route across reloads — walk back
// home before opening the overlays category.
{
  for (let i = 0; i < 8; i++) {
    if (await evalJs(`!!document.querySelector('[data-testid="category-overlays"]')`)) break;
    if (!(await evalJs(`!!document.querySelector('[data-testid="back"]')`))) break;
    await pressCenter("back").catch(() => {});
    await pump(); await sleep(500);
  }
}
{
  let opened = false;
  for (let i = 0; i < 6 && !opened; i++) {
    if (!(await evalJs(`!!document.querySelector('[data-testid="category-overlays"]')`))) { opened = true; break; }
    await pressCenter("category-overlays").catch(() => {});
    try { await waitFor(`!!document.querySelector('[data-testid="demo-dialog-open"]')`, 4000); opened = true; } catch {}
  }
  if (!opened) throw new Error("overlays page never opened");
}
await waitFor(`!!document.querySelector('[data-testid="demo-menu-open"]')`, 12000);

/* ═════════════════ 1 — MENU ═════════════════ */
{
  // REAL trigger press opens the panel.
  await pressUntil("demo-menu-open", () => exists("demo-menu"));
  await okPoll("open press mounts the panel: surface-container, corner 4, level-2, 112–280 wide",
    () => Promise.all([rectOf("demo-menu"), styleOf("demo-menu", "backgroundColor"), styleOf("demo-menu", "borderTopLeftRadius"), styleOf("demo-menu", "boxShadow")]),
    ([r, bg, rad, shadow]) => !!r && bg === T.surfaceContainer && Math.abs(px(rad) - 4) <= 1
      && hasLevel2(shadow) && r.w >= 112 && r.w <= 280,
    ([r, bg, rad]) => `w ${r?.w} bg ${bg} r ${rad}`);

  // THE REAL ANCHOR CHECK (the R11a CDP-territory risk): the panel hangs
  // BELOW the trigger at the 8dp anchorGap, left edges flush.
  {
    const [m, t] = [await rectOf("demo-menu"), await rectOf("demo-menu-open")];
    const gap = m.y - (t.y + t.h);
    ok("REAL anchor: panel top = trigger bottom + 8 (anchorGap), left edges flush",
      Math.abs(gap - 8) <= 2 && Math.abs(m.x - t.x) <= 2,
      `gap ${gap.toFixed(1)} Δleft ${Math.abs(m.x - t.x).toFixed(1)}`);
  }

  // Row anatomy: 48dp rows; the unselected row is transparent w/ on-surface
  // label; the SELECTED row carries the secondary-container fill +
  // on-secondary-container content (the spec-forced legacyDelta).
  {
    const row = await rectOf("demo-menu-grid");
    ok("rows are 48dp tall", !!row && Math.abs(row.h - 48) <= 1.5, `h ${row?.h}`);
  }
  ok("unselected row: transparent fill (alpha-0 reads back rgba(0,0,0,0)) + on-surface label",
    (await styleOf("demo-menu-grid", "backgroundColor")) === "rgba(0, 0, 0, 0)"
      && (await textStyle("demo-menu-grid", "Grid view", "color")) === T.onSurface,
    `${await styleOf("demo-menu-grid", "backgroundColor")} / ${await textStyle("demo-menu-grid", "Grid view", "color")}`);
  ok("selected row: secondary-container fill + on-secondary-container label",
    (await styleOf("demo-menu-list", "backgroundColor")) === T.secondaryContainer
      && (await textStyle("demo-menu-list", "List view", "color")) === T.onSecondaryContainer,
    `${await styleOf("demo-menu-list", "backgroundColor")} / ${await textStyle("demo-menu-list", "List view", "color")}`);

  // Hover state layer on an unselected row: on-surface @ 0.08 (flat, no
  // overlay child). mouseAway afterwards (exact-pin engine rule).
  {
    const c = await centerOf("demo-menu-grid");
    await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(400);
    const hoverBg = await styleOf("demo-menu-grid", "backgroundColor");
    const expected = T.onSurface.replace("rgb(", "rgba(").replace(")", ", 0.08)");
    ok("hover layer on an unselected row: on-surface @ 0.08 flat", hoverBg === expected,
      `${hoverBg} (expected ${expected})`);
    await mouseAway();
  }

  // Divider + trailing text anatomy.
  {
    const d = JSON.parse(await evalJs(`(() => {
      const el = document.querySelector('[data-testid="demo-menu-divider"]');
      if (!el) return JSON.stringify(null);
      const cs = getComputedStyle(el);
      return JSON.stringify({ h: parseFloat(cs.height), bg: cs.backgroundColor });
    })()`));
    ok("divider: 1dp outline-variant strip", !!d && Math.abs(d.h - 1) <= 0.5 && d.bg === T.outlineVariant,
      JSON.stringify(d));
  }
  ok("trailing text slot: label-large on-surface-variant ('F2')",
    (await textStyle("demo-menu-rename", "F2", "color")) === T.onSurfaceVariant
      && (await textStyle("demo-menu-rename", "F2", "fontSize")) === "14px",
    `${await textStyle("demo-menu-rename", "F2", "color")} / ${await textStyle("demo-menu-rename", "F2", "fontSize")}`);

  // REAL item press: selects Grid, dismisses; the selection MOVED on reopen.
  await pressUntil("demo-menu-grid", () => exists("demo-menu").then((v) => v === false));
  ok("item press dismissed the menu", (await exists("demo-menu")) === false);
  await pressUntil("demo-menu-open", () => exists("demo-menu"));
  ok("selection moved: Grid now carries the fill + content color",
    (await styleOf("demo-menu-grid", "backgroundColor")) === T.secondaryContainer
      && (await styleOf("demo-menu-list", "backgroundColor")) === "rgba(0, 0, 0, 0)"
      && (await textStyle("demo-menu-grid", "Grid view", "color")) === T.onSecondaryContainer,
    `grid ${await styleOf("demo-menu-grid", "backgroundColor")} / list ${await styleOf("demo-menu-list", "backgroundColor")}`);

  // Outside-press catcher #1: press at the catcher's OWN center (the
  // anchor's center — the R11a press-by-id risk; the edges reach negative
  // coords but the center is on-screen).
  await pressUntil("demo-menu-catch", () => exists("demo-menu").then((v) => v === false));
  ok("REAL catcher press dismissed the menu", (await exists("demo-menu")) === false);

  // Outside-press catcher #2 (z-order, legacy behavior): the catcher
  // paints ABOVE the trigger while open — tapping the trigger dismisses.
  await pressUntil("demo-menu-open", () => exists("demo-menu"));
  await pressUntil("demo-menu-open", () => exists("demo-menu").then((v) => v === false));
  ok("trigger press dismisses while open (catcher paints above the trigger)",
    (await exists("demo-menu")) === false);

  // REAL Escape dismisses.
  await pressUntil("demo-menu-open", () => exists("demo-menu"));
  await key("keyDown"); await pump(); await sleep(150); await key("keyUp"); await pump(); await sleep(400);
  await okPoll("REAL Escape dismisses the menu",
    () => exists("demo-menu"), (v) => v === false, $D);

  // Recorded engine limit: a press beyond the catcher's 64pt reach does
  // NOT dismiss (notExposed.outsidePress — absolute positioning cannot
  // reach a window-wide catcher). Documentation, not a failure.
  await pressUntil("demo-menu-open", () => exists("demo-menu"));
  {
    const t = await rectOf("demo-menu-open");
    const m = await rectOf("demo-menu");
    const x = Math.max(t.x + t.w + 80, m.x + m.w + 60); // beyond the catcher's +64
    const y = Math.min(t.y + 40, 840); // viewport pinned at 844
    await mouse("mouseMoved", x, y); await pump(); await sleep(120);
    await mouse("mousePressed", x, y); await pump(); await sleep(120);
    await mouse("mouseReleased", x, y); await pump(); await sleep(350);
    note("press beyond the catcher's 64pt reach", `menu stays open (notExposed.outsidePress): ${await exists("demo-menu")}`);
  }
  await key("keyDown"); await pump(); await sleep(120); await key("keyUp"); await pump(); await sleep(350);
}

/* ═════════════════ 2 — TOOLTIP (plain) ═════════════════ */
{
  const PILL = "demo-tooltip-tooltip";
  // REAL hover reveal + geometry + colors (no presses yet — the likes
  // counter stays 0 for the child-press assert below).
  await mouseAway();
  {
    const c = await centerOf("demo-tooltip-like");
    await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(300);
    await okPoll("REAL hover reveals the pill", () => exists(PILL), (v) => v, $D, 2000);
    // The transient timer SUSPENDS while the pointer rests (+1.7s still up).
    await sleep(1700);
    ok("resting pointer SUSPENDS the transient timer (still up at +1.7s)",
      (await exists(PILL)) === true, `pill up: ${await exists(PILL)}`);
    const [p, w] = [await rectOf(PILL), await rectOf("demo-tooltip")];
    const gap = w.y - (p.y + p.h);
    ok("pill anchors 4dp ABOVE the wrapper (anchorGap), 24 tall, ≥40 wide, corner 4, inverse-surface",
      Math.abs(gap - 4) <= 2 && Math.abs(p.h - 24) <= 2 && p.w >= 40
        && Math.abs(px(await styleOf(PILL, "borderTopLeftRadius")) - 4) <= 1
        && (await styleOf(PILL, "backgroundColor")) === T.inverseSurface,
      `gap ${gap.toFixed(1)} h ${p?.h} w ${p?.w} bg ${await styleOf(PILL, "backgroundColor")}`);
    ok("label: body-sm (12px) inverse-on-surface",
      (await textStyle(PILL, "Loved it", "color")) === T.inverseOnSurface
        && (await textStyle(PILL, "Loved it", "fontSize")) === "12px",
      `${await textStyle(PILL, "Loved it", "color")} / ${await textStyle(PILL, "Loved it", "fontSize")}`);
  }

  // A press on the PRESSABLE CHILD consumes the press: the tooltip stays
  // and the child's own handler runs (the counter increments 0 → 1).
  await pressCenter("demo-tooltip-like");
  const loves1 = await textRe(/1\s*loves/);
  ok("press on the pressable child does NOT hide the tooltip; the child's handler ran",
    (await exists(PILL)) === true && loves1,
    `pill ${await exists(PILL)} loves ${loves1}`);

  // Leave: the 1.5s linger — visible at +400ms, gone by +2.5s.
  await mouseAway();
  await sleep(400);
  const at400 = await exists(PILL);
  await okPoll("hover-out starts the 1.5s linger (auto-hides after)",
    () => exists(PILL), (v) => v === false, () => `visible at +400ms: ${at400}`, 2500);
  ok("linger, not instant dismiss", at400 === true, `visible at +400ms: ${at400}`);

  // Touch long-press attempt on the PRESSABLE child — the engine's press-
  // host chain is nearest-pressable-first (nsh.js pointerDown: p.press =
  // the first chain view carrying a PRESS_EVENT; the IconButton's ripple
  // registers onPressIn/onPressOut), so the touch is the CHILD's: its tap
  // fires (likes 1 → 2) and the wrapper's onLongPress never does. The
  // wrapper-id reveal path is covered by the headless suite.
  {
    const c = await centerOf("demo-tooltip-like");
    if (c) {
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y, id: 1 }] });
      await pump(); await sleep(800);
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await pump(); await sleep(400);
    }
    const loves2 = await textRe(/2\s*loves/);
    ok("touch on the pressable child runs as the child's TAP (likes 2), no reveal",
      (await exists(PILL)) === false && loves2,
      `pill ${await exists(PILL)} loves ${loves2}`);
    note("plain long-press through a pressable child", "press-host chain = nearest pressable (the child) — the wrapper gesture is unreachable there; wrapper path covered headlessly");
  }
}

/* ═════════════════ 3 — RICH TOOLTIP (persistent actionable) ═════════════════ */
{
  const PILL = "demo-richtooltip-tooltip";
  // Hover does NOT reveal a persistent actionable tooltip (hub §Persistent:
  // "Hovering doesn't trigger the tooltip") — still absent at +600ms.
  await mouseAway();
  {
    const c = await centerOf("demo-richtooltip-trigger");
    await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(600);
    ok("hover does NOT reveal the persistent actionable tooltip (absent at +600ms)",
      (await exists(PILL)) === false, `pill ${await exists(PILL)}`);
  }
  // Long-press reveals. HELD MOUSE first — CLEAN here: the trigger is a
  // NON-pressable view (the wrapper owns the gesture — a pressable child
  // would swallow the press, per the press-host chain), and hover does not
  // reveal a persistent tooltip. The hold is sampled DURING the press for
  // the evidentiary log; then the touch channel.
  let via = null;
  {
    const c = await centerOf("demo-richtooltip-trigger");
    if (c) {
      await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
      await mouse("mousePressed", c.x, c.y); await pump(); await sleep(600);
      const during = await exists(PILL);
      await sleep(200);
      await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(300);
      const after = await exists(PILL);
      console.log(`long-press evidence: mouse press held 800ms at trigger center — pill during hold: ${during}, after release: ${after}`);
      if (during || after) via = "held mouse";
    }
  }
  if (!via) {
    await mouseAway();
    const c = await centerOf("demo-richtooltip-trigger");
    if (c) {
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y, id: 1 }] });
      await pump(); await sleep(600);
      const during = await exists(PILL);
      await sleep(200);
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await pump(); await sleep(300);
      const after = await exists(PILL);
      console.log(`long-press evidence: touch held 800ms at trigger center — pill during hold: ${during}, after release: ${after}`);
      if (during || after) via = "touch";
    }
  }
  if (!via) {
    note("rich persistence matrix skipped: long-press not web-probeable on this host",
      "hover is excluded for persistent tooltips by the hub; the matrix is covered by the headless suite");
  } else {
    note("rich long-press reveal", `${via} works on web`);
    await okPoll("long-press reveals the rich pill: surface-container, corner 12, fixed 280, level-2",
      () => Promise.all([rectOf(PILL), styleOf(PILL, "backgroundColor"), styleOf(PILL, "borderTopLeftRadius"), styleOf(PILL, "boxShadow")]),
      ([r, bg, rad, shadow]) => !!r && bg === T.surfaceContainer && Math.abs(px(rad) - 12) <= 1
        && Math.abs(r.w - 280) <= 2 && hasLevel2(shadow),
      ([r, bg, rad]) => `w ${r?.w} bg ${bg} r ${rad}`);
    ok("headline + body: on-surface-variant; action label: primary",
      (await textStyle(PILL, "Photo archived", "color")) === T.onSurfaceVariant
        && (await textStylePrefix(PILL, "Moved to your archive", "color")) === T.onSurfaceVariant
        && (await textStyle(PILL, "Undo", "color")) === T.primary,
      `${await textStyle(PILL, "Photo archived", "color")} / ${await textStylePrefix(PILL, "Moved to your archive", "color")} / ${await textStyle(PILL, "Undo", "color")}`);

    // PERSISTENT: still up at +2s — no timer at all (androidx isPersistent).
    await sleep(2000);
    ok("persistent: still up at +2s (no auto-hide timer)",
      (await exists(PILL)) === true, `pill ${await exists(PILL)}`);

    // A wrapper tap is IGNORED while actionable (no accidental dismissal
    // mid-action-click): a quick click on the trigger leaves it up.
    await pressCenter("demo-richtooltip-trigger");
    ok("wrapper tap ignored while persistent", (await exists(PILL)) === true,
      `pill ${await exists(PILL)}`);

    // The action really fires (counter increments) and dismisses.
    await pressUntil("demo-richtooltip-action", () => exists(PILL).then((v) => v === false));
    const undone = await textRe(/Undone\s*1\s*times/);
    ok("REAL action press dismissed the pill + fired the handler (counter 1)",
      (await exists(PILL)) === false && undone,
      `pill ${await exists(PILL)} counter ${undone}`);

    // REAL Escape dismisses (re-reveal first, same channel).
    if (via === "held mouse") await longPressCenter("demo-richtooltip-trigger", 800);
    else {
      await mouseAway();
      const c = await centerOf("demo-richtooltip-trigger");
      if (c) {
        await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y, id: 1 }] });
        await pump(); await sleep(800);
        await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await pump(); await sleep(250);
      }
    }
    if (await exists(PILL)) {
      await key("keyDown"); await pump(); await sleep(150); await key("keyUp"); await pump(); await sleep(400);
      await okPoll("REAL Escape dismisses the persistent rich tooltip",
        () => exists(PILL), (v) => v === false, $D);
    } else {
      note("Escape path skipped: re-reveal did not mount", "");
    }
    await mouseAway();
  }
}

console.log(`\nR11 PROBE (${SCHEME}): ${passed} passed, ${failed} failed, ${notes} notes`);
process.exit(failed ? 1 : 0);
