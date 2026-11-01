// ---------------------------------------------------------------------------
// Scrollbar / ScrollArea (src/components/scrollbar/index.tsx) — the androidx 2026
// non-interactive scrollbar. Layers: PURE thumb geometry pins, DATA pins,
// and REAL scroll events through the fixture's measured captions (the
// headless API cannot read View opacity/pixels; the visibility callback is
// the component's real state surface, the exact fade frame is visual-only).
// ---------------------------------------------------------------------------

import { expect, open, test } from "nsh/test";

import { scrollbarThumbGeometry } from "../../../src/components/scrollbar/index";
import {
  SCROLLBAR_TOKEN_NAME,
  SCROLLBAR_TOKENS,
} from "../../../src/components/scrollbar/tokens";
import { withAlpha } from "../../../src/foundation/theme";
import { BASELINE_COLOR } from "../../../src/foundation/theme";

/** A "x,y wxh" frame caption (a real onLayout frame, not a resolver value). */
function parseFrame(text: string | undefined, prefix: string) {
  if (text === undefined || !text.startsWith(prefix)) return null;
  const m = /^(\d+),(\d+) (\d+)x(\d+)$/.exec(text.slice(prefix.length));
  return m === null
    ? null
    : {
        x: Number(m[1]),
        y: Number(m[2]),
        width: Number(m[3]),
        height: Number(m[4]),
      };
}
import barData from "../../../src/components/scrollbar/tokens.json";

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

test("scrollbar geometry: thumb length follows the viewport/content ratio on the inset track", () => {
  const g = scrollbarThumbGeometry({ offset: 0, contentSize: 1000, viewportSize: 200, crossAxisSize: 300 });
  expect(g).not.toBeNull();
  expect(g!.thickness).toBe(4);
  // Track = 200 - 2*2 = 196; thumb = 196 * 200/1000 = 39.2.
  expect(round3(g!.trackStart)).toBe(2);
  expect(round3(g!.trackLength)).toBe(196);
  expect(round3(g!.thumbLength)).toBe(39.2);
  expect(round3(g!.thumbStart)).toBe(2);
  // End edge uses the CROSS-axis viewport width (300), not the main-axis
  // height (200): 300 - 0 (cross inset) - 4 (thickness) = 296.
  expect(g!.crossStart).toBe(296);
  expect(g!.orientation).toBe("vertical");
});

test("scrollbar geometry: min/max clamps, offset fraction, and no bar when content fits", () => {
  // Huge content → the 24dp minimum.
  expect(scrollbarThumbGeometry({ offset: 0, contentSize: 100000, viewportSize: 200, crossAxisSize: 300 })!.thumbLength).toBe(24);
  // Barely overflowing → 0.9 of the track maximum (196 * 0.9).
  expect(round3(scrollbarThumbGeometry({ offset: 0, contentSize: 200.5, viewportSize: 200, crossAxisSize: 300 })!.thumbLength)).toBe(176.4);
  // Halfway through the scrollable range moves the thumb halfway through
  // the free track (196 - thumbLength).
  const mid = scrollbarThumbGeometry({ offset: 400, contentSize: 1000, viewportSize: 200, crossAxisSize: 300 })!;
  expect(round3(mid.fraction)).toBe(0.5);
  expect(round3(mid.thumbStart)).toBe(round3(2 + 0.5 * (196 - 39.2)));
  // Offsets outside the range clamp.
  expect(scrollbarThumbGeometry({ offset: -50, contentSize: 1000, viewportSize: 200, crossAxisSize: 300 })!.fraction).toBe(0);
  expect(scrollbarThumbGeometry({ offset: 5000, contentSize: 1000, viewportSize: 200, crossAxisSize: 300 })!.fraction).toBe(1);
  // Fits exactly → nothing (androidx requires content > viewport).
  expect(scrollbarThumbGeometry({ offset: 0, contentSize: 200, viewportSize: 200, crossAxisSize: 300 })).toBeNull();
  // A track shorter than the minimum thumb → nothing.
  expect(scrollbarThumbGeometry({ offset: 0, contentSize: 1000, viewportSize: 20, crossAxisSize: 300 })).toBeNull();
});

test("scrollbar geometry: horizontal orientation puts the track at the bottom edge", () => {
  const g = scrollbarThumbGeometry({
    offset: 100,
    contentSize: 1000,
    viewportSize: 300,
    crossAxisSize: 100,
    orientation: "horizontal",
  })!;
  expect(g.orientation).toBe("horizontal");
  // Horizontal end edge is the viewport HEIGHT (100), not its width (300).
  expect(g.crossStart).toBe(96);
  expect(g.trackLength).toBe(296);
});

test("data pins: the androidx NonInteractiveScrollbarDefaults rows", () => {
  const d = barData as unknown as {
    thickness: number;
    thumbMinLength: number;
    thumbMaxLengthFraction: number;
    mainAxisInset: number;
    crossAxisInset: number;
    fadeDurationMillis: number;
    fadeDelayMillis: number;
  };
  expect(d.thickness).toBe(4);
  expect(d.thumbMinLength).toBe(24);
  expect(d.thumbMaxLengthFraction).toBe(0.9);
  expect(d.mainAxisInset).toBe(2);
  expect(d.crossAxisInset).toBe(0);
  expect(d.fadeDurationMillis).toBe(250);
  expect(d.fadeDelayMillis).toBe(400);
  // The color rows moved to ./tokens.ts.
  const raw = barData as unknown as Record<string, unknown>;
  expect(raw.thumbOpacity).toBe(undefined);
  expect(raw.thumbColor).toBe(undefined);
  expect(raw.trackColor).toBe(undefined);
});

test("token definitions: the thumb color/opacity and the transparent track are component tokens", () => {
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        leafKinds[path] = kind(value);
      }
    }
  };
  expect(SCROLLBAR_TOKEN_NAME).toBe("scrollbar");
  walk(SCROLLBAR_TOKENS as Record<string, unknown>, ["comp", "scrollbar"]);
  for (const path of [
    "comp.scrollbar.thumb.color",
    "comp.scrollbar.thumb.opacity",
    "comp.scrollbar.thumb.thickness",
    "comp.scrollbar.thumb.minLength",
    "comp.scrollbar.thumb.maxLengthFraction",
    "comp.scrollbar.thumb.mainAxisInset",
    "comp.scrollbar.thumb.crossAxisInset",
    "comp.scrollbar.track.color",
    "comp.scrollbar.fade.durationMillis",
    "comp.scrollbar.fade.delayMillis",
  ]) {
    expect(paths).toContain(path);
  }
  expect(leafKinds["comp.scrollbar.thumb.color"]).toBe("reference");
  expect(leafKinds["comp.scrollbar.thumb.opacity"]).toBe("literal");
  expect(leafKinds["comp.scrollbar.track.color"]).toBe("literal");
  const def = SCROLLBAR_TOKENS as unknown as {
    thumb: {
      opacity: number;
      thickness: number;
      minLength: number;
      maxLengthFraction: number;
      mainAxisInset: number;
      crossAxisInset: number;
    };
    track: { color: string };
    fade: { durationMillis: number; delayMillis: number };
  };
  // NonInteractiveScrollbarDefaults verbatim.
  expect(def.thumb.opacity).toBe(0.7);
  expect(def.thumb.thickness).toBe(4);
  expect(def.thumb.minLength).toBe(24);
  expect(def.thumb.maxLengthFraction).toBe(0.9);
  expect(def.thumb.mainAxisInset).toBe(2);
  expect(def.thumb.crossAxisInset).toBe(0);
  expect(def.track.color).toBe("transparent");
  expect(def.fade.durationMillis).toBe(250);
  expect(def.fade.delayMillis).toBe(400);
});

test("theme: the mounted scrollbar resolves outline @0.7 and the transparent track", async () => {
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {}, height: 2000 });
  await app.waitFor("id:sb-colors");
  const light: Record<string, string> = BASELINE_COLOR.light;
  const outline = light["outline"].toLowerCase() + "ff";
  const text = app.texts().find((entry) => entry.startsWith("thumb:")) ?? "";
  expect(text).toBe(`thumb:${withAlpha(outline, 0.7)} track:transparent`);
});

/** The fixture's one-line caption under a built scroll area. */
function captionText(texts: string[], prefix: string): string | undefined {
  return texts.find((t) => t.startsWith(prefix));
}

test("scroll area: a real scroll updates offset and shows the fading scrollbar", async () => {
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {} });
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
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {} });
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
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {} });
  await app.waitFor("id:sb-horizontal-caption");
  expect(captionText(app.texts(), "offset:0 visible:no") !== undefined).toBe(true);
  await app.scroll("id:sb-horizontal", 400);
  const scrolled = app.texts().filter((t) => t.startsWith("offset:") && t !== "offset:0 visible:no");
  expect(scrolled.length).toBeGreaterThan(0);
  expect(app.shows("id:sb-horizontal-bar")).toBe(true);
});

/** Wait for a real frame caption to have been written (not the empty prefix). */
async function waitFrame(app: Awaited<ReturnType<typeof open>>, testID: string, prefix: string) {
  await app.waitUntil(() => {
    const text = app.texts().find((t) => t.startsWith(prefix));
    return parseFrame(text, prefix) !== null;
  });
  return parseFrame(app.texts().find((t) => t.startsWith(prefix)), prefix)!;
}

test("scroll area real frames: non-square vertical viewport puts thumb/track on the true right edge", async () => {
  // Tall viewport so the frame probe rows appended below the fade rows are
  // on screen (real layout of the same fixture; their own boxes stay fixed).
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {}, height: 2000 });
  const thumb = await waitFrame(app, "sb-frame-v-thumb", "vthumb:");
  const track = await waitFrame(app, "sb-frame-v-track", "vtrack:");
  // 300 wide × 200 tall viewport: right = 300 - 0 - 4 = 296.
  expect(thumb.x).toBe(296);
  expect(thumb.width).toBe(4);
  expect(thumb.x + thumb.width).toBe(300);
  expect(track.x).toBe(296);
  expect(track.width).toBe(4);
  expect(track.x + track.width).toBe(300);
  expect(track.y).toBe(2);
  expect(track.height).toBe(196);
});

test("scroll area real frames: non-square horizontal viewport puts thumb/track on the true bottom edge", async () => {
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {}, height: 2000 });
  const thumb = await waitFrame(app, "sb-frame-h-thumb", "hthumb:");
  const track = await waitFrame(app, "sb-frame-h-track", "htrack:");
  // 300 wide × 100 tall viewport: top = 100 - 0 - 4 = 96.
  expect(thumb.y).toBe(96);
  expect(thumb.height).toBe(4);
  expect(thumb.y + thumb.height).toBe(100);
  expect(track.y).toBe(96);
  expect(track.height).toBe(4);
  expect(track.y + track.height).toBe(100);
  expect(track.x).toBe(2);
  expect(track.width).toBe(296);
});

test("scroll area real frames: resizing the SAME mounted instance moves the cross-axis end edge", async () => {
  const app = await open("../../../playground/fixtures/scrollbar.tsx", { clock: {}, height: 2000 });
  const before = await waitFrame(app, "sb-frame-v-thumb", "vthumb:");
  expect(before.x + before.width).toBe(300);
  const beforeTrack = await waitFrame(app, "sb-frame-v-track", "vtrack:");
  expect(beforeTrack.x + beforeTrack.width).toBe(300);

  await app.press("id:sb-frame-resize");
  await app.waitUntil(() => {
    const text = app.texts().find((t) => t.startsWith("vthumb:"));
    return parseFrame(text, "vthumb:")?.x === 336;
  });
  const after = parseFrame(app.texts().find((t) => t.startsWith("vthumb:")), "vthumb:")!;
  const afterTrack = parseFrame(app.texts().find((t) => t.startsWith("vtrack:")), "vtrack:")!;
  // The same instance is now 340 wide: right = 340 - 4 = 336.
  expect(after.x).toBe(336);
  expect(after.x + after.width).toBe(340);
  expect(afterTrack.x).toBe(336);
  expect(afterTrack.x + afterTrack.width).toBe(340);
});
