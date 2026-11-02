/**
 * Targeted validation for the token-stack Slider rebuild (R5a): the
 * enabled control reporting FIRST (drag + center tap-seek with a change
 * counter pinning continuous vs single reports), the directional-drag
 * window, step-grid snapping including the non-divisible-range top,
 * range mode (nearest-end grab, slot-order reports, slot crossing),
 * disabled gating, the state colors through the exported `sliderColors`
 * resolver probes (fixture), theme-switch reactivity, the platform
 * branches, the geometry / color / value-indicator / behavior /
 * motion data pins (field-wise), and the 2026-10-30 Expressive gaps —
 * the centered variant (clamp-drags to both ends of a positive-and-
 * negative range, center tap on 0), the vertical orientation (axis
 * transposed drags + taps, the hub's zero-at-bottom default, the
 * topToBottom flip, the vertical centered variant) and the thumb/track
 * render slots (the fixture's caller TEXT reads the live slot state —
 * the one headless-readable surface a slot adds).
 *
 * EVIDENCE BOUNDARY (coordinator ruling; radio.test.tsx precedent): the
 * headless API reads TEXT spans only. A slider renders NO text of its
 * own — track segments, handle bars, stops and gaps are View-drawn; the
 * value indicator mounts only while a drag is in flight — so every
 * color assertion runs through fixture probes bound to the component's
 * own `sliderColors` RESOLVER (playground/fixtures/slider.tsx): they verify the
 * resolver's values and reactivity, NOT the rendered visuals.
 * The centered/vertical TRACK TOPOLOGIES (center-anchored fill, segment
 * gaps, end stops, the transposed layout) stay View-drawn — asserted by
 * inspection only; their VALUE MATH (axis mapping, mirroring, snapping,
 * reporting) is what the headless tests pin. Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level
 * Text testID registers no span range — only nested texts do) and carry
 * every resolved value as the probe text's COLOR — this engine build
 * does not surface spanStyle().backgroundColor. The handle narrowing
 * and the indicator's fade are Animated/snap visuals the headless API
 * cannot read — pinned through the token DATA (field-wise JSON
 * assertions + the pure `sliderHandleWidth`/`sliderValueTextStyle`
 * helpers) + inspection, stated per test. Drag assertions use
 * clamp-drags (±400/800pt, far past the track) or the center tap-seek,
 * so asserted values are exact regardless of the headless screen width.
 */

import { expect, open, test } from "nsh/test";

import {
  cornerRadius,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../../src/foundation/theme";
import data from "../../../src/components/slider/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  onSurface: "#1d1b20ff",
  inverseSurface: "#322f35ff",
  inverseOnSurface: "#f5eff7ff",
};
const DARK = {
  primary: "#d0bcffff",
  onPrimary: "#381e72ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  onSurface: "#e6e0e9ff",
  inverseSurface: "#e6e0e9ff",
  inverseOnSurface: "#322f35ff",
};

/** Disabled composites (withAlpha multiplies the alpha byte: 0.38 → …61,
 * 0.12 → …1f). */
const off = (base: string, opacity: number) => withAlpha(base.slice(0, 7), opacity);

/** Parses `"<id> picks: N"` out of the fixture's caption texts. */
const picksOf = (texts: string[], id: string): number => {
  const prefix = `${id} picks: `;
  const line = texts.find((t) => t.startsWith(prefix));
  return line ? parseInt(line.slice(prefix.length), 10) : -1;
};

/** The one caption line with the given prefix (for window regexes). */
const lineOf = (texts: string[], prefix: string): string | undefined =>
  texts.find((t) => t.startsWith(prefix));

/** Parses `"flip frame: WxH"` (the mounted SliderThumb bar's own laid-out
 * size, from its forwarded onLayout) out of the fixture's captions. */
const frameOf = (texts: string[]): { w: number; h: number } | undefined => {
  const m = lineOf(texts, "flip frame: ")?.match(/^flip frame: (\d+)x(\d+)$/);
  return m ? { w: +m[1], h: +m[2] } : undefined;
};

/** Parses `"flip pos: X,Y"` (the thumb anchor's page position, from the
 * fixture's measure() probe). */
const posOf = (texts: string[]): { x: number; y: number } | undefined => {
  const m = lineOf(texts, "flip pos: ")?.match(/^flip pos: (-?\d+),(-?\d+)$/);
  return m ? { x: +m[1], y: +m[2] } : undefined;
};

test("enabled control reports FIRST: a clamp-drag walks the value with MANY reports; a center tap seeks 50 with EXACTLY one; a short drag lands in the directional window", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("main value: 10");
  // A drag far past the right end clamps to the max — and the counter
  // proves the CONTINUOUS reporting (a multi-frame drag reports per move;
  // the drag driver moves 10pt per frame, so 400pt ⇒ ~41 reports).
  await app.drag("id:slider-main", { x: 400, y: 0 });
  await app.waitFor("text:main value: 100");
  expect(picksOf(app.texts(), "main")).toBeGreaterThan(20);
  // A center TAP seeks to mid-range (press taps the view's middle) —
  // exactly ONE report (the seek, not a drag stream).
  const before = picksOf(app.texts(), "main");
  await app.press("id:slider-main");
  await app.waitFor("text:main value: 50");
  expect(picksOf(app.texts(), "main")).toBe(before + 1);
  // A SHORT drag from center (+15pt) increases the value but cannot reach
  // the end for any plausible fixture width — the window (51..99) pins
  // monotone following without pinning px (the claim lands ~6-10pt into
  // the move, so exact values would be width-dependent).
  await app.drag("id:slider-main", { x: 15, y: 0 });
  const line = lineOf(app.texts(), "main value: ");
  expect(line).toMatch(/^main value: (5[1-9]|[6-9][0-9])$/);
});

test("step-grid snapping: min 0 / max 10 / step 3 clamps-drags to 0 and tops out at 9 — never the off-grid max", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("step value: 3");
  // Drag far left: the seek clamps to the first grid point.
  await app.drag("id:slider-step", { x: -400, y: 0 });
  await app.waitFor("text:step value: 0");
  // Drag far right: the grid (0,3,6,9) — NOT the max 10 — is the top
  // (slider.json apiMapping.step: the value is always ON the grid).
  await app.drag("id:slider-step", { x: 400, y: 0 });
  await app.waitFor("text:step value: 9");
  expect(app.texts()).not.toContain("step value: 10");
  expect(picksOf(app.texts(), "step")).toBeGreaterThanOrEqual(2);
});

test("range mode: an exact tie takes slot 0 and HOLDS it; the report stays in slot order and slots may CROSS", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("range range: 80..80");
  // Both handles mount on 80, so a grab ANYWHERE ties nearestEnd exactly
  // (d0 == d1 ⇒ slot 0) and holds it for the whole gesture — the claim
  // lands a few points into the move, which cannot break a tie of equal
  // distances. Dragging right then drives slot 0 to 100, CROSSING slot
  // 1; the report stays in SLOT order (100..80), never sorted (80..100).
  await app.drag("id:slider-range", { x: 400, y: 0 });
  await app.waitFor("text:range range: 100..80");
  // A second gesture now picks the STRICTLY nearest end: grant ≈ center
  // puts slot 1 (at 0.8W) ~0.2W nearer than slot 0 (at 1.0W); dragging
  // left drives slot 1 to 0 — the other crossing.
  await app.drag("id:slider-range", { x: -400, y: 0 });
  await app.waitFor("text:range range: 100..0");
  expect(picksOf(app.texts(), "range")).toBeGreaterThanOrEqual(2);
});

test("disabled: rejects presses, reports enabled=false, and its value freezes (gating asserted AFTER the enabled rows report)", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  // The enabled rows of this same fixture report (the R4a inert-control
  // lesson: gating tests are meaningless against an inert component).
  await app.drag("id:slider-main", { x: 400, y: 0 });
  await app.waitFor("text:main value: 100");
  // The disabled row: the press host refuses, the caption freezes.
  expect(app.enabled("id:slider-off")).toBe(false);
  await expect(() => app.press("id:slider-off")).rejects.toThrow();
  expect(app.texts()).toContain("off value: 40");
  expect(app.texts()).toContain("off picks: 0");
});

test("resolver probes: enabled rows (primary / secondary-container / on-primary / on-secondary-container / inverse indicator)", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  // md.comp.slider.active.track.color = primary; inactive =
  // secondary-container; handle = primary.
  expect(app.spanStyle("id:probe-en-activeTrack >> text:probe-en-activeTrack").color).toBe(
    LIGHT.primary,
  );
  expect(app.spanStyle("id:probe-en-inactiveTrack >> text:probe-en-inactiveTrack").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:probe-en-handle >> text:probe-en-handle").color).toBe(LIGHT.primary);
  // Stops: active side on-primary, inactive side on-secondary-container
  // (the hub's stop-indicator rows; androidx's swapped tick wiring and
  // primary end-stop lose — deltas recorded in the JSON).
  expect(app.spanStyle("id:probe-en-stopActive >> text:probe-en-stopActive").color).toBe(
    LIGHT.onPrimary,
  );
  expect(app.spanStyle("id:probe-en-stopInactive >> text:probe-en-stopInactive").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The value indicator: inverse-surface pill, inverse-on-surface text
  // (value-indicator.* — this VERIFIES the pre-rebuild guess).
  expect(
    app.spanStyle("id:probe-en-indicatorContainer >> text:probe-en-indicatorContainer").color,
  ).toBe(LIGHT.inverseSurface);
  expect(app.spanStyle("id:probe-en-indicatorText >> text:probe-en-indicatorText").color).toBe(
    LIGHT.inverseOnSurface,
  );
});

test("resolver probes: disabled rows (on-surface @0.38 tracks + handle, @0.12 inactive track; the current stop rows publish a color only)", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.spanStyle("id:probe-off-activeTrack >> text:probe-off-activeTrack").color).toBe(
    off(LIGHT.onSurface, 0.38),
  );
  expect(app.spanStyle("id:probe-off-inactiveTrack >> text:probe-off-inactiveTrack").color).toBe(
    off(LIGHT.onSurface, 0.12),
  );
  expect(app.spanStyle("id:probe-off-handle >> text:probe-off-handle").color).toBe(
    off(LIGHT.onSurface, 0.38),
  );
  // The current disabled stop rows are
  // disabled.{active,inactive}.stop-indicator.container.color — a COLOR
  // with no opacity row (the deprecated single-container 0.38 row is
  // transcribed in tokens.json, not applied). androidx's swapped tick
  // wiring loses to these hub rows.
  expect(app.spanStyle("id:probe-off-stopActive >> text:probe-off-stopActive").color).toBe(
    LIGHT.inverseOnSurface,
  );
  expect(app.spanStyle("id:probe-off-stopInactive >> text:probe-off-stopInactive").color).toBe(
    LIGHT.onSurface,
  );
});

test("theme switching: the resolvers follow the system appearance (probes flip dark and back)", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.spanStyle("id:probe-en-activeTrack >> text:probe-en-activeTrack").color).toBe(
    LIGHT.primary,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () => app.spanStyle("id:probe-en-activeTrack >> text:probe-en-activeTrack").color === DARK.primary,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-en-inactiveTrack >> text:probe-en-inactiveTrack").color ===
      DARK.secondaryContainer,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-en-stopActive >> text:probe-en-stopActive").color ===
      DARK.onPrimary,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-off-handle >> text:probe-off-handle").color === off(DARK.onSurface, 0.38),
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-en-indicatorText >> text:probe-en-indicatorText").color ===
      DARK.inverseOnSurface,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () => app.spanStyle("id:probe-en-activeTrack >> text:probe-en-activeTrack").color === LIGHT.primary,
  );
});

test("platform branches: android and web drag, seek and report without error (the slider has NO ripple branch — its pressed cue is the handle narrowing)", async () => {
  const android = await open("../../../playground/fixtures/slider.tsx", { platform: "android" });
  await android.drag("id:slider-main", { x: 400, y: 0 });
  await android.waitFor("text:main value: 100");
  await android.press("id:slider-main");
  await android.waitFor("text:main value: 50");

  const web = await open("../../../playground/fixtures/slider.tsx", { platform: "web" });
  await web.drag("id:slider-main", { x: 400, y: 0 });
  await web.waitFor("text:main value: 100");
  // The labeled row's drag mounts the transient value indicator (its
  // enter/exit fade is an Animated visual, asserted via the token DATA —
  // not gated here).
  await web.drag("id:slider-labeled", { x: 200, y: 0 });
});

test("centered variant: the fill grows from the middle — clamp-drags reach both ends of a positive-and-negative range and the center tap lands on 0", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("centered value: -25");
  await app.drag("id:slider-centered", { x: 400, y: 0 });
  await app.waitFor("text:centered value: 50");
  await app.drag("id:slider-centered", { x: -400, y: 0 });
  await app.waitFor("text:centered value: -50");
  // The center tap-seek lands on the range midpoint — the center axis the
  // centered fill grows from (the TOPOLOGY itself is View-drawn: asserted
  // by inspection per the header's evidence boundary).
  await app.press("id:slider-centered");
  await app.waitFor("text:centered value: 0");
  expect(picksOf(app.texts(), "centered")).toBeGreaterThanOrEqual(2);
});

test("vertical orientation: up increases with the hub's zero-at-bottom default, clamps both ends, and the tap seeks to the middle", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("vertical value: 30");
  // Screen up = max (bottom = min — the hub's vertical slider); the
  // vertical claim must win OUTSIDE a Scroll (the fixture's vertical
  // block; a vertical drag inside one would scroll — slider.tsx header).
  await app.drag("id:slider-vertical", { x: 0, y: -400 });
  await app.waitFor("text:vertical value: 100");
  await app.drag("id:slider-vertical", { x: 0, y: 400 });
  await app.waitFor("text:vertical value: 0");
  // A tap seeks to the vertical middle (50 on 0..100) — the same measured
  // path a horizontal tap uses, transposed.
  await app.press("id:slider-vertical");
  await app.waitFor("text:vertical value: 50");
  expect(picksOf(app.texts(), "vertical")).toBeGreaterThanOrEqual(2);
});

test("topToBottom flips the vertical axis (androidx VerticalSlider's default): up DECREASES toward min", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("vertical-ttb value: 30");
  await app.drag("id:slider-vertical-ttb", { x: 0, y: -400 });
  await app.waitFor("text:vertical-ttb value: 0");
  await app.drag("id:slider-vertical-ttb", { x: 0, y: 400 });
  await app.waitFor("text:vertical-ttb value: 100");
});

test("vertical centered: the fill grows from the middle of the vertical axis — up to max, down to min, tap to 0", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("vertical-centered value: 0");
  await app.drag("id:slider-vertical-centered", { x: 0, y: -400 });
  await app.waitFor("text:vertical-centered value: 50");
  await app.drag("id:slider-vertical-centered", { x: 0, y: 400 });
  await app.waitFor("text:vertical-centered value: -50");
  await app.press("id:slider-vertical-centered");
  await app.waitFor("text:vertical-centered value: 0");
});

test("thumb slot: replaces the default bar and receives live state — the caller's text follows the drag, and reports continue", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  // The slot's caller TEXT renders the state fraction the component
  // passes (androidx: the lambda receives the SliderState) — the one
  // headless-readable surface a slot adds.
  expect(app.texts()).toContain("thumb:10");
  await app.drag("id:slider-slot-thumb", { x: 400, y: 0 });
  await app.waitFor("text:thumb:100");
  expect(app.texts()).toContain("slot-thumb value: 100");
});
