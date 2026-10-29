/**
 * Press-morph probe: verifies the lg Button's pressed corner morph
 * (rounded-md-lg → full pill) animates on the packaged web build.
 *
 * Samples `border-radius` at ~25ms intervals during a held CDP mouse press
 * and after release; intermediate values (e.g. 16 → 7957 → 9999) prove the
 * `transition-all duration-150` interpolation. Requires the same setup as
 * `cdp-smoke.mjs` (packaged web build on :8799, Chrome CDP on :9222).
 *
 * Verified 2026-10-28 (after the 9999px → half-height fix): hold samples
 * pass through intermediate radii between 16 and 48px (e.g. 16 → 27 → 38 →
 * 46 → 48) — a visible morph. The earlier 9999px target interpolated
 * numerically but the renderer clamps at draw to half the box, so the
 * corner read as full ~0.3% into the transition (an instant jump).
 */
import { setTimeout as sleep } from "node:timers/promises";
const tpls = await fetch("http://127.0.0.1:9222/json/list").then((r) => r.json());
const ws = new WebSocket(tpls.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { const mid = ++id; pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params })); });
const pump = async () => { try { await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 10, height: 10, scale: 1 } }); } catch {} };
const evalJs = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || "").slice(0, 200)); return r.result?.result?.value; };
async function waitFor(cond, timeout = 15000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { if (await evalJs(cond)) return; await pump(); await sleep(300); } throw new Error("timeout"); }

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8799/" });
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Component gallery"))`, 20000);
// buttons page
await evalJs(`document.querySelector('[data-testid="category-buttons"]')?.scrollIntoView({block:'center'})`);
await pump(); await sleep(300);
let c = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="category-buttons"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`));
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: "left", clickCount: 1 }); await pump();
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", clickCount: 1 }); await pump();
await sleep(600);
await waitFor(`[...document.querySelectorAll(".nsh-run")].some(x => x.textContent.includes("Common buttons"))`, 12000);
await evalJs(`document.querySelector('[data-testid="demo-button-size-lg"]')?.scrollIntoView({block:'center'})`);
await pump(); await sleep(400);

const tid = "demo-button-size-lg";
c = JSON.parse(await evalJs(`(() => { const b = document.querySelector('[data-testid="${tid}"]').getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width/2, y: Math.min(b.y + b.height/2, innerHeight - 2) }); })()`));
const radius = () => evalJs(`getComputedStyle(document.querySelector('[data-testid="${tid}"]')).borderRadius`);
const states = () => evalJs(`document.querySelector('[data-testid="${tid}"]')._states`);
console.log("click coords:", c, "| idle radius:", await radius());
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: "left", clickCount: 1 });
const hold = [];
for (let i = 0; i < 22; i++) { await pump(); await sleep(10); hold.push(await radius()); }
console.log("held states:", await states(), "| HOLD radius:", hold.join(" "));
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", clickCount: 1 });
const rel = [];
for (let i = 0; i < 8; i++) { await pump(); await sleep(25); rel.push(await radius()); }
console.log("RELEASE radius:", rel.join(" "));
// 可见形变判定：采样必须落在静止半径(16)与目标半径(48)之间的中间值 ——
// 若过渡目标是 9999px（rounded-md-full），绘制时被钳在半高(48)，采样会直接
// 跳到 ≥48 或接近 9999 的值，视觉上等于瞬间跳变（2026-10-28 曾因此误判动画生效）。
const nums = [...hold, ...rel].map(parseFloat);
const visible = nums.some((v) => v > 17 && v < 47);
const clampedJump = nums.some((v) => v > 100);
console.log(!visible && clampedJump ? "=> JUMP THROUGH CLAMP (target radius too large)" : visible ? "=> VISIBLE MORPH (intermediates between 16 and 48)" : "=> NOT ANIMATED");
process.exit(0);
