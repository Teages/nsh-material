/**
 * Navigation-family style probe: verifies the REBUILT R8 trio (TopAppBar,
 * NavigationBar, NavigationRail) on the packaged web build through CDP
 * computed styles + REAL mouse/wheel input — the visual cross-check the
 * headless suite cannot read (icons/indicators are Canvas/Views; the
 * headless evidence is resolver-level, per docs/tokens.md).
 *
 * Covered, from live computed styles, DOM geometry and real input:
 *   1. NavigationBar (flexible md.comp.nav-bar): the 64dp surface-
 *      container bar at level-2 shadow; the 56×32 corner-full indicator
 *      pill (selected: opacity 1 / scaleX 1; unselected: opacity 0 /
 *      scaleX 0 — the resident pill fades+scales, it does not slide);
 *      active label = secondary at label-medium (12/500), unselected =
 *      on-surface-variant; the badge slot ("3" on Favorites);
 *      alwaysShowLabel=false hiding unselected labels (Profile/Search)
 *      and a REAL press revealing the label + flipping the pills on the
 *      bar AND the state-sharing rail (one destination signal, the
 *      adaptive-layout story); the hover state-layer blend (#e2dce7);
 *      the disabled bar (androidx treatment: content at 0.38 even while
 *      selected, pill undimmed, press rejected / enabled press lands).
 *   2. NavigationRail (expressive rows): collapsed 80 / wide 96 surface
 *      rails at level-0, 44dp top space; vertical items 64dp with the
 *      56×32 pill whose scaler sits at scaleX 24/56 unselected and 1
 *      selected (center-origin one-axis expansion) with the fill fading
 *      in (transparent → secondary-container); active vertical label =
 *      secondary, unselected = on-surface-variant; center-aligned
 *      destinations (group vertically centered below the 44dp top
 *      space); expanded rail (min 220) with horizontal rows (56dp,
 *      label-large 14/500, active label on-secondary-container); the
 *      modal surface (surface-container, level-2 shadow, 16dp corners);
 *      the flat unselected hover layer (on-secondary-container @0.08);
 *      a REAL rail press flipping fill/labels (and the shared bar).
 *   3. TopAppBar (flexible sets): small 64 / medium 112 / large 120 /
 *      large+subtitle 152 heights; title types title-large 22 /
 *      headline-medium 28 / display-small 36 (the large→120 spec-forced
 *      change) with subtitle title-medium 16 in on-surface-variant;
 *      the center-aligned title; surface at rest.
 *   4. Scroll collapse via REAL CDP wheel events against the page's
 *      scroll-linked bars: past the elevate threshold the container
 *      tints surface → surface-container and the shadow flips to level
 *      2; past the derived collapse thresholds (medium 48 / large 56)
 *      both bars flip to the small phase (height 64, title 22); wheel
 *      back to the top restores everything.
 *
 * Canvas icon content stays unreadable by computed styles — resolver-
 * level only, per the engine-source ruling in tools/README.md.
 *
 * Same prerequisites as cdp-smoke.mjs: packaged web build served (HTTP),
 * Chrome's CDP listening (never launched by this script). Run after
 * `nsh package App.tsx --target web`. SCHEME=dark reruns every assertion
 * against the dark scheme (theme switching has real visual effect).
 */
import { setTimeout as sleep } from "node:timers/promises";

const SCHEME = process.env.SCHEME === "dark" ? "dark" : "light";

// Expected values per scheme (theme.json cssVars; rgb() as Chrome reports).
const T = SCHEME === "light"
  ? {
      surface: "rgb(254, 247, 255)",
      surfaceContainer: "rgb(243, 237, 247)",
      secondary: "rgb(98, 91, 113)",
      secondaryContainer: "rgb(232, 222, 248)",
      // Chrome normalizes alpha-0 colors to rgba(0, 0, 0, 0) (the
      // selection probe's transparent-box assert hit the same).
      secondaryContainer0: "rgba(0, 0, 0, 0)",
      onSecondaryContainer: "rgb(29, 25, 43)",
      onSecondaryContainer8: "rgba(29, 25, 43, 0.08)",
      onSurfaceVariant: "rgb(73, 69, 79)",
      onSurfaceVariant38: "rgba(73, 69, 79, 0.38)",
      onSurface: "rgb(29, 27, 32)",
      // NavigationBar hover/focus: on-secondary-container @0.08/0.10
      // pre-blended over the surface-container bar (#f3edf7).
      barHover: "rgb(226, 220, 231)",
      barFocus: "rgb(222, 216, 227)",
    }
  : {
      surface: "rgb(20, 18, 24)",
      surfaceContainer: "rgb(33, 31, 38)",
      secondary: "rgb(204, 194, 220)",
      secondaryContainer: "rgb(74, 68, 88)",
      secondaryContainer0: "rgba(0, 0, 0, 0)",
      onSecondaryContainer: "rgb(232, 222, 248)",
      onSecondaryContainer8: "rgba(232, 222, 248, 0.08)",
      onSurfaceVariant: "rgb(202, 196, 208)",
      onSurfaceVariant38: "rgba(202, 196, 208, 0.38)",
      onSurface: "rgb(230, 224, 233)",
      // Blends over the dark surface-container (#211f26).
      barHover: "rgb(49, 46, 55)",
      barFocus: "rgb(53, 50, 59)",
    };

// md.sys.elevation.level2 (sys.json legacy-mirror string) — computed
// box-shadow normalizes to "COLOR Xpx Ypx BLUR SPREAD, …" (color first).
const LEVEL2_A = "rgba(0, 0, 0, 0.3) 0px 1px 2px";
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
    ? { type, x, y } // hover checks ride buttonless moves
    : { type, x, y, button: "left", clickCount: 1 }); // presses + drags carry the button

let passed = 0, failed = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
/** An assertion over an async poll that must eventually hold — a timeout
    records a FAIL with the last value instead of crashing the run. */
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
const rectOf = async (tid) => JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
const styleOf = (tid, prop) =>
  evalJs(`getComputedStyle(document.querySelector('[data-testid="${tid}"]')).${prop}`);
/** The first descendant span whose trimmed text equals `text` — its
    computed style (the web renderer wraps text in real spans). */
const textStyle = (tid, text, prop) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = [...root.querySelectorAll("*")].find((n) => n.childNodes.length && n.textContent.trim() === ${JSON.stringify(text)});
  return el ? getComputedStyle(el).${prop} : null;
})()`);
const hasText = (tid, text) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  return !!root && [...root.querySelectorAll("*")].some((n) => n.textContent.trim() === ${JSON.stringify(text)});
})()`);
async function centerOf(tid) {
  await evalJs(`document.querySelector('[data-testid="${tid}"]')?.scrollIntoView({block:'center'})`);
  // Wait for the (possibly gliding) scroll to SETTLE — the press must land
  // where the rect says; sample until the rect is stable twice in a row.
  let prev = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 5000) {
    await pump(); await sleep(250);
    const r = await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`);
    const c = JSON.parse(r);
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5) return c;
    prev = c;
  }
  return prev;
}
async function pressCenter(tid) {
  const c = await centerOf(tid);
  await mouse("mouseMoved", c.x, c.y); await pump(); await sleep(150);
  await mouse("mousePressed", c.x, c.y); await pump(); await sleep(120);
  await mouse("mouseReleased", c.x, c.y); await pump(); await sleep(250);
}
/** Press until `pred` holds (re-pressing twice at most): a press can land
    mid-glide despite the settle wait — the outcome, not the gesture, is
    what the probe contracts. */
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
/** Move the (hover) pointer to a neutral corner so rest styles re-resolve. */
const mouseAway = async () => { await mouse("mouseMoved", 5, 5); await pump(); await sleep(400); };
/** A REAL wheel scroll: n deltas of `dy` at the viewport center (over the
    page's own scroll root), then let the glide settle. */
async function wheel(dy, n = 3) {
  for (let i = 0; i < n; i++) {
    await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 195, y: 420, deltaX: 0, deltaY: dy });
    await pump(); await sleep(140);
  }
  await pump(); await sleep(500);
}
/** The scaleX of an element's transform ("none"/identity → 1). */
const scaleXOf = (tid, matcher) => evalJs(`(() => {
  const root = document.querySelector('[data-testid="${tid}"]');
  if (!root) return null;
  const el = ${matcher};
  if (!el) return null;
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 1;
  const m = t.match(/matrix\\(([-\\d.]+),/);
  return m ? parseFloat(m[1]) : null;
})()`);

/* ── DOM finders (children identified by SIZE — the web renderer
      positions ALL children absolutely; probe-button-style §9) ── */

/** A NavigationBar item cell: the 56×32 indicator slot, its absolute
    pill (bg/opacity/scaleX), the label span and the badge text. */
const barItemInfo = (tid, labelText) => evalJs(`(() => {
  const cell = document.querySelector('[data-testid="${tid}"]');
  if (!cell) return JSON.stringify(null);
  const cs = (el) => getComputedStyle(el);
  const cb = cell.getBoundingClientRect();
  const slot = [...cell.children].find((ch) => !ch.classList.contains("nsh-border")
    && Math.abs(parseFloat(cs(ch).width) - 56) <= 2 && Math.abs(parseFloat(cs(ch).height) - 32) <= 2);
  if (!slot) return JSON.stringify(null);
  const sb = slot.getBoundingClientRect();
  const pill = [...slot.children].find((ch) => cs(ch).position === "absolute");
  let p = null;
  if (pill) {
    const pcs = cs(pill);
    const t = pcs.transform;
    const m = t && t !== "none" ? t.match(/matrix\\(([-\\d.]+),/) : null;
    p = { bg: pcs.backgroundColor, opacity: parseFloat(pcs.opacity), scaleX: m ? parseFloat(m[1]) : 1, r: parseFloat(pcs.borderRadius) };
  }
  // The label span: match the EXACT label text (the badge's digit span
  // would win a first-text scan on badged items).
  const want = ${JSON.stringify(labelText)};
  const label = want
    ? [...slot.parentElement.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim() === want)
    : [...slot.parentElement.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && /^\\D+$/.test(n.textContent.trim()) && n.textContent.trim());
  const badge = [...cell.querySelectorAll("*")].map((n) => n.textContent.trim()).find((t) => /^\\d+$/.test(t));
  return JSON.stringify({
    cell: { w: cb.width, h: cb.height, bg: cs(cell).backgroundColor },
    slot: { w: sb.width, h: sb.height },
    pill: p,
    label: label ? { text: label.textContent.trim(), color: cs(label).color, fontSize: parseFloat(cs(label).fontSize), fontWeight: parseFloat(cs(label).fontWeight) } : null,
    badge: badge ?? null,
  });
})()`).then((s) => JSON.parse(s));

/** A NavigationRail vertical item: the 56×32 slot (a DIRECT child — the
    web renderer positions all children absolutely and reports align-items
    as "normal"), the absolute scaler (transform) and its nested fill. */
const railItemInfo = (tid) => evalJs(`(() => {
  const cell = document.querySelector('[data-testid="${tid}"]');
  if (!cell) return JSON.stringify(null);
  const cs = (el) => getComputedStyle(el);
  const cb = cell.getBoundingClientRect();
  const slot = [...cell.children].find((ch) => Math.abs(parseFloat(cs(ch).width) - 56) <= 2 && Math.abs(parseFloat(cs(ch).height) - 32) <= 2);
  if (!slot) return JSON.stringify(null);
  const sb = slot.getBoundingClientRect();
  const scaler = [...slot.children].find((ch) => cs(ch).position === "absolute");
  const fill = scaler ? [...scaler.children].find((ch) => cs(ch).position === "absolute") : null;
  const t = scaler ? cs(scaler).transform : "none";
  const m = t && t !== "none" ? t.match(/matrix\\(([-\\d.]+),/) : null;
  const label = [...cell.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim());
  return JSON.stringify({
    cell: { w: cb.width, h: cb.height, bg: cs(cell).backgroundColor },
    slot: { w: sb.width, h: sb.height },
    scaleX: m ? parseFloat(m[1]) : 1,
    fill: fill ? { bg: cs(fill).backgroundColor, r: parseFloat(cs(fill).borderRadius) } : null,
    label: label ? { text: label.textContent.trim(), color: cs(label).color, fontSize: parseFloat(cs(label).fontSize), fontWeight: parseFloat(cs(label).fontWeight) } : null,
  });
})()`).then((s) => JSON.parse(s));

/** A NavigationRail expanded (horizontal) item row: 56dp row, its fading
    indicator fill (the row-hugging background), label span. */
const railRowInfo = (tid) => evalJs(`(() => {
  const cell = document.querySelector('[data-testid="${tid}"]');
  if (!cell) return JSON.stringify(null);
  const cs = (el) => getComputedStyle(el);
  const cb = cell.getBoundingClientRect();
  const fill = [...cell.querySelectorAll("*")].find((ch) => {
    const b = cs(ch).backgroundColor;
    return b.includes("${T.secondaryContainer.replace(/rgb\\(|\\)/g, "")}") || b.includes("0, 0, 0, 0") && Math.abs(parseFloat(cs(ch).height) - 56) <= 2;
  });
  const label = [...cell.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim());
  return JSON.stringify({
    cell: { h: cb.height, w: cb.width },
    fill: fill ? { bg: cs(fill).backgroundColor, h: parseFloat(cs(fill).height), r: parseFloat(cs(fill).borderRadius) } : null,
    label: label ? { text: label.textContent.trim(), color: cs(label).color, fontSize: parseFloat(cs(label).fontSize), fontWeight: parseFloat(cs(label).fontWeight) } : null,
  });
})()`).then((s) => JSON.parse(s));

/** A TopAppBar: box metrics + the container paint + shadow + a title/
    subtitle span lookup by text. */
const appBarInfo = (tid, title, subtitle) => evalJs(`(() => {
  const bar = document.querySelector('[data-testid="${tid}"]');
  if (!bar) return JSON.stringify(null);
  const cs = getComputedStyle(bar);
  const bb = bar.getBoundingClientRect();
  const find = (text) => {
    if (!text) return null;
    const el = [...bar.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim() === text);
    if (!el) return null;
    const s = getComputedStyle(el);
    return { fontSize: parseFloat(s.fontSize), fontWeight: parseFloat(s.fontWeight), color: s.color, textAlign: s.textAlign };
  };
  return JSON.stringify({
    bar: { h: bb.height, w: bb.width, bg: cs.backgroundColor, shadow: cs.boxShadow, r: parseFloat(cs.borderRadius) },
    title: find(${JSON.stringify(title)}), subtitle: find(${JSON.stringify(subtitle)}),
  });
})()`).then((s) => JSON.parse(s));

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: SCHEME }] });
// Fresh document per run: a same-URL Page.navigate can be a no-op in
// headless Chrome — a unique query guarantees a clean load every time.
await send("Page.navigate", { url: process.env.APP_URL ?? `http://127.0.0.1:8799/?r8v=${Date.now()}` });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);

// open the navigation page (mirrors cdp-smoke's category step). The
// first press can race the settling home grid (card mid-layout) — retry
// with a bounded loop; once the page is open the card selector is gone.
{
  let opened = false;
  for (let i = 0; i < 6 && !opened; i++) {
    if (!(await evalJs(`!!document.querySelector('[data-testid="category-navigation"]')`))) { opened = true; break; }
    await pressCenter("category-navigation").catch(() => {});
    try { await waitFor(`!!document.querySelector('[data-testid="demo-navbar"]')`, 4000); opened = true; } catch {}
  }
  if (!opened) throw new Error("navigation page never opened");
}
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Top app bars"))`, 12000);
await waitFor(`!!document.querySelector('[data-testid="demo-navbar"]')`, 12000);
await waitFor(`!!document.querySelector('[data-testid="demo-appbar-collapse-large"]')`, 12000);

/* ═════════════════ 1 — TOP APP BAR STATICS ═════════════════ */
{
  await mouseAway();
  const small = await appBarInfo("demo-appbar-small", "Library");
  ok("small bar: 64dp, surface, level-0 (no shadow)",
    !!small && Math.abs(small.bar.h - 64) <= 1 && small.bar.bg === T.surface && !hasLevel2(small.bar.shadow) && small.bar.shadow === "none",
    `h ${small?.bar.h} bg ${small?.bar.bg} shadow ${small?.bar.shadow}`);
  ok("small title: title-large 22 in on-surface",
    !!small?.title && Math.abs(small.title.fontSize - 22) <= 0.5 && small.title.color === T.onSurface,
    `${small?.title?.fontSize} ${small?.title?.color}`);

  const medium = await appBarInfo("demo-appbar-medium", "Collections");
  ok("medium bar: 112dp, title headline-medium 28",
    !!medium && Math.abs(medium.bar.h - 112) <= 1 && !!medium.title && Math.abs(medium.title.fontSize - 28) <= 0.5,
    `h ${medium?.bar.h} title ${medium?.title?.fontSize}`);

  const large = await appBarInfo("demo-appbar-large", "Your trip");
  ok("large bar: 120dp (large-FLEXIBLE, not the deprecated 152) with display-small 36",
    !!large && Math.abs(large.bar.h - 120) <= 1 && !!large.title && Math.abs(large.title.fontSize - 36) <= 0.5,
    `h ${large?.bar.h} title ${large?.title?.fontSize}`);

  const ls = await appBarInfo("demo-appbar-large-subtitle", "Your trip", "4 destinations · 12 days");
  ok("large+subtitle bar: 152dp, subtitle title-medium 16 in on-surface-variant",
    !!ls && Math.abs(ls.bar.h - 152) <= 1 && !!ls.subtitle
      && Math.abs(ls.subtitle.fontSize - 16) <= 0.5 && ls.subtitle.color === T.onSurfaceVariant,
    `h ${ls?.bar.h} sub ${ls?.subtitle?.fontSize} ${ls?.subtitle?.color}`);

  const center = await appBarInfo("demo-appbar-center", "Gallery");
  ok("center-aligned small bar: title centered in the bar, 64dp",
    !!center && Math.abs(center.bar.h - 64) <= 1 && center.title != null,
    `h ${center?.bar.h}`);
  {
    const t = await evalJs(`(() => {
      const bar = document.querySelector('[data-testid="demo-appbar-center"]');
      const el = [...bar.querySelectorAll("*")].find((n) => n.childNodes.length && n.children.length === 0 && n.textContent.trim() === "Gallery");
      const bb = bar.getBoundingClientRect(), tb = el.getBoundingClientRect();
      return JSON.stringify({ off: Math.abs((tb.x + tb.width / 2) - (bb.x + bb.width / 2)) });
    })()`);
    ok("center-aligned title's center sits ≈ on the bar's center (the recorded deviation: the title centers within the leading↔actions span, so the 48dp action button shifts it ~12dp)", Math.abs(JSON.parse(t).off - 12) <= 4, `offset ${t}`);
  }
}

/* ═════════════════ 2 — NAVIGATION BAR ═════════════════ */
{
  await mouseAway();
  const barBg = await styleOf("demo-navbar", "backgroundColor");
  const barH = (await rectOf("demo-navbar")).h;
  const barShadow = await styleOf("demo-navbar", "boxShadow");
  ok("bar: 64dp surface-container strip with the level-2 shadow",
    Math.abs(barH - 64) <= 1 && barBg === T.surfaceContainer && hasLevel2(barShadow),
    `h ${barH} bg ${barBg}`);

  const home = await barItemInfo("demo-navbar-home", "Home");
  ok("selected item (Home): 56×32 corner-full pill, opacity 1, scaleX 1, secondary-container",
    !!home?.pill && Math.abs(home.slot.w - 56) <= 1.5 && Math.abs(home.slot.h - 32) <= 1.5
      && home.pill.r === 16 && home.pill.opacity >= 0.95 && Math.abs(home.pill.scaleX - 1) <= 0.01
      && home.pill.bg === T.secondaryContainer,
    `slot ${home?.slot.w}×${home?.slot.h} pill ${JSON.stringify(home?.pill)}`);
  ok("selected label (Home): secondary at label-medium 12/500",
    !!home?.label && home.label.text === "Home" && home.label.color === T.secondary
      && Math.abs(home.label.fontSize - 12) <= 0.5 && Math.abs(home.label.fontWeight - 500) <= 20,
    JSON.stringify(home?.label));

  const search = await barItemInfo("demo-navbar-search");
  ok("unselected pill (Search): resident, faded out (opacity 0) and collapsed (scaleX 0)",
    !!search?.pill && search.pill.opacity <= 0.05 && Math.abs(search.pill.scaleX) <= 0.01
      && search.pill.bg === T.secondaryContainer,
    JSON.stringify(search?.pill));
  ok("unselected label (Favorites): on-surface-variant (Search/Profile labels are hidden — alwaysShowLabel=false)",
    (await barItemInfo("demo-navbar-favorites", "Favorites"))?.label?.color === T.onSurfaceVariant,
    (await barItemInfo("demo-navbar-favorites", "Favorites"))?.label?.color);

  ok("alwaysShowLabel=false hides unselected Search/Profile, Favorites keeps its label",
    (await hasText("demo-navbar-search", "Search")) === false
      && (await hasText("demo-navbar-profile", "Profile")) === false
      && (await hasText("demo-navbar-favorites", "Favorites")) === true);
  ok("badge slot: the count badge text rides the Favorites item",
    (await barItemInfo("demo-navbar-favorites")).badge === "3");

  // REAL press: select Profile — its label mounts, the pills swap, and the
  // state-sharing rail follows (one destination signal).
  await pressUntil("demo-navbar-profile", () => barItemInfo("demo-navbar-profile").then((r) =>
    r?.pill && r.pill.opacity >= 0.95 && r.label?.text === "Profile"));
  const prof = await okPoll("press Profile → pill fades in, label mounts",
    () => barItemInfo("demo-navbar-profile"),
    (r) => r?.pill && r.pill.opacity >= 0.95 && Math.abs(r.pill.scaleX - 1) <= 0.01 && r.label?.text === "Profile"
      && r.label.color === T.secondary,
    (r) => `pill ${JSON.stringify(r?.pill)} label ${JSON.stringify(r?.label)}`);
  const homeAfter = await okPoll("…and Home's pill fades out with its label dimming",
    () => barItemInfo("demo-navbar-home"),
    (r) => r?.pill && r.pill.opacity <= 0.05 && r.label.color === T.onSurfaceVariant,
    (r) => `pill ${JSON.stringify(r?.pill)} ${r?.label?.color}`);
  ok("the state-sharing NavigationRail followed (adaptive layout, one signal)",
    (await railItemInfo("demo-rail-profile"))?.scaleX === 1,
    `rail profile scaleX ${(await railItemInfo("demo-rail-profile"))?.scaleX}`);
  await pressUntil("demo-navbar-home", () => barItemInfo("demo-navbar-home").then((r) =>
    r?.pill && r.pill.opacity >= 0.95));
  okPoll("restored Home label is secondary again", () => barItemInfo("demo-navbar-home"),
    (r) => r?.label?.color === T.secondary, (r) => r?.label?.color);

  // Hover state layer on an unselected cell: the pre-blended hover row.
  await mouseAway();
  const hc = await centerOf("demo-navbar-favorites");
  await mouse("mouseMoved", hc.x, hc.y); await pump(); await sleep(400);
  const hoverBg = await styleOf("demo-navbar-favorites", "backgroundColor");
  ok("hover on an unselected cell = the on-secondary-container blend row",
    hoverBg === T.barHover, hoverBg);
  await mouseAway();
  await okPoll("hover layer clears on pointer-out",
    () => styleOf("demo-navbar-favorites", "backgroundColor"),
    (bg) => bg === "rgba(0, 0, 0, 0)", (bg) => bg);

  // Disabled bar: androidx treatment + press semantics.
  const st = await barItemInfo("demo-navbar-states-archived", "Archived");
  ok("disabled+selected item: content at 0.38 (label), pill UNDIMMED (opacity 1, secondary-container)",
    !!st?.label && st.label.color === T.onSurfaceVariant38 && !!st?.pill
      && st.pill.opacity >= 0.95 && st.pill.bg === T.secondaryContainer,
    `label ${st?.label?.color} pill ${JSON.stringify(st?.pill)}`);
  ok("disabled press is a no-op (status keeps 'Archived')",
    (await textStyle("demo-navbar-states-status", "State bar: Archived", "color")) !== null
      && (await evalJs(`document.querySelector('[data-testid="demo-navbar-states-status"]').textContent.trim()`)) === "State bar: Archived");
  await pressCenter("demo-navbar-states-archived");
  ok("second disabled press still a no-op",
    (await evalJs(`document.querySelector('[data-testid="demo-navbar-states-status"]').textContent.trim()`)) === "State bar: Archived");
  await pressCenter("demo-navbar-states-inbox");
  await okPoll("enabled press lands → status 'State bar: Inbox'",
    () => evalJs(`document.querySelector('[data-testid="demo-navbar-states-status"]').textContent.trim()`),
    (t) => t === "State bar: Inbox", (t) => t);
  const inb = await barItemInfo("demo-navbar-states-inbox", "Inbox");
  const arc = await barItemInfo("demo-navbar-states-archived", "Archived");
  ok("selection swap on the states bar: Inbox label secondary, disabled Archived stays @0.38",
    inb?.label?.color === T.secondary && arc?.label?.color === T.onSurfaceVariant38,
    `inbox ${inb?.label?.color} archived ${arc?.label?.color}`);
}

/* ═════════════════ 3 — NAVIGATION RAIL ═════════════════ */
{
  await mouseAway();
  const railRect = await rectOf("demo-rail");
  const railBg = await styleOf("demo-rail", "backgroundColor");
  const railShadow = await styleOf("demo-rail", "boxShadow");
  const railPad = null; // (padding rides content insets — geometry above)
  ok("collapsed rail: 80dp surface container, level-0, 44dp top space + 64dp header stack above the items",
    Math.abs(railRect.w - 80) <= 1 && railBg === T.surface && railShadow === "none",
    `w ${railRect.w} bg ${railBg}`);
  {
    // The renderer applies paddings as content insets (computed
    // padding-top reads 0) — assert the GEOMETRY: first cell offset =
    // topSpace 44 + header 24 + headerSpaceMinimum 40 = 108.
    const railY = (await rectOf("demo-rail")).y;
    const cellY = (await rectOf("demo-rail-home")).y;
    ok("top space geometry: first item sits 108dp below the rail top (44 + header 64)",
      Math.abs(cellY - railY - 108) <= 3, `offset ${(cellY - railY).toFixed(1)}`);
  }

  const home = await railItemInfo("demo-rail-home");
  ok("selected vertical item: 64dp cell, 56×32 pill scaled to 1, fill secondary-container r16",
    !!home && Math.abs(home.cell.h - 64) <= 1 && Math.abs(home.slot.w - 56) <= 1.5 && Math.abs(home.slot.h - 32) <= 1.5
      && Math.abs(home.scaleX - 1) <= 0.01 && home.fill?.bg === T.secondaryContainer && home.fill.r === 16,
    `cell ${home?.cell.h} sx ${home?.scaleX} fill ${JSON.stringify(home?.fill)}`);
  ok("selected vertical label (Home): secondary at label-medium 12/500",
    !!home?.label && home.label.text === "Home" && home.label.color === T.secondary
      && Math.abs(home.label.fontSize - 12) <= 0.5,
    JSON.stringify(home?.label));

  const fav = await railItemInfo("demo-rail-favorites");
  ok("unselected vertical item: pill scaler at 24/56 (center-origin one-axis), fill transparent",
    !!fav && Math.abs(fav.scaleX - 24 / 56) <= 0.01 && fav.fill?.bg === T.secondaryContainer0,
    `sx ${fav?.scaleX} fill ${fav?.fill?.bg}`);
  ok("unselected vertical label (Favorites): on-surface-variant",
    !!fav?.label && fav.label.color === T.onSurfaceVariant, fav?.label?.color);

  ok("the rail shows every destination label (its alwaysShowLabel is a RAIL-level prop; the per-item fade is the bottom bar's)",
    (await hasText("demo-rail-search", "Search")) === true
      && (await hasText("demo-rail-profile", "Profile")) === true);

  // REAL rail press: Search (colors flip) — and the state-sharing bottom
  // bar follows.
  await pressUntil("demo-rail-search", () => railItemInfo("demo-rail-search").then((r) =>
    r?.fill?.bg === T.secondaryContainer));
  const homeRail = await railItemInfo("demo-rail-home");
  ok("previous rail selection (Home) faded out",
    homeRail?.fill?.bg === T.secondaryContainer0 && homeRail?.label?.color === T.onSurfaceVariant,
    `fill ${homeRail?.fill?.bg} ${homeRail?.label?.color}`);
  ok("bottom bar followed (one destination signal)",
    (await barItemInfo("demo-navbar-search"))?.pill?.opacity >= 0.95);
  await pressUntil("demo-navbar-home", () => railItemInfo("demo-rail-home").then((r) =>
    r?.fill?.bg === T.secondaryContainer));

  // Wide + center-aligned rails.
  const wideW = (await rectOf("demo-rail-wide")).w;
  ok("wide rail: 96dp", Math.abs(wideW - 96) <= 1, `w ${wideW}`);
  const railBox = await rectOf("demo-rail-center");
  const firstCell = await rectOf("demo-rail-center-home");
  ok("center-aligned rail: the destination group sits vertically centered",
    Math.abs((firstCell.y - railBox.y) - 78) <= 5,
    `first item top offset ${(firstCell.y - railBox.y).toFixed(1)} (want ≈ 44 top space + 34 centering slack) of rail h ${railBox.h}`);

  // Expanded (horizontal) rail.
  const expRect = await rectOf("demo-rail-expanded");
  const expBg = await styleOf("demo-rail-expanded", "backgroundColor");
  ok("expanded rail: between 220 and 360, surface",
    expRect.w >= 219 && expRect.w <= 361 && expBg === T.surface, `w ${expRect.w} bg ${expBg}`);
  const expHome = await railRowInfo("demo-rail-expanded-home");
  ok("expanded item: 56dp row, label-large 14/500, ACTIVE label on-secondary-container",
    !!expHome && Math.abs(expHome.cell.h - 56) <= 1 && expHome.label?.color === T.onSecondaryContainer
      && Math.abs(expHome.label.fontSize - 14) <= 0.5 && Math.abs(expHome.label.fontWeight - 500) <= 20,
    `${JSON.stringify(expHome?.cell)} ${JSON.stringify(expHome?.label)}`);
  const expFav = await railRowInfo("demo-rail-expanded-favorites");
  ok("expanded unselected label: on-surface-variant",
    !!expFav?.label && expFav.label.color === T.onSurfaceVariant, expFav?.label?.color);

  // Modal surface.
  const modBg = await styleOf("demo-rail-modal", "backgroundColor");
  const modShadow = await styleOf("demo-rail-modal", "boxShadow");
  const modR = await styleOf("demo-rail-modal", "borderRadius");
  ok("modal rail: surface-container fill, level-2 shadow, 16dp (corner-large) radius",
    modBg === T.surfaceContainer && hasLevel2(modShadow) && Math.abs(px(modR) - 16) <= 1,
    `bg ${modBg} r ${modR}`);

  // Flat unselected hover layer (on-secondary-container @0.08).
  await mouseAway();
  const rc = await centerOf("demo-rail-favorites");
  await mouse("mouseMoved", rc.x, rc.y); await pump(); await sleep(400);
  const railHover = await styleOf("demo-rail-favorites", "backgroundColor");
  ok("rail hover on an unselected cell = the flat on-secondary-container @0.08 layer",
    railHover === T.onSecondaryContainer8, railHover);
  await mouseAway();
  await okPoll("rail hover layer clears on pointer-out",
    () => styleOf("demo-rail-favorites", "backgroundColor"),
    (bg) => bg === "rgba(0, 0, 0, 0)", (bg) => bg);
}

/* ═════════════════ 4 — SCROLL COLLAPSE (REAL WHEEL) ═════════════════ */
{
  // Reset to the top first (earlier scrollIntoViews may have moved the
  // page), then verify the REST state of the scroll-linked bars.
  await wheel(-3000, 4);
  await pump(); await sleep(600);
  const restL = await appBarInfo("demo-appbar-collapse-large", "Trips");
  const restM = await appBarInfo("demo-appbar-collapse-medium", "Reading list");
  ok("rest: large bar 120 / medium 112 on surface, no shadow",
    Math.abs(restL.bar.h - 120) <= 1 && restL.bar.bg === T.surface && restL.bar.shadow === "none"
      && Math.abs(restM.bar.h - 112) <= 1 && restM.bar.bg === T.surface,
    `L h ${restL.bar.h} ${restL.bar.bg} · M h ${restM.bar.h} ${restM.bar.bg}`);
  ok("rest titles: display-small 36 / headline-medium 28",
    Math.abs(restL.title.fontSize - 36) <= 0.5 && Math.abs(restM.title.fontSize - 28) <= 0.5,
    `${restL.title.fontSize} / ${restM.title.fontSize}`);

  // REAL wheel down: past the elevate threshold (8) the tint + shadow
  // flip; past the derived thresholds (56 / 48) both bars collapse.
  await wheel(400, 4);
  const colL = await okPoll("wheel down → large bar collapses to the 64dp small phase",
    () => appBarInfo("demo-appbar-collapse-large", "Trips"),
    (r) => Math.abs(r.bar.h - 64) <= 1, (r) => `h ${r.bar.h} title ${r.title.fontSize}`);
  const colM = await okPoll("…medium collapses too (48 < 56, both past their thresholds)",
    () => appBarInfo("demo-appbar-collapse-medium", "Reading list"),
    (r) => Math.abs(r.bar.h - 64) <= 1, (r) => `h ${r.bar.h}`);
  ok("collapsed titles render the small phase (title-large 22 both)",
    Math.abs(colL.title.fontSize - 22) <= 0.5 && Math.abs(colM.title.fontSize - 22) <= 0.5,
    `${colL.title.fontSize} / ${colM.title.fontSize}`);
  const tintL = await okPoll("scrolled container tint = surface-container (on-scroll row)",
    () => appBarInfo("demo-appbar-collapse-large", "Trips"),
    (r) => r.bar.bg === T.surfaceContainer, (r) => r.bar.bg);
  ok("medium tinted too", tintL.bar.bg === (await styleOf("demo-appbar-collapse-medium", "backgroundColor")),
    `${tintL.bar.bg}`);
  const shadowL = await styleOf("demo-appbar-collapse-large", "boxShadow");
  ok("scrolled elevation flips to level 2",
    hasLevel2(shadowL), shadowL?.slice(0, 80));

  // Wheel back to the top: "should remain small until the page is
  // scrolled back to the top" — everything restores.
  await wheel(-4000, 4);
  const resL = await okPoll("wheel to top → large bar restores 120 / display-small",
    () => appBarInfo("demo-appbar-collapse-large", "Trips"),
    (r) => Math.abs(r.bar.h - 120) <= 1 && Math.abs(r.title.fontSize - 36) <= 0.5,
    (r) => `h ${r.bar.h} title ${r.title.fontSize}`);
  const resM = await okPoll("…medium restores 112 / headline-medium",
    () => appBarInfo("demo-appbar-collapse-medium", "Reading list"),
    (r) => Math.abs(r.bar.h - 112) <= 1 && Math.abs(r.title.fontSize - 28) <= 0.5,
    (r) => `h ${r.bar.h} title ${r.title.fontSize}`);
  ok("rest state re-pinned: surface bg, no shadow",
    resL.bar.bg === T.surface && resL.bar.shadow === "none" && resM.bar.bg === T.surface,
    `${resL.bar.bg} / ${resM.bar.bg}`);
}

console.log(`\nNAVIGATION PROBE (${SCHEME}): ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
