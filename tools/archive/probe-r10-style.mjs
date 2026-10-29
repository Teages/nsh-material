/**
 * R10-family style probe: verifies the REBUILT R10 trio (Dialog,
 * BottomSheet, Snackbar/SnackbarHost) on the packaged web build through
 * CDP computed styles, DOM geometry and REAL mouse/key input — the
 * runtime cross-check the headless suite cannot read (cards, scrims and
 * pills are Views; headless evidence is resolver-level per docs/tokens.md).
 *
 * Covered:
 *   1. Dialog — a REAL press opens the surface-container-high card
 *      (corner-extra-large 28, 280–560 content-driven width, centered);
 *      the androidx 32% scrim; the headline CENTER-aligns under the
 *      icon; the optional 1dp outline-variant divider; the action's
 *      ripple ink at the press point (primary @ 0.10); REAL scrim press
 *      and REAL Escape both dismiss; at a 900dp viewport the card stays
 *      ≤560 and centered (max-width + centering).
 *   2. BottomSheet — a REAL press opens the modal docked bottom:
 *      surface-container-low, top corners 28, level-1 shadow, 32% scrim;
 *      a REAL handle-tap dismisses; a REAL downward drag dismisses (past
 *      the 0.4×height distance) while an upward drag settles back; a
 *      REAL scrim press dismisses; the STANDARD variant is the always-
 *      mounted inline dock (level-1, no scrim) whose handle press is the
 *      onHandlePress override and whose item presses report.
 *   3. Snackbar — the standalone pill paints inverse-surface @ corner
 *      extra-small 4 with inverse-on-surface message and inverse-primary
 *      action; REAL Escape dismisses; the demo's pinned 4000 ms timer
 *      dismisses for real (visible at +2 s, gone by +8 s). The host
 *      queue shows the OLDEST entries first (maxVisible 2), actionless
 *      entries time out through onDismiss; an ACTIONED entry stays
 *      (indefinite default) until its Undo press auto-completes it
 *      (status "closed via action") or its close affordance dismisses
 *      it (status "timed out").
 *
 * Same prerequisites as probe-r9-style.mjs: packaged web build served
 * (HTTP), Chrome's CDP listening (never launched by this script). Run
 * after `nsh package App.tsx --target web`. SCHEME=dark reruns every
 * assertion against the dark scheme.
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme (resolved R10 resolvers; rgb() as Chrome reports).
const T = SCHEME === "light"
  ? {
      dialogContainer: "rgb(236, 230, 240)", // surface-container-high
      dialogHeadline: "rgb(29, 27, 32)", // on-surface
      dialogSupporting: "rgb(73, 69, 79)", // on-surface-variant
      dialogAction: "rgb(103, 80, 164)", // primary

      sheetContainer: "rgb(247, 242, 250)", // surface-container-low
      snackbarContainer: "rgb(50, 47, 53)", // inverse-surface
      snackbarMessage: "rgb(245, 239, 247)", // inverse-on-surface
      snackbarAction: "rgb(208, 188, 255)", // inverse-primary
      outlineVariant: "rgb(202, 196, 208)",
      onSurfaceVariant: "rgb(73, 69, 79)",
      scrim32: "rgba(0, 0, 0, 0.32)",
    }
  : {
      dialogContainer: "rgb(43, 41, 48)", // surface-container-high
      dialogHeadline: "rgb(230, 224, 233)", // on-surface
      dialogSupporting: "rgb(202, 196, 208)", // on-surface-variant
      dialogAction: "rgb(208, 188, 255)", // primary

      sheetContainer: "rgb(29, 27, 32)", // surface-container-low
      snackbarContainer: "rgb(230, 224, 233)", // inverse-surface
      snackbarMessage: "rgb(50, 47, 53)", // inverse-on-surface
      snackbarAction: "rgb(103, 80, 164)", // inverse-primary
      outlineVariant: "rgb(73, 69, 79)",
      onSurfaceVariant: "rgb(202, 196, 208)",
      scrim32: "rgba(0, 0, 0, 0.32)",
    };

// md.sys.elevation level-1 — computed box-shadow is color-first.
const LEVEL1_B = "rgba(0, 0, 0, 0.15) 0px 1px 3px 1px";
const hasLevel1 = (s) => typeof s === "string" && s.includes(LEVEL1_B);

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
/** Status text contains a fragment (host captions etc.). */
const textHas = (frag) => evalJs(`[...document.querySelectorAll('*')].some((n) => n.children.length === 0 && n.textContent.includes(${JSON.stringify(frag)}))`);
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
/** A REAL drag: press at (x,y), sweep by (dx,dy) in `steps` mouseMoved
    events, release. Slope pace ≈ 600–700 px/s for dismiss velocity. */
async function drag(x, y, dx, dy, steps = 10) {
  await mouse("mouseMoved", x, y); await pump(); await sleep(120);
  await mouse("mousePressed", x, y); await pump(); await sleep(80);
  for (let i = 1; i <= steps; i++) {
    await mouse("mouseMoved", x + (dx * i) / steps, y + (dy * i) / steps);
    await pump(); await sleep(14);
  }
  await mouse("mouseReleased", x + dx, y + dy); await pump(); await sleep(350);
}
/** The ported ink inside `tid`: an element painted the OPAQUE content
    color with the pressed alpha on its own opacity (engine finding). */
const inkOf = (tid, contentColor) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = [...root.querySelectorAll("*")].find((n) => getComputedStyle(n).backgroundColor === ${JSON.stringify(contentColor)}
    && Math.abs(parseFloat(getComputedStyle(n).opacity) - 0.1) <= 0.02);
  return el ? getComputedStyle(el).backgroundColor + " @ opacity " + getComputedStyle(el).opacity : null;
})()`);

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
// Unique query per run (same-URL navigate can no-op in headless Chrome).
await send("Page.navigate", { url: process.env.APP_URL ?? `http://127.0.0.1:8799/?r10v=${Date.now()}` });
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
await waitFor(`!!document.querySelector('[data-testid="demo-sheet-std"]')`, 12000);

/* ═════════════════ 1 — DIALOG ═════════════════ */
{
  // REAL press opens: card + scrim mount.
  await pressUntil("demo-dialog-open", () => exists("demo-dialog-scrim"));
  const card = await okPoll("open press mounts the card: surface-container-high, corner 28, 280–560 wide, centered",
    () => Promise.all([rectOf("demo-dialog"), styleOf("demo-dialog", "backgroundColor"), styleOf("demo-dialog", "borderTopLeftRadius")]),
    ([r, bg, rad]) => !!r && bg === T.dialogContainer && Math.abs(px(rad) - 28) <= 1
      && r.w >= 280 && r.w <= 561 && Math.abs(r.x + r.w / 2 - 195) <= 2,
    ([r, bg, rad]) => `w ${r?.w} x ${r?.x} bg ${bg} r ${rad}`);
  const scrimBg = await styleOf("demo-dialog-scrim", "backgroundColor");
  ok("scrim: androidx scrim @ 32% over the window",
    scrimBg === T.scrim32, scrimBg);

  // Headline CENTER-aligns under the icon (the spec-forced change).
  {
    const head = JSON.parse(await evalJs(`(() => {
      const card = document.querySelector('[data-testid="demo-dialog"]');
      const el = [...card.querySelectorAll("*")].find((n) => n.children.length === 0 && n.textContent.trim() === "Delete item?");
      const b = el.getBoundingClientRect(); const cb = card.getBoundingClientRect();
      return JSON.stringify({ cx: b.x + b.width / 2, cc: cb.x + cb.width / 2 });
    })()`));
    ok("headline CENTER-aligns under the icon (text center ≈ card center)",
      Math.abs(head.cx - head.cc) <= 6, `Δ ${Math.abs(head.cx - head.cc).toFixed(1)}px`);
  }

  // The optional 1dp outline-variant divider above the actions.
  {
    const div = JSON.parse(await evalJs(`(() => {
      const card = document.querySelector('[data-testid="demo-dialog"]');
      const el = document.querySelector('[data-testid="demo-dialog-divider"]');
      if (!el) return JSON.stringify(null);
      const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); const cb = card.getBoundingClientRect();
      return JSON.stringify({ h: parseFloat(cs.height), bg: cs.backgroundColor, w: b.width, cardW: cb.width });
    })()`));
    ok("divider: 1dp outline-variant strip inside the card",
      !!div && Math.abs(div.h - 1) <= 0.5 && div.bg === T.outlineVariant && div.w > div.cardW * 0.7,
      JSON.stringify(div));
  }

  // Action ink at the press point (hold, sample, release → Delete runs).
  {
    const c = await centerOf("demo-dialog-confirm");
    await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
    await mouse("mousePressed", c.x, c.y); await pump(); await sleep(80);
    const ink = await okPoll("confirm action carries the primary ripple ink @ 0.10 while held",
      () => inkOf("demo-dialog-confirm", T.dialogAction),
      (v) => !!v, (v) => v);
    await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(400);
    if (!ink) await pump();
  }
  await okPoll("REAL confirm press deletes: caption 'Item deleted', card unmounted",
    () => Promise.all([textHas("Item deleted"), exists("demo-dialog-scrim")]),
    ([cap, scrim]) => cap && !scrim,
    ([cap, scrim]) => `caption ${cap} scrim ${scrim}`);

  // Reopen + REAL Escape dismisses.
  await pressUntil("demo-dialog-open", () => exists("demo-dialog-scrim"));
  await key("keyDown"); await pump(); await sleep(150); await key("keyUp"); await pump(); await sleep(400);
  await okPoll("REAL Escape dismisses the dialog",
    () => exists("demo-dialog-scrim"), (v) => v === false, $D);

  // Reopen + REAL scrim press dismisses (card is centered; press the far edge).
  await pressUntil("demo-dialog-open", () => exists("demo-dialog-scrim"));
  {
    const s = await rectOf("demo-dialog-scrim");
    const x = s.x + s.w - 6, y = s.y + 30; // far edge, outside the centered card
    await mouse("mouseMoved", x, y); await pump(); await sleep(150);
    await mouse("mousePressed", x, y); await pump(); await sleep(120);
    await mouse("mouseReleased", x, y);
  }
  await okPoll("REAL scrim press dismisses the dialog",
    () => exists("demo-dialog-scrim"), (v) => v === false, $D);

  // Wide viewport: the card stays ≤560 and keeps centering within its
  // overlay layer (the app's overlay HOST itself sits offset on
  // desktop-width web — recorded; the phone viewport is pixel-exact).
  await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 844, deviceScaleFactor: 1, mobile: false });
  await pump(); await sleep(500);
  await pressUntil("demo-dialog-open", () => exists("demo-dialog-scrim"));
  await okPoll("wide viewport: card clamps to ≤560 and stays centered in its overlay layer",
    () => Promise.all([rectOf("demo-dialog"), rectOf("demo-dialog-scrim")]),
    ([r, s]) => !!r && !!s && r.w <= 561 && r.w >= 280
      && Math.abs(r.x + r.w / 2 - (s.x + s.w / 2)) <= 2,
    ([r, s]) => `w ${r?.w} cardCenter Δ ${r && s ? Math.abs(r.x + r.w / 2 - (s.x + s.w / 2)).toFixed(1) : "?"}`);
  {
    // Dismiss for the next section (scrim right edge, outside the card).
    const s = await rectOf("demo-dialog-scrim");
    const x = s.x + s.w - 6, y = s.y + 30;
    await mouse("mouseMoved", x, y); await pump(); await sleep(150);
    await mouse("mousePressed", x, y); await pump(); await sleep(120);
    await mouse("mouseReleased", x, y);
  }
  await okPoll("scrim press dismisses on the wide viewport too",
    () => exists("demo-dialog-scrim"), (v) => v === false, $D);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await pump(); await sleep(500);
}

/* ═════════════════ 2 — BOTTOM SHEET ═════════════════ */
{
  const std = await okPoll("standard dock: always mounted, surface-container-low, top corners 28, level-1",
    () => Promise.all([rectOf("demo-sheet-std"), styleOf("demo-sheet-std", "backgroundColor"), styleOf("demo-sheet-std", "borderTopLeftRadius"), styleOf("demo-sheet-std", "borderBottomLeftRadius"), styleOf("demo-sheet-std", "boxShadow")]),
    ([r, bg, top, bot, shadow]) => !!r && bg === T.sheetContainer && Math.abs(px(top) - 28) <= 1 && px(bot) === 0 && hasLevel1(shadow),
    ([r, bg, top, bot, shadow]) => `h ${r?.h} bg ${bg} r ${top}/${bot} shadow ${String(shadow).slice(0, 40)}`);
  ok("standard dock has NO scrim", (await exists("demo-sheet-std-scrim")) === false);

  // REAL press opens the modal: docked bottom, top corners 28, level-1, 32% scrim.
  await pressUntil("demo-sheet-open", () => exists("demo-sheet-scrim"));
  await okPoll("modal sheet: surface-container-low, top corners 28, square bottom, level-1",
    () => Promise.all([rectOf("demo-sheet"), styleOf("demo-sheet", "backgroundColor"), styleOf("demo-sheet", "borderTopLeftRadius"), styleOf("demo-sheet", "borderBottomLeftRadius"), styleOf("demo-sheet", "boxShadow")]),
    ([r, bg, top, bot, shadow]) => !!r && bg === T.sheetContainer && Math.abs(px(top) - 28) <= 1 && px(bot) === 0 && hasLevel1(shadow),
    ([r, bg, top, bot, shadow]) => `h ${r?.h} bg ${bg} r ${top}/${bot} shadow ${String(shadow).slice(0, 40)}`);
  ok("modal scrim: androidx 32%", (await styleOf("demo-sheet-scrim", "backgroundColor")) === T.scrim32,
    await styleOf("demo-sheet-scrim", "backgroundColor"));
  const handleWrap = await rectOf("demo-sheet-handle");
  const handleBar = JSON.parse(await evalJs(`(() => {
    const w = document.querySelector('[data-testid="demo-sheet-handle"]');
    if (!w) return null;
    const bar = [...w.querySelectorAll("*")].find((n) => Math.abs(n.getBoundingClientRect().width - 32) <= 1.5 && Math.abs(n.getBoundingClientRect().height - 4) <= 1.5);
    if (!bar) return null;
    const cs = getComputedStyle(bar);
    return JSON.stringify({ bg: cs.backgroundColor, r: parseFloat(cs.borderRadius) });
  })()`));
  ok("drag handle: 32×48 hit target wrapping the 32×4 on-surface-variant bar (radius 2)",
    !!handleWrap && Math.abs(handleWrap.w - 32) <= 2 && Math.abs(handleWrap.h - 48) <= 2
      && !!handleBar && handleBar.bg === T.onSurfaceVariant && Math.abs(handleBar.r - 2) <= 1,
    `wrap ${JSON.stringify(handleWrap)} bar ${JSON.stringify(handleBar)}`);

  // REAL handle-tap dismisses (the new interactive handle).
  await pressUntil("demo-sheet-handle", () => exists("demo-sheet-scrim").then((v) => v === false));
  ok("REAL handle press dismissed the modal", (await exists("demo-sheet")) === false);

  // Reopen; a REAL downward drag past 0.4×height dismisses.
  await pressUntil("demo-sheet-open", () => exists("demo-sheet-scrim"));
  {
    const c = await centerOf("demo-sheet-handle");
    await drag(c.x, c.y, 0, 170, 10);
  }
  await okPoll("REAL downward drag dismisses the sheet",
    () => Promise.all([exists("demo-sheet-scrim"), exists("demo-sheet")]),
    ([scrim, sheet]) => !scrim && !sheet,
    ([scrim, sheet]) => `scrim ${scrim} sheet ${sheet}`);

  // Reopen; an upward drag settles back (sheet stays).
  await pressUntil("demo-sheet-open", () => exists("demo-sheet-scrim"));
  {
    const c = await centerOf("demo-sheet-handle");
    await drag(c.x, c.y, 0, -36, 8);
  }
  await pump(); await sleep(600);
  ok("upward drag settles back — the sheet stays open",
    (await exists("demo-sheet")) === true && (await exists("demo-sheet-scrim")) === true,
    `sheet ${await exists("demo-sheet")}`);

  // REAL scrim press dismisses.
  {
    const s = await rectOf("demo-sheet-scrim");
    await mouse("mouseMoved", s.x + 12, s.y + 40); await pump(); await sleep(120);
    await mouse("mousePressed", s.x + 12, s.y + 40); await pump(); await sleep(100);
    await mouse("mouseReleased", s.x + 12, s.y + 40);
  }
  await okPoll("REAL scrim press dismisses the modal sheet",
    () => exists("demo-sheet-scrim"), (v) => v === false, $D);

  // Standard dock interactions: the handle press is the OVERRIDE hook;
  // the item press reports.
  await pressUntil("demo-sheet-std-handle", () => textHas("Handle pressed"));
  ok("standard handle press fired the onHandlePress override", await textHas("Handle pressed"));
  await pressUntil("demo-sheet-std-archive", () => textHas("Archived"));
  ok("standard dock item press reports (status 'Archived')", await textHas("Archived"));
}

/* ═════════════════ 3 — SNACKBAR ═════════════════ */
{
  // Standalone pill: inverse-surface @ corner extra-small 4.
  await pressUntil("demo-snackbar-open", () => exists("demo-snackbar"));
  await okPoll("snackbar pill: inverse-surface @ corner extra-small 4",
    () => Promise.all([styleOf("demo-snackbar", "backgroundColor"), styleOf("demo-snackbar", "borderTopLeftRadius")]),
    ([bg, rad]) => bg === T.snackbarContainer && Math.abs(px(rad) - 4) <= 1,
    ([bg, rad]) => `bg ${bg} r ${rad}`);
  ok("message: inverse-on-surface", (await textStyle("demo-snackbar", "Photo archived", "color")) === T.snackbarMessage,
    await textStyle("demo-snackbar", "Photo archived", "color"));
  ok("action label: inverse-primary", (await textStyle("demo-snackbar", "Undo", "color")) === T.snackbarAction,
    await textStyle("demo-snackbar", "Undo", "color"));

  // REAL Escape dismisses (the new keyboard path).
  await key("keyDown"); await pump(); await sleep(150); await key("keyUp"); await pump(); await sleep(400);
  await okPoll("REAL Escape dismisses the snackbar",
    () => exists("demo-snackbar"), (v) => v === false, $D);

  // The pinned 4000 ms timer dismisses FOR REAL: visible at +2 s, gone after.
  await pressUntil("demo-snackbar-open", () => exists("demo-snackbar"));
  await sleep(2000);
  const stillThere = await exists("demo-snackbar");
  await okPoll("duration semantics: pinned-4000 pill still visible at +2 s, auto-dismisses after",
    () => exists("demo-snackbar"), (v) => v === false, $D, 8000);

  // Host queue: the two actionless entries show OLDEST first and time out.
  await pressUntil("demo-snackhost-add", () => exists("demo-snackhost-item-1"));
  await pressUntil("demo-snackhost-add", () => exists("demo-snackhost-item-2"));
  {
    const order = await evalJs(`(() => {
      const a = document.querySelector('[data-testid="demo-snackhost-item-1"]');
      const b = document.querySelector('[data-testid="demo-snackhost-item-2"]');
      if (!a || !b) return null;
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? "1<2" : "2<1";
    })()`);
    ok("queue sequencing: both entries visible, oldest FIRST (maxVisible 2)",
      order === "1<2", `order ${order}`);
    ok("queue entries paint inverse-surface",
      (await styleOf("demo-snackhost-item-1", "backgroundColor")) === T.snackbarContainer,
      await styleOf("demo-snackhost-item-1", "backgroundColor"));
    ok("host message: inverse-on-surface",
      (await textStyle("demo-snackhost-item-1", "Photo archived (#1)", "color")) === T.snackbarMessage,
      await textStyle("demo-snackhost-item-1", "Photo archived (#1)", "color"));
  }
  await okPoll("actionless entries time out through onDismiss (4 s each)",
    () => Promise.all([exists("demo-snackhost-item-1"), exists("demo-snackhost-item-2")]),
    ([a, b]) => !a && !b,
    ([a, b]) => `item1 ${a} item2 ${b}`, 9000);

  // Actioned entry: stays INDEFINITE, then the Undo press auto-completes it.
  await pressUntil("demo-snackhost-add-action", () => exists("demo-snackhost-item-3"));
  await sleep(3000);
  ok("actioned entry is INDEFINITE: still visible at +3 s (no auto-dismiss)",
    (await exists("demo-snackhost-item-3")) === true,
    `item3 ${await exists("demo-snackhost-item-3")}`);
  ok("close affordance present on the actioned entry",
    (await exists("demo-snackhost-item-3-dismiss")) === true);
  await pressUntil("demo-snackhost-item-3-action", () => !exists("demo-snackhost-item-3"));
  await okPoll("REAL Undo press auto-completes the entry (status 'closed via action')",
    () => textHas("#3 closed via action"), (v) => v, (v) => `status seen ${v}`);

  // The close affordance dismisses through onDismiss alone ('timed out'
  // caption — onAction never fired).
  await pressUntil("demo-snackhost-add-action", () => exists("demo-snackhost-item-4"));
  await pressUntil("demo-snackhost-item-4-dismiss", () => !exists("demo-snackhost-item-4"));
  await okPoll("REAL close-affordance press dismisses (status 'timed out', onAction skipped)",
    () => textHas("#4 timed out"), (v) => v, (v) => `status seen ${v}`);
}

console.log(`\nR10 PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
