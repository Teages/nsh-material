/**
 * R9-family style probe: verifies the REBUILT R9 trio (NavigationDrawer,
 * Tabs, List/ListItem) on the packaged web build through CDP computed
 * styles + REAL mouse/key input — the visual cross-check the headless
 * suite cannot read (indicators/pills/containers are Views; headless
 * evidence is resolver-level, per docs/tokens.md).
 *
 * Covered, from live computed styles, DOM geometry and real input:
 *   1. NavigationDrawer — modal: closed at rest; a REAL press on the
 *      open button mounts the 360dp surface-container-low sheet (level-1
 *      shadow, corner-large-END 16 radii) over the 32% scrim; the active
 *      item's 56dp corner-full pill (secondary-container) with the
 *      prominent (700) label vs the 500 inactive rows; a REAL item press
 *      moves the pill and KEEPS the drawer open; a REAL scrim press
 *      dismisses; a REAL Escape key dismisses a fresh open. Standard:
 *      the permanent dock paints surface @ level-0 with no scrim, and
 *      its presses drive the SAME shared selection signal (the modal and
 *      dismissible docks follow). Dismissible: the dock gates on open —
 *      the toggle unmounts/remounts it.
 *   2. Tabs — primary (stacked icon+label): 64dp row, title-small 14/500
 *      labels (active primary / inactive on-surface-variant), the 1dp
 *      outline-variant divider at the row bottom and the ONE sliding
 *      indicator: 3dp, top corners 3, inset 2 per side; a REAL press
 *      sends the bar translating (sampled mid-flight) and it settles
 *      under the new tab (left = tab origin + 2). Secondary (variant
 *      switch): 48dp text-only row, active label ON-SURFACE (the
 *      spec-forced change), the 2dp full-width square indicator. States
 *      row: the badge text rides its tab; the disabled tab rejects a
 *      REAL press while the enabled one reports and moves the bar.
 *   3. List — container radius 16 (corner large) over surface; two-line
 *      rows 72 / the overline+trailing-text three-line row 88 with
 *      label-small 11/500 overline + trailing text; body-large 16/400
 *      headline + body-medium 14 supporting in the hub color rows; the
 *      selected row fills secondary-container with on-secondary-container
 *      content and a REAL press moves the fill; the disabled row's
 *      content dims to on-surface @0.38; the segmented variant separates
 *      its non-pressable 56dp rows by the 2dp gap.
 *
 * Canvas icon content stays unreadable by computed styles — resolver-
 * level only, per the engine-source ruling in tools/README.md.
 *
 * Same prerequisites as probe-navigation-style.mjs: packaged web build
 * served (HTTP), Chrome's CDP listening (never launched by this script).
 * Run after `nsh package App.tsx --target web`. SCHEME=dark reruns every
 * assertion against the dark scheme.
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme (theme.json cssVars; rgb() as Chrome reports).
const T = SCHEME === "light"
  ? {
      surface: "rgb(254, 247, 255)",
      surfaceContainerLow: "rgb(247, 242, 250)",
      primary: "rgb(103, 80, 164)",
      onSurface: "rgb(29, 27, 32)",
      onSurface38: "rgba(29, 27, 32, 0.38)",
      onSurfaceVariant38: "rgba(73, 69, 79, 0.38)",
      onSurfaceVariant: "rgb(73, 69, 79)",
      secondaryContainer: "rgb(232, 222, 248)",
      onSecondaryContainer: "rgb(29, 25, 43)",
      outlineVariant: "rgb(202, 196, 208)",
      scrim32: "rgba(0, 0, 0, 0.32)",
    }
  : {
      surface: "rgb(20, 18, 24)",
      surfaceContainerLow: "rgb(29, 27, 32)",
      primary: "rgb(208, 188, 255)",
      onSurface: "rgb(230, 224, 233)",
      onSurface38: "rgba(230, 224, 233, 0.38)",
      onSurfaceVariant38: "rgba(202, 196, 208, 0.38)",
      onSurfaceVariant: "rgb(202, 196, 208)",
      secondaryContainer: "rgb(74, 68, 88)",
      onSecondaryContainer: "rgb(232, 222, 248)",
      outlineVariant: "rgb(73, 69, 79)",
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
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); if (!el) return JSON.stringify(null); const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
const styleOf = (tid, prop) =>
  evalJs(`(() => { const el = document.querySelector('[data-testid="${tid}"]'); return el ? getComputedStyle(el).${prop} : null; })()`);
const exists = (tid) => evalJs(`!!document.querySelector('[data-testid="${tid}"]')`);
/** The first LEAF descendant (a real text span) whose trimmed text equals
    `text` — wrapper divs carry unrelated colors; only leaves are themed. */
const textStyle = (tid, text, prop) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = [...root.querySelectorAll("*")].find((n) => n.children.length === 0 && n.textContent.trim() === ${JSON.stringify(text)});
  return el ? getComputedStyle(el).${prop} : null;
})()`);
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
/** Press like pressCenter but without the settle tail — for motion
    sampling that must start DURING the animation. */
async function pressCenterFast(tid) {
  const c = await centerOf(tid);
  if (!c) return;
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(60);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(40);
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
/** The transform translateX of an element ("none"/identity → 0). */
const translateXOf = (tid) => evalJs(`(() => {
  const el = document.querySelector('[data-testid="${tid}"]');
  if (!el) return null;
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 0;
  const m = t.match(/matrix\\(([-\\d.]+)(?:, *[-\\d.]+){3}, *([-\\d.]+), *([-\\d.]+)\\)/);
  return m ? parseFloat(m[2]) : null;
})()`);

/** The sliding indicator bar's translateX (matrix e; "none"/identity → 0). */
const indicatorXOf = (tid, height, color) => evalJs(`(() => {
  const row = document.querySelector('[data-testid="${tid}"]');
  if (!row) return null;
  const cs = (el) => getComputedStyle(el);
  const el = [...row.querySelectorAll("*")].find((ch) => cs(ch).position === "absolute"
    && Math.abs(parseFloat(cs(ch).height) - ${height}) <= 0.6
    && cs(ch).backgroundColor === ${JSON.stringify(color)});
  if (!el) return null;
  const t = cs(el).transform;
  if (!t || t === "none") return 0;
  const m = t.match(/matrix\\(([^)]+)\\)/);
  if (!m) return null;
  const v = m[1].split(",").map(parseFloat);
  return v.length === 6 ? v[4] : null;
})()`);

/* ── DOM finders (children identified by SIZE/STYLE — the web renderer
      positions ALL children absolutely; probe-button-style §9) ── */

/** A drawer item: the 56dp-high corner-full pill (the item cell itself or
    its inner row) and the label leaf span (700 active / 500 inactive). */
const drawerItemInfo = (tid, labelText) => evalJs(`(() => {
  const cell = document.querySelector('[data-testid="${tid}"]');
  if (!cell) return JSON.stringify(null);
  const cs = (el) => getComputedStyle(el);
  const cands = [cell, ...cell.querySelectorAll("*")];
  const pill = cands.find((ch) => Math.abs(parseFloat(cs(ch).height) - 56) <= 1.5 && parseFloat(cs(ch).borderRadius) >= 27);
  const pb = pill ? pill.getBoundingClientRect() : null;
  const want = ${JSON.stringify(labelText)};
  const label = want
    ? cands.find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim() === want)
    : cands.find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim());
  return JSON.stringify({
    pill: pill ? { bg: cs(pill).backgroundColor, h: parseFloat(cs(pill).height), r: parseFloat(cs(pill).borderRadius), w: pb.width } : null,
    label: label ? { text: label.textContent.trim(), color: cs(label).color, fontSize: parseFloat(cs(label).fontSize), fontWeight: parseFloat(cs(label).fontWeight) } : null,
  });
})()`).then((s) => JSON.parse(s));

/** A tab cell + the row-level sliding indicator (found on the ROW: the
    absolute bottom child with the 2/3dp height and the primary fill). */
const tabInfo = (tid, labelText) => evalJs(`(() => {
  const cell = document.querySelector('[data-testid="${tid}"]');
  if (!cell) return JSON.stringify(null);
  const cs = (el) => getComputedStyle(el);
  const cb = cell.getBoundingClientRect();
  const want = ${JSON.stringify(labelText)};
  const label = want
    ? [...cell.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim() === want)
    : null;
  return JSON.stringify({
    cell: { x: cb.x, w: cb.width, h: cb.height },
    label: label ? { text: label.textContent.trim(), color: cs(label).color, fontSize: parseFloat(cs(label).fontSize), fontWeight: parseFloat(cs(label).fontWeight) } : null,
    badge: [...cell.querySelectorAll("*")].map((n) => n.textContent.trim()).find((t) => /^\\d+$/.test(t)) ?? null,
  });
})()`).then((s) => JSON.parse(s));
const indicatorInfo = (tid, height, color) => evalJs(`(() => {
  const row = document.querySelector('[data-testid="${tid}"]');
  if (!row) return JSON.stringify(null);
  const cs = (el) => getComputedStyle(el);
  const el = [...row.querySelectorAll("*")].find((ch) => cs(ch).position === "absolute"
    && Math.abs(parseFloat(cs(ch).height) - ${height}) <= 0.6
    && cs(ch).backgroundColor === ${JSON.stringify(color)});
  if (!el) return JSON.stringify(null);
  const ecs = cs(el);
  const b = el.getBoundingClientRect();
  const t = ecs.transform;
  const m = t && t !== "none" ? t.match(/matrix\\(([-\\d.]+(?:, *[-\\d.]+){5})\\)/) : null;
  return JSON.stringify({
    h: parseFloat(ecs.height),
    w: b.width,
    x: b.x,
    bottomR: ecs.borderBottomLeftRadius + "/" + ecs.borderBottomRightRadius,
    topR: ecs.borderTopLeftRadius + "/" + ecs.borderTopRightRadius,
    matrix: m ? m[1] : t,
  });
})()`).then((s) => JSON.parse(s));

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
// Fresh document per run: a same-URL Page.navigate can be a no-op in
// headless Chrome — a unique query guarantees a clean load every time.
await send("Page.navigate", { url: process.env.APP_URL ?? `http://127.0.0.1:8799/?r9v=${Date.now()}` });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);

// open the navigation page from the home grid card (the R8 probe's step).
{
  let opened = false;
  for (let i = 0; i < 6 && !opened; i++) {
    if (!(await evalJs(`!!document.querySelector('[data-testid="category-navigation"]')`))) { opened = true; break; }
    await pressCenter("category-navigation").catch(() => {});
    try { await waitFor(`!!document.querySelector('[data-testid="demo-navbar"]')`, 4000); opened = true; } catch {}
  }
  if (!opened) throw new Error("navigation page never opened");
}
await waitFor(`!!document.querySelector('[data-testid="demo-drawer-open"]')`, 12000);
await waitFor(`!!document.querySelector('[data-testid="demo-tabs-states"]')`, 12000);

/* ═════════════════ 1 — NAVIGATION DRAWER ═════════════════ */
{
  // WIDE viewport for the drawer section: at 390 the 360dp sheet covers
  // the whole preview box, leaving no live scrim to press.
  await send("Emulation.setDeviceMetricsOverride", { width: 800, height: 844, deviceScaleFactor: 1, mobile: false });
  await pump(); await sleep(600);

  // Modal closed at rest: no overlay in the tree.
  ok("modal drawer closed at rest: no scrim, no sheet",
    (await exists("demo-drawer-scrim")) === false && (await exists("demo-drawer")) === false,
    `scrim ${await exists("demo-drawer-scrim")} panel ${await exists("demo-drawer")}`);

  // REAL press opens the modal: sheet + scrim mount.
  await pressUntil("demo-drawer-open", () => exists("demo-drawer-scrim"));
  const panel = await okPoll("open press mounts the modal sheet: 360dp surface-container-low, corner-large-END 16, level-1",
    () => Promise.all([rectOf("demo-drawer"), styleOf("demo-drawer", "backgroundColor"), styleOf("demo-drawer", "borderTopRightRadius"), styleOf("demo-drawer", "borderBottomRightRadius"), styleOf("demo-drawer", "borderTopLeftRadius"), styleOf("demo-drawer", "boxShadow")]),
    ([r, bg, rEnd, rEndB, rStart, shadow]) => !!r && r.w >= 350 && bg === T.surfaceContainerLow
      && Math.abs(px(rEnd) - 16) <= 1 && Math.abs(px(rEndB) - 16) <= 1 && px(rStart) === 0 && hasLevel1(shadow),
    ([r, bg, rEnd, rEndB, rStart, shadow]) => `w ${r?.w} bg ${bg} r ${rStart}/${rEnd} shadow ${String(shadow).slice(0, 60)}`);
  const scrimBg = await styleOf("demo-drawer-scrim", "backgroundColor");
  const scrimBox = await rectOf("demo-drawer-scrim");
  ok("scrim: androidx scrim @ 32% covering the preview surface",
    scrimBg === T.scrim32 && !!scrimBox && scrimBox.w >= 300 && scrimBox.h >= 300,
    `${scrimBg} ${JSON.stringify(scrimBox)}`);

  // Active item: the 56dp corner-full pill with the prominent label.
  const active = await okPoll("active item (Inbox): 56dp corner-full secondary-container pill (full content width 336), prominent 700 label at label-large 14",
    () => drawerItemInfo("demo-drawer-item-inbox", "Inbox"),
    (r) => !!r?.pill && Math.abs(r.pill.h - 56) <= 1.5 && Math.abs(r.pill.r - 28) <= 1
      && Math.abs(r.pill.w - 336) <= 3
      && r.pill.bg === T.secondaryContainer && !!r.label && r.label.text === "Inbox"
      && r.label.color === T.onSecondaryContainer && Math.abs(r.label.fontSize - 14) <= 0.5
      && Math.abs(r.label.fontWeight - 700) <= 20,
    (r) => `pill ${JSON.stringify(r?.pill)} label ${JSON.stringify(r?.label)}`);
  await mouseAway();
  ok("inactive item (Starred): transparent pill, baseline 500 label",
    (await drawerItemInfo("demo-drawer-item-starred", "Starred")).label?.fontWeight <= 520
      && (await drawerItemInfo("demo-drawer-item-starred", "Starred")).pill?.bg === "rgba(0, 0, 0, 0)",
    `pill ${(await drawerItemInfo("demo-drawer-item-starred", "Starred")).pill?.bg}`);

  // REAL item press: the pill moves, the drawer STAYS open.
  await pressCenter("demo-drawer-item-starred");
  await mouseAway();
  const moved = await okPoll("item press moves the active pill (Starred fills, label promotes)",
    () => drawerItemInfo("demo-drawer-item-starred", "Starred"),
    (r) => r?.pill?.bg === T.secondaryContainer && r.label.color === T.onSecondaryContainer && Math.abs(r.label.fontWeight - 700) <= 20,
    (r) => `pill ${JSON.stringify(r?.pill)} label ${JSON.stringify(r?.label)}`);
  ok("…and the modal drawer stays open on select",
    (await exists("demo-drawer-scrim")) === true && (await exists("demo-drawer")) === true);
  const inboxAfter = await drawerItemInfo("demo-drawer-item-inbox", "Inbox");
  ok("previous selection demoted (Inbox pill transparent, label 500)",
    inboxAfter.pill == null || inboxAfter.pill.bg === "rgba(0, 0, 0, 0)",
    `pill ${JSON.stringify(inboxAfter.pill)}`);

  // REAL scrim press dismisses (press the scrim's trailing edge, away
  // from the 360dp sheet).
  {
    const s = await rectOf("demo-drawer-scrim");
    await mouse("mouseMoved", s.x + s.w - 10, s.y + s.h / 2); await pump(); await sleep(150);
    await mouse("mousePressed", s.x + s.w - 10, s.y + s.h / 2); await pump(); await sleep(120);
    await mouse("mouseReleased", s.x + s.w - 10, s.y + s.h / 2);
  }
  await okPoll("REAL scrim press dismisses the modal (sheet unmounts after the exit)",
    () => Promise.all([exists("demo-drawer-scrim"), exists("demo-drawer")]),
    ([scrim, panel2]) => scrim === false && panel2 === false,
    ([scrim, panel2]) => `scrim ${scrim} panel ${panel2}`);

  // Reopen + a REAL Escape key dismisses.
  await pressUntil("demo-drawer-open", () => exists("demo-drawer-scrim"));
  ok("re-open mounts the sheet again", await exists("demo-drawer"));
  await key("keyDown"); await pump(); await sleep(150); await key("keyUp"); await pump(); await sleep(400);
  await okPoll("REAL Escape key dismisses the modal",
    () => Promise.all([exists("demo-drawer-scrim"), exists("demo-drawer")]),
    ([scrim, panel2]) => scrim === false && panel2 === false,
    ([scrim, panel2]) => `scrim ${scrim} panel ${panel2}`);

  // Standard dock: permanent, surface @ level-0, no scrim; presses drive
  // the SHARED selection signal.
  const std = await okPoll("standard dock: always mounted, surface @ level-0, end corners 16",
    () => Promise.all([rectOf("demo-drawer-standard"), styleOf("demo-drawer-standard", "backgroundColor"), styleOf("demo-drawer-standard", "borderTopRightRadius"), styleOf("demo-drawer-standard", "boxShadow")]),
    ([r, bg, rEnd, shadow]) => !!r && r.w >= 300 && bg === T.surface && Math.abs(px(rEnd) - 16) <= 1 && !hasLevel1(shadow) && shadow === "none",
    ([r, bg, rEnd, shadow]) => `w ${r?.w} bg ${bg} rEnd ${rEnd} shadow ${shadow}`);
  ok("no scrim rides the standard dock", (await exists("demo-drawer-standard-scrim")) === false);
  await pressCenter("demo-drawer-standard-item-trash");
  await mouseAway();
  ok("standard press moves the pill…",
    (await drawerItemInfo("demo-drawer-standard-item-trash", "Trash")).pill?.bg === T.secondaryContainer,
    JSON.stringify((await drawerItemInfo("demo-drawer-standard-item-trash", "Trash")).pill));
  ok("…and the SHARED signal moves the dismissible dock's selection too",
    (await drawerItemInfo("demo-drawer-dm-item-trash", "Trash")).pill?.bg === T.secondaryContainer,
    JSON.stringify((await drawerItemInfo("demo-drawer-dm-item-trash", "Trash")).pill));

  // Dismissible dock gates on open: the toggle unmounts/remounts it.
  await pressUntil("demo-drawer-dm-toggle", () => exists("demo-drawer-dm").then((v) => v === false));
  ok("dismissible closed: the dock unmounts", (await exists("demo-drawer-dm")) === false);
  await pressUntil("demo-drawer-dm-toggle", () => exists("demo-drawer-dm"));
  const dm = await okPoll("dismissible reopened: the dock is back on surface",
    () => styleOf("demo-drawer-dm", "backgroundColor"),
    (bg) => bg === T.surface, (bg) => bg);
  // restore the shared selection to inbox for the next sections
  await pressUntil("demo-drawer-standard-item-inbox", () => drawerItemInfo("demo-drawer-dm-item-inbox", "Inbox").then((r) =>
    r?.pill?.bg === T.secondaryContainer));

  // back to the phone viewport for the tabs + list sections
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await pump(); await sleep(600);
}

/* ═════════════════ 2 — TABS ═════════════════ */
{
  // Primary, stacked icon+label: 64dp row + 1dp outline-variant divider.
  const rowH = (await rectOf("demo-tabs")).h;
  ok("primary row: 64dp with the 1dp outline-variant divider at the bottom edge",
    Math.abs(rowH - 64) <= 1.5,
    `h ${rowH}`);
  {
    const divider = JSON.parse(await evalJs(`(() => {
      const row = document.querySelector('[data-testid="demo-tabs"]');
      const cs = (el) => getComputedStyle(el);
      const el = [...row.querySelectorAll("*")].find((ch) => cs(ch).position === "absolute" && Math.abs(parseFloat(cs(ch).height) - 1) <= 0.4);
      if (!el) return JSON.stringify(null);
      return JSON.stringify({ bg: cs(el).backgroundColor, w: el.getBoundingClientRect().width, bottom: cs(el).bottom });
    })()`));
    ok("divider: 1dp outline-variant spanning the row",
      !!divider && divider.bg === T.outlineVariant && divider.w >= 300,
      JSON.stringify(divider));
  }
  const ind = await okPoll("primary indicator: 3dp, top corners 3, bottom square, primary",
    () => indicatorInfo("demo-tabs", 3, T.primary),
    (r) => !!r && Math.abs(r.h - 3) <= 0.6 && r.topR === "3px/3px" && r.bottomR === "0px/0px",
    (r) => `h ${r?.h} topR ${r?.topR} bottomR ${r?.bottomR}`);
  const homeTab = await tabInfo("demo-tabs-home", "Home");
  ok("primary labels: title-small 14/500, active primary / inactive on-surface-variant",
    homeTab?.label?.color === T.primary && Math.abs(homeTab.label.fontSize - 14) <= 0.5
      && (await tabInfo("demo-tabs-favorites", "Favorites")).label?.color === T.onSurfaceVariant,
    `home ${JSON.stringify(homeTab?.label)}`);
  ok("indicator geometry: selected tab's width minus the 2dp inset per side (min 24), aligned under the tab",
    !!ind && !!homeTab && Math.abs(ind.w - (homeTab.cell.w - 4)) <= 2 && ind.w >= 24
      && Math.abs(ind.x - (homeTab.cell.x + 2)) <= 2.5,
    `bar w ${ind?.w} x ${ind?.x?.toFixed(1)} tab x ${homeTab?.cell?.x?.toFixed(1)} w ${homeTab?.cell?.w}`);

  // REAL press + MOTION: sample the bar's translateX mid-flight, then
  // verify it settles under the pressed tab. A press can land mid-glide
  // despite the settle wait (the R8 probe's pressUntil note) — retry the
  // press+sample pair, contracting the OUTCOME (a translating bar).
  let motionOk = false, motionDetail = "no attempts";
  for (let attempt = 0; attempt < 3 && !motionOk; attempt++) {
    await pressCenterFast("demo-tabs-profile");
    const samples = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 1600) {
      samples.push(await indicatorXOf("demo-tabs", 3, T.primary));
      await pump(); await sleep(50);
    }
    const distinct = new Set(samples.map((v) => Math.round((v ?? 0) * 2) / 2));
    motionOk = distinct.size >= 2;
    motionDetail = `attempt ${attempt + 1}: samples ${samples.length} distinct ${distinct.size} [${[...distinct].slice(0, 6).join(", ")}]`;
  }
  ok("indicator MOTION: the bar translates on a spring after the press (≥2 sampled positions)",
    motionOk, motionDetail);
  const profTab = await tabInfo("demo-tabs-profile", "Profile");
  await okPoll("…and settles under Profile (left = tab origin + 2dp inset)",
    () => indicatorInfo("demo-tabs", 3, T.primary),
    (r) => !!r && !!profTab && Math.abs(r.x - (profTab.cell.x + 2)) <= 2.5 && Math.abs(r.w - (profTab.cell.w - 4)) <= 2,
    (r) => `bar x ${r?.x?.toFixed(1)} tab x ${profTab?.cell?.x?.toFixed(1)}`);
  await pressUntil("demo-tabs-profile", () => tabInfo("demo-tabs-profile", "Profile").then((r) => r?.label?.color === T.primary));
  ok("pressed label promoted (Profile primary, Home demoted)",
    (await tabInfo("demo-tabs-profile", "Profile")).label?.color === T.primary
      && (await tabInfo("demo-tabs-home", "Home")).label?.color === T.onSurfaceVariant);
  await pressUntil("demo-tabs-home", () => indicatorInfo("demo-tabs", 3, T.primary).then((r) =>
    !!r && !!homeTab && Math.abs(r.x - (homeTab.cell.x + 2)) <= 2.5));

  // Secondary via the variant switch: 48dp text-only row, ON-SURFACE
  // active label, 2dp full-width square indicator.
  await pressUntil("demo-tabs-variant-secondary", () => evalJs(`document.querySelector('[data-testid="demo-tabs-variant-status"]').textContent.includes("secondary")`));
  const secRow = await okPoll("secondary row: 48dp text-only",
    () => rectOf("demo-tabs-variant-tabs"),
    (r) => !!r && Math.abs(r.h - 48) <= 1.5, (r) => `h ${r?.h}`);
  const secInd = await okPoll("secondary indicator: 2dp, square corners, primary, FULL tab width",
    () => indicatorInfo("demo-tabs-variant-tabs", 2, T.primary),
    (r) => !!r && Math.abs(r.h - 2) <= 0.6 && r.topR === "0px/0px" && r.bottomR === "0px/0px",
    (r) => `h ${r?.h} topR ${r?.topR}`);
  const secTab = await tabInfo("demo-tabs-variant-tabs-overview", "Overview");
  ok("secondary active label = ON-SURFACE (the spec-forced change), title-small 14/500",
    secTab?.label?.color === T.onSurface && Math.abs(secTab.label.fontSize - 14) <= 0.5,
    JSON.stringify(secTab?.label));
  ok("secondary indicator spans the whole tab (no inset)",
    !!secInd && !!secTab && Math.abs(secInd.w - secTab.cell.w) <= 2 && Math.abs(secInd.x - secTab.cell.x) <= 2,
    `bar w ${secInd?.w} tab w ${secTab?.cell?.w}`);
  await pressUntil("demo-tabs-variant-primary", () => evalJs(`document.querySelector('[data-testid="demo-tabs-variant-status"]').textContent.includes("primary")`));

  // States row: badge slot + disabled gating.
  const badgeTab = await tabInfo("demo-tabs-states-badge", "Badge");
  ok("badge slot: the count rides its tab (3)",
    badgeTab?.badge === "3", JSON.stringify(badgeTab));
  const statesRowH = (await rectOf("demo-tabs-states")).h;
  ok("states row (stacked icon+label): 64dp", Math.abs(statesRowH - 64) <= 1.5, `h ${statesRowH}`);
  await pressCenter("demo-tabs-states-off");
  await pump(); await sleep(400);
  ok("disabled tab rejects the press (status keeps 'badge')",
    (await evalJs(`document.querySelector('[data-testid="demo-tabs-states-status"]').textContent.trim()`)) === "States: badge");
  const offTab = await tabInfo("demo-tabs-states-off", "Off");
  ok("disabled content dims to 0.38 (projection row: the INACTIVE rest colors at 0.38)",
    offTab?.label?.color === T.onSurfaceVariant38,
    `${offTab?.label?.color}`);
  await pressUntil("demo-tabs-states-plain", () => evalJs(`document.querySelector('[data-testid="demo-tabs-states-status"]').textContent.trim() === "States: plain"`));
  ok("enabled states-tab press lands (status 'plain', indicator moves)",
    (await evalJs(`document.querySelector('[data-testid="demo-tabs-states-status"]').textContent.trim()`)) === "States: plain");
}

/* ═════════════════ 3 — LIST ═════════════════ */
{
  // Back to home, then into the Lists category.
  await pressUntil("nav-home", () => evalJs(`!!document.querySelector('[data-testid="category-lists"]')`));
  await pressUntil("category-lists", () => evalJs(`!!document.querySelector('[data-testid="demo-listitem-alice"]')`));

  // Container: corner-large 16 rounding (List paints its own).
  const listR = await evalJs(`(() => {
    const row = document.querySelector('[data-testid="demo-listitem-alice"]');
    const list = row?.parentElement;
    if (!list) return JSON.stringify(null);
    const cs = getComputedStyle(list);
    return JSON.stringify({ r: cs.borderTopLeftRadius + "/" + cs.borderTopRightRadius, bg: cs.backgroundColor });
  })()`);
  const parsedList = JSON.parse(listR ?? "null");
  ok("List container: 16dp (corner-large) rounding over surface",
    !!parsedList && parsedList.r === "16px/16px" && parsedList.bg === T.surface,
    JSON.stringify(parsedList));

  // Two-line row: 72dp, body-large headline, body-medium supporting.
  const alice = await rectOf("demo-listitem-alice");
  ok("two-line row: 72dp",
    !!alice && Math.abs(alice.h - 72) <= 1.5, `h ${alice?.h}`);
  ok("row types: headline body-large 16/400 on-surface, supporting body-medium 14 on-surface-variant",
    Number.parseFloat(await textStyle("demo-listitem-alice", "Alice Johnson", "fontSize")) === 16
      && Number.parseFloat(await textStyle("demo-listitem-alice", "Alice Johnson", "fontWeight")) <= 420
      && (await textStyle("demo-listitem-alice", "Alice Johnson", "color")) === T.onSurface
      && Number.parseFloat(await textStyle("demo-listitem-alice", "Product designer", "fontSize")) === 14
      && (await textStyle("demo-listitem-alice", "Product designer", "color")) === T.onSurfaceVariant,
    `${await textStyle("demo-listitem-alice", "Alice Johnson", "color")} / ${await textStyle("demo-listitem-alice", "Product designer", "color")}`);

  // Selected row: secondary-container fill + on-secondary-container
  // content; a REAL press moves the fill.
  const selBg = await styleOf("demo-listitem-select-mail", "backgroundColor");
  ok("selected row: secondary-container fill",
    selBg === T.secondaryContainer, selBg);
  ok("selected content: on-secondary-container headline",
    (await textStyle("demo-listitem-select-mail", "Welcome aboard", "color")) === T.onSecondaryContainer,
    await textStyle("demo-listitem-select-mail", "Welcome aboard", "color"));
  await pressUntil("demo-listitem-select-alice", () => styleOf("demo-listitem-select-alice", "backgroundColor").then((bg) => bg === T.secondaryContainer));
  await mouseAway();
  ok("REAL press moves the selection fill to Alice; Mail rides the unselected rows (surface, headline back to on-surface, supporting to on-surface-variant)",
    (await styleOf("demo-listitem-select-alice", "backgroundColor")) === T.secondaryContainer
      && (await styleOf("demo-listitem-select-mail", "backgroundColor")) === T.surface
      && (await textStyle("demo-listitem-select-mail", "Welcome aboard", "color")) === T.onSurface
      && (await textStyle("demo-listitem-select-mail", "Re: design review notes", "color")) === T.onSurfaceVariant,
    `alice ${(await styleOf("demo-listitem-select-alice", "backgroundColor"))} mail ${(await styleOf("demo-listitem-select-mail", "backgroundColor"))} mailHeadline ${await textStyle("demo-listitem-select-mail", "Welcome aboard", "color")}`);
  await pressUntil("demo-listitem-select-mail", () => styleOf("demo-listitem-select-mail", "backgroundColor").then((bg) => bg === T.secondaryContainer));

  // Disabled row: content dims to on-surface @0.38.
  ok("disabled row: content on-surface @0.38 (no whole-row opacity)",
    (await textStyle("demo-listitem-disabled", "Frozen", "color")) === T.onSurface38,
    await textStyle("demo-listitem-disabled", "Frozen", "color"));

  // Three-line row: 88dp with label-small overline + trailing text.
  const over = await rectOf("demo-listitem-overline");
  ok("three-line row (overline + headline + supporting): 88dp",
    !!over && Math.abs(over.h - 88) <= 1.5, `h ${over?.h}`);
  ok("overline + trailing text: label-small 11/500 on-surface-variant",
    Number.parseFloat(await textStyle("demo-listitem-overline", "Over", "fontSize")) === 11
      && Number.parseFloat(await textStyle("demo-listitem-overline", "Over", "fontWeight")) <= 520
      && (await textStyle("demo-listitem-overline", "Over", "color")) === T.onSurfaceVariant
      && Number.parseFloat(await textStyle("demo-listitem-overline", "9:41", "fontSize")) === 11
      && (await textStyle("demo-listitem-overline", "9:41", "color")) === T.onSurfaceVariant,
    `${await textStyle("demo-listitem-overline", "Over", "color")}`);

  // Segmented: 56dp non-pressable rows separated by the 2dp gap.
  const segA = await rectOf("demo-seg-a");
  const segB = await rectOf("demo-seg-b");
  ok("segmented rows: 56dp each, 2dp rowGap between them",
    !!segA && !!segB && Math.abs(segA.h - 56) <= 1.5 && Math.abs(segB.h - 56) <= 1.5
      && Math.abs((segB.y - (segA.y + segA.h)) - 2) <= 1,
    `h ${segA?.h}/${segB?.h} gap ${(segB ? segB.y - (segA.y + segA.h) : -1)?.toFixed(1)}`);
}

console.log(`\nR9 PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
