// ---------------------------------------------------------------------------
// Scrollbar / ScrollArea (src/scrollbar.tsx) — the androidx 2026
// non-interactive scrollbar. Layers: PURE thumb geometry pins, DATA pins,
// and REAL scroll events through the fixture's measured captions (the
// headless API cannot read View opacity/pixels; the visibility callback is
// the component's real state surface, the exact fade frame is visual-only).
// ---------------------------------------------------------------------------

import { expect, open, test } from "nsh/test";

import { scrollbarThumbGeometry } from "./scrollbar";
import barData from "./tokens/scrollbar.json";

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

test("scrollbar geometry: thumb length follows the viewport/content ratio on the inset track", () => {
  const g = scrollbarThumbGeometry({ offset: 0, contentSize: 1000, viewportSize: 200 });
  expect(g).not.toBeNull();
  expect(g!.thickness).toBe(4);
  // Track = 200 - 2*2 = 196; thumb = 196 * 200/1000 = 39.2.
  expect(round3(g!.trackStart)).toBe(2);
  expect(round3(g!.trackLength)).toBe(196);
  expect(round3(g!.thumbLength)).toBe(39.2);
  expect(round3(g!.thumbStart)).toBe(2);
  // End edge: 200 - 0 (cross inset) - 4 (thickness).
  expect(g!.crossStart).toBe(196);
  expect(g!.orientation).toBe("vertical");
});

test("scrollbar geometry: min/max clamps, offset fraction, and no bar when content fits", () => {
  // Huge content → the 24dp minimum.
  expect(scrollbarThumbGeometry({ offset: 0, contentSize: 100000, viewportSize: 200 })!.thumbLength).toBe(24);
  // Barely overflowing → 0.9 of the track maximum (196 * 0.9).
  expect(round3(scrollbarThumbGeometry({ offset: 0, contentSize: 200.5, viewportSize: 200 })!.thumbLength)).toBe(176.4);
  // Halfway through the scrollable range moves the thumb halfway through
  // the free track (196 - thumbLength).
  const mid = scrollbarThumbGeometry({ offset: 400, contentSize: 1000, viewportSize: 200 })!;
  expect(round3(mid.fraction)).toBe(0.5);
  expect(round3(mid.thumbStart)).toBe(round3(2 + 0.5 * (196 - 39.2)));
  // Offsets outside the range clamp.
  expect(scrollbarThumbGeometry({ offset: -50, contentSize: 1000, viewportSize: 200 })!.fraction).toBe(0);
  expect(scrollbarThumbGeometry({ offset: 5000, contentSize: 1000, viewportSize: 200 })!.fraction).toBe(1);
  // Fits exactly → nothing (androidx requires content > viewport).
  expect(scrollbarThumbGeometry({ offset: 0, contentSize: 200, viewportSize: 200 })).toBeNull();
  // A track shorter than the minimum thumb → nothing.
  expect(scrollbarThumbGeometry({ offset: 0, contentSize: 1000, viewportSize: 20 })).toBeNull();
});

test("scrollbar geometry: horizontal orientation puts the track at the bottom edge", () => {
  const g = scrollbarThumbGeometry({
    offset: 100,
    contentSize: 1000,
    viewportSize: 300,
    orientation: "horizontal",
  })!;
  expect(g.orientation).toBe("horizontal");
  expect(g.crossStart).toBe(296);
  expect(g.trackLength).toBe(296);
});

test("data pins: the androidx NonInteractiveScrollbarDefaults rows", () => {
  const d = barData as unknown as {
    thumbOpacity: number;
    thickness: number;
    thumbMinLength: number;
    thumbMaxLengthFraction: number;
    mainAxisInset: number;
    crossAxisInset: number;
    fadeDurationMillis: number;
    fadeDelayMillis: number;
    thumbColor: string;
  };
  expect(d.thumbOpacity).toBe(0.7);
  expect(d.thickness).toBe(4);
  expect(d.thumbMinLength).toBe(24);
  expect(d.thumbMaxLengthFraction).toBe(0.9);
  expect(d.mainAxisInset).toBe(2);
  expect(d.crossAxisInset).toBe(0);
  expect(d.fadeDurationMillis).toBe(250);
  expect(d.fadeDelayMillis).toBe(400);
  expect(d.thumbColor).toBe("outline");
});

/** The fixture's one-line caption under a built scroll area. */
function captionText(texts: string[], prefix: string): string | undefined {
  return texts.find((t) => t.startsWith(prefix));
}

test("scroll area: a real scroll updates offset and shows the fading scrollbar", async () => {
  const app = await open("../playground/fixtures/scrollbar.tsx", { clock: {} });
  await app.waitFor("id:sb-caption");
  const before = captionText(app.texts(), "offset:");
  expect(before !== undefined).toBe(true);
  expect(before).toContain("visible:no");
  expect(before).toContain("offset:0");
  // Content is measured taller than the 240 viewport.
  expect(app.shows("id:sb-bar")).toBe(true);

  await app.scroll("id:sb-area", 300);
  const scrolled = captionText(app.texts(), "offset:");
  expect(scrolled !== undefined).toBe(true);
  expect(scrolled).not.toContain("offset:0");
  expect(scrolled).toContain("visible:yes");

  // 400ms idle + 250ms fade: the scrollbar's effective visibility flips off.
  await app.clock.runFor(700);
  const faded = captionText(app.texts(), "offset:");
  expect(faded).toContain("visible:no");
});

test("scroll area: no scrollbar while the content fits, and scrolling cannot move it", async () => {
  const app = await open("../playground/fixtures/scrollbar.tsx", { clock: {} });
  await app.waitFor("id:sb-short-caption");
  expect(app.shows("id:sb-short-bar")).toBe(false);
  expect(captionText(app.texts(), "offset:0 visible:no") !== undefined).toBe(true);
  // A short content cannot scroll; a real drag leaves the offset at 0 and
  // no bar appears.
  await app.drag("id:sb-short-area", { y: 200 });
  expect(captionText(app.texts(), "offset:0 visible:no") !== undefined).toBe(true);
  expect(app.shows("id:sb-short-bar")).toBe(false);
});

test("scroll area: horizontal scrolling tracks the x offset and shows its own bar", async () => {
  const app = await open("../playground/fixtures/scrollbar.tsx", { clock: {} });
  await app.waitFor("id:sb-horizontal-caption");
  expect(captionText(app.texts(), "offset:0 visible:no") !== undefined).toBe(true);
  await app.scroll("id:sb-horizontal", 400);
  const scrolled = app.texts().filter((t) => t.startsWith("offset:") && t !== "offset:0 visible:no");
  expect(scrolled.length).toBeGreaterThan(0);
  expect(app.shows("id:sb-horizontal-bar")).toBe(true);
});
