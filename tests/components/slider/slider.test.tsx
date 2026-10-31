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
 * own `sliderColors` RESOLVER (playground/slider.tsx): they verify the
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

import { sliderHandleWidth, sliderValueTextStyle } from "../../../src/components/slider/index";
import { SLIDER_TOKENS } from "../../../src/components/slider/tokens";
import {
  cornerRadius,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../../src/foundation/theme";
import data from "../../../src/components/slider/tokens.json";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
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

test("resolver probes: disabled rows (on-surface @0.38 tracks + handle, @0.12 inactive track, @0.38 stops)", async () => {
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
  expect(app.spanStyle("id:probe-off-stopActive >> text:probe-off-stopActive").color).toBe(
    off(LIGHT.inverseOnSurface, 0.38),
  );
  expect(app.spanStyle("id:probe-off-stopInactive >> text:probe-off-stopInactive").color).toBe(
    off(LIGHT.onSurface, 0.38),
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

test("track slot: replaces the whole default track, receives live state, and the root keeps the gestures", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("track:10");
  await app.drag("id:slider-slot-track", { x: 400, y: 0 });
  await app.waitFor("text:track:100");
  expect(app.texts()).toContain("slot-track value: 100");
  // A tap still seeks under a custom track (the root owns the gestures).
  await app.press("id:slider-slot-track");
  await app.waitFor("text:track:50");
});

test("runtime orientation flip on ONE mounted instance: the thumb bar's laid-out frame swaps to the vertical geometry, the anchor's y rides the value up the axis, and it flips back — while vertical, a horizontal drag cannot claim", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("flip value: 50");
  // Horizontal: the mounted SliderThumb bar lays out 4 wide × handle (44)
  // tall — a REAL frame observation on the instance itself.
  await app.waitUntil(() => {
    const f = frameOf(app.texts());
    return f !== undefined && f.w === 4 && f.h === 44;
  });
  // Flip → vertical: the SAME mounted instance's bar transposes to the
  // VerticalThumbSize geometry (44 wide × 4 tall).
  await app.press("id:flip-toggle");
  await app.waitUntil(() => {
    const f = frameOf(app.texts());
    return f !== undefined && f.w === 44 && f.h === 4;
  });
  const yMid = posOf(app.texts())!.y;
  // Drag up → max: the thumb's y rides UP the vertical axis.
  await app.drag("id:slider-flip", { x: 0, y: -400 });
  await app.waitFor("text:flip value: 100");
  await app.waitUntil(() => (posOf(app.texts())?.y ?? 1e9) < yMid);
  // While vertical a HORIZONTAL drag cannot claim (the axis claim is
  // dy-dominant) — the value stays put.
  await app.drag("id:slider-flip", { x: 400, y: 0 });
  expect(app.texts()).toContain("flip value: 100");
  // Flip back: the horizontal bar geometry returns and a horizontal drag
  // seeks again.
  await app.press("id:flip-toggle");
  await app.waitUntil(() => {
    const f = frameOf(app.texts());
    return f !== undefined && f.w === 4 && f.h === 44;
  });
  await app.drag("id:slider-flip", { x: -400, y: 0 });
  await app.waitFor("text:flip value: 0");
});

test("data pins: the five Expressive size sets + common geometry are transcribed field-wise", () => {
  const size = data.size as unknown as Record<
    "xs" | "s" | "m" | "l" | "xl",
    {
      track: number;
      trackCorner: number;
      handle: number;
      handleWidth: number;
      insetIconSize?: number;
      insetIconPadding?: number;
      hubInternalDelta?: string;
    }
  >;
  // md.comp.slider.{xsmall,small,medium,large,xlarge}.* (hub = androidx
  // track rows; the M set's 44dp handle wins over the Measurements
  // table's 52dp — recorded, not merged).
  expect(size.xs.track).toBe(16);
  expect(size.xs.trackCorner).toBe(8);
  expect(size.xs.handle).toBe(44);
  expect(size.xs.handleWidth).toBe(4);
  expect(size.s.track).toBe(24);
  expect(size.s.trackCorner).toBe(8);
  expect(size.s.handle).toBe(44);
  expect(size.m.track).toBe(40);
  expect(size.m.trackCorner).toBe(12);
  expect(size.m.handle).toBe(44);
  expect(size.m.hubInternalDelta).toContain("52");
  expect(size.l.track).toBe(56);
  expect(size.l.trackCorner).toBe(16);
  expect(size.l.handle).toBe(68);
  expect(size.xl.track).toBe(96);
  expect(size.xl.trackCorner).toBe(28);
  expect(size.xl.handle).toBe(108);
  // Inset icon rows: m/l 24dp + 6 padding, xl 32dp + 8; xs/s have none.
  expect(size.m.insetIconSize).toBe(24);
  expect(size.m.insetIconPadding).toBe(6);
  expect(size.l.insetIconSize).toBe(24);
  expect(size.xl.insetIconSize).toBe(32);
  expect(size.xl.insetIconPadding).toBe(8);
  expect(size.xs.insetIconSize).toBe(undefined);
  expect(size.s.insetIconSize).toBe(undefined);

  const common = data.common as unknown as {
    gap: number;
    handleWidthRest: number;
    handleWidthInteracted: number;
    trackInnerCorner: number;
    stopIndicator: { size: number; shape: string; trailingSpace: number };
  };
  // The 6dp gap (active.handle.*-space; androidx ThumbTrackGapSize agrees)
  // and the handle-width ladder (4 resting → 2 interacted, SNAPPED).
  expect(common.gap).toBe(6);
  expect(common.handleWidthRest).toBe(4);
  expect(common.handleWidthInteracted).toBe(2);
  expect(common.trackInnerCorner).toBe(0);
  expect(common.stopIndicator.size).toBe(4);
  expect(common.stopIndicator.shape).toBe("full");
  expect(common.stopIndicator.trailingSpace).toBe(4);
  // The stop COLORS are component tokens now (md.comp.slider.enabled.
  // stopActive/stopInactive; pinned shape-wise below and value-wise by the
  // fixture's resolver probes).
  expect((common.stopIndicator as unknown as Record<string, unknown>).color).toBe(undefined);

  // Geometry resolutions: the gap each side of a handle center is half
  // the rest width + 6; the 4dp bar rounds at 2 ("full" of its width);
  // the xs track corner (8) IS the full pill of the 16dp track; the 44dp
  // root lifts +2 to the 48dp touch minimum.
  expect(4 / 2 + common.gap).toBe(8);
  expect(cornerRadius("full", size.xs.handleWidth)).toBe(2);
  expect(cornerRadius("full", size.xs.track)).toBe(size.xs.trackCorner);
  expect(hitSlopForTarget(size.xs.handle, size.xs.handle)).toBe(2);
  // The pure width helper (no theme reads — callable anywhere).
  expect(sliderHandleWidth(false)).toBe(4);
  expect(sliderHandleWidth(true)).toBe(2);
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // checkbox/component-tokens.test.tsx pattern). Role/DERIVE leaves can only
  // be resolved inside a mounted app; their VALUES are verified through the
  // fixture's resolver probes. Here the SHAPE and the override paths are
  // pinned, and the JSON is confirmed to have lost its color columns.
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
  walk(SLIDER_TOKENS as Record<string, unknown>, ["comp", "slider"]);
  // Handle/track/stop rows exist in EVERY interaction group — one state can
  // be retuned without disturbing its siblings.
  for (const state of ["enabled", "hover", "focus", "pressed", "disabled"]) {
    for (const leaf of ["activeTrack", "inactiveTrack", "handle", "stopActive", "stopInactive"]) {
      expect(paths).toContain(`comp.slider.${state}.${leaf}`);
    }
  }
  expect(paths).toContain("comp.slider.valueIndicator.container");
  expect(paths).toContain("comp.slider.valueIndicator.text");
  expect(paths).toContain("comp.slider.insetIcon");
  // The enabled/interaction rows are role references; disabled rows are
  // derived (role @ opacity); the inset icon + indicator colors reference.
  expect(leafKinds["comp.slider.enabled.activeTrack"]).toBe("reference");
  expect(leafKinds["comp.slider.hover.stopInactive"]).toBe("reference");
  expect(leafKinds["comp.slider.focus.handle"]).toBe("reference");
  expect(leafKinds["comp.slider.pressed.stopActive"]).toBe("reference");
  expect(leafKinds["comp.slider.disabled.activeTrack"]).toBe("derive");
  expect(leafKinds["comp.slider.disabled.inactiveTrack"]).toBe("derive");
  expect(leafKinds["comp.slider.disabled.handle"]).toBe("derive");
  expect(leafKinds["comp.slider.disabled.stopActive"]).toBe("derive");
  expect(leafKinds["comp.slider.disabled.stopInactive"]).toBe("derive");
  expect(leafKinds["comp.slider.valueIndicator.container"]).toBe("reference");
  expect(leafKinds["comp.slider.insetIcon"]).toBe("reference");
  // The old JSON color columns are gone (sizes/shapes/type/behavior stay).
  const raw = data as unknown as Record<string, Record<string, unknown>>;
  expect(raw.color).toBe(undefined);
  expect((raw.common.stopIndicator as Record<string, unknown>).color).toBe(undefined);
  expect((raw.common.stopIndicator as Record<string, unknown>).colorSelected).toBe(undefined);
  expect((raw.valueIndicator as Record<string, unknown>).container).toBe(undefined);
  expect((raw.valueIndicator as Record<string, unknown>).text).toBe(undefined);
});

test("centered variant: the fill grows from the middle — clamp-drags reach both ends of a ±range and the center tap lands on the axis value", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("centered value: -25");
  // The centered TOPOLOGY is View-drawn (evidence boundary — inspected,
  // not headless-readable); the behavior pins: the ±50 range seeks through
  // the same clamp/step path on both sides of the center axis, and the
  // value crosses the axis (the leading-segment <If> flips at the min).
  await app.drag("id:slider-centered", { x: 400, y: 0 });
  await app.waitFor("text:centered value: 50");
  await app.drag("id:slider-centered", { x: -400, y: 0 });
  await app.waitFor("text:centered value: -50");
  // The center tap-seek lands on the range midpoint — the value the
  // centered fill grows from.
  await app.press("id:slider-centered");
  await app.waitFor("text:centered value: 0");
});

test("vertical orientation: drags transpose — up increases with the hub's zero-at-bottom default, clamps both ends, and a tap seeks", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("vertical value: 30");
  // Up = max (bottom = min — the guidelines' "Zero is at the bottom";
  // androidx's topToBottom default true is the flipped one).
  await app.drag("id:slider-vertical", { x: 0, y: -400 });
  await app.waitFor("text:vertical value: 100");
  await app.drag("id:slider-vertical", { x: 0, y: 400 });
  await app.waitFor("text:vertical value: 0");
  // A tap on the cell's middle seeks mid-range — the transposed press
  // path (pagePosition.y through the same measured seek).
  await app.press("id:slider-vertical");
  await app.waitFor("text:vertical value: 50");
});

test("topToBottom flips the vertical axis (androidx VerticalSlider's default direction): up DECREASES toward the top-mounted min", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("vertical-ttb value: 30");
  await app.drag("id:slider-vertical-ttb", { x: 0, y: -400 });
  await app.waitFor("text:vertical-ttb value: 0");
  await app.drag("id:slider-vertical-ttb", { x: 0, y: 400 });
  await app.waitFor("text:vertical-ttb value: 100");
});

test("vertical centered: the fill grows from the middle of the vertical axis — clamps both ends and the center tap lands on the axis value", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("vertical-centered value: 0");
  await app.drag("id:slider-vertical-centered", { x: 0, y: -400 });
  await app.waitFor("text:vertical-centered value: 50");
  await app.drag("id:slider-vertical-centered", { x: 0, y: 400 });
  await app.waitFor("text:vertical-centered value: -50");
  await app.press("id:slider-vertical-centered");
  await app.waitFor("text:vertical-centered value: 0");
});

test("thumb render slot: replaces the default bar, receives LIVE state (the fraction text follows drags), and the drag host stays ours", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("thumb:10");
  expect(app.texts()).toContain("slot-thumb value: 10");
  await app.drag("id:slider-slot-thumb", { x: 400, y: 0 });
  await app.waitFor("text:thumb:100");
  await app.waitFor("text:slot-thumb value: 100");
  // The slot's fraction and the value agree on the way back — the state
  // is the live one, rebuilt per evaluation (not a mount-time snapshot).
  await app.drag("id:slider-slot-thumb", { x: -400, y: 0 });
  await app.waitFor("text:thumb:0");
});

test("track render slot: replaces the whole default track layer, receives live state, and the slider keeps its gestures", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("track:10");
  await app.drag("id:slider-slot-track", { x: 400, y: 0 });
  await app.waitFor("text:track:100");
  // The slotted slider still seeks (the root keeps the gestures; only the
  // track layer was replaced — androidx's track-slot contract).
  await app.press("id:slider-slot-track");
  await app.waitFor("text:track:50");
});

test("thumb+track slots compose the exported default bar (SliderThumb): both slot states stay live", async () => {
  const app = await open("../../../playground/fixtures/slider.tsx");
  expect(app.texts()).toContain("both:10");
  await app.drag("id:slider-slot-both", { x: 400, y: 0 });
  await app.waitFor("text:both:100");
  // SliderThumb mounted inside the thumb slot without breaking the drag
  // host (its bar drawing is View-only — the mount is the headless proof).
  await app.press("id:slider-slot-both");
  await app.waitFor("text:both:50");
});

test("data pins: the value indicator (mixed type row verbatim, 12dp bottom space), behavior and motion are recorded field-wise", () => {
  const vi = data.valueIndicator as unknown as {
    bottomSpace: number;
    typeMix: { sizeAndLineHeight: string; weightAndTracking: string };
  };
  const behavior = data.behavior as unknown as {
    keyboard: string;
    endStopContrast: string;
    stopSnap: string;
    minTouchTarget: number;
  };
  const motion = data.motion as unknown as {
    handleWidth: string;
    valueIndicatorEnter: string;
    valueIndicatorExit: string;
  };
  // The value-indicator geometry/type rows: 12dp above the handle and the
  // hub's VERBATIM mixed type row (the container/text COLORS are component
  // tokens — pinned shape-wise above, value-wise by the fixture probes).
  expect(vi.bottomSpace).toBe(12);
  expect(vi.typeMix.sizeAndLineHeight).toBe("labelLarge");
  expect(vi.typeMix.weightAndTracking).toBe("bodyLarge");
  // The composed style: label-large size/line-height (14/20) with
  // body-large weight/tracking (400/0.5) — the mixed row, applied.
  const ts = sliderValueTextStyle();
  expect(ts.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(ts.fontSize).toBe(14);
  expect(ts.lineHeight).toBe(20);
  expect(ts.fontWeight).toBe(typeStyle("bodyLarge").fontWeight);
  expect(ts.fontWeight).toBe(400);
  expect(ts.letterSpacing).toBe(typeStyle("bodyLarge").letterSpacing);
  expect(ts.letterSpacing).toBe(0.5);
  // Behavior: the hub keyboard table and the end-stop contrast rule are
  // recorded, the 48dp minimum sits in sys.
  expect(behavior.keyboard).toContain("Home");
  expect(behavior.keyboard).toContain("Arrows");
  expect(behavior.endStopContrast).toContain("3:1");
  expect(behavior.stopSnap).toContain("snaps to the closest stop");
  expect(behavior.minTouchTarget).toBe(48);
  // Motion: the width change SNAPS (androidx ThumbContent — no invented
  // spring); the indicator keeps the ./motion transient pair.
  expect(motion.handleWidth).toContain("SNAPS");
  expect(motion.valueIndicatorEnter).toContain("ENTER_TRANSIENT");
  expect(motion.valueIndicatorExit).toContain("EXIT_OVERLAY");
  // The indicator's exit projects through the recorded EXIT_OVERLAY
  // pairing (the library's §338 exit): the springTransition helper is
  // what turns a spring token into the CSS approximation — sanity only.
  const t = springTransition(spring("defaultEffects"));
  expect(t.transitionDuration).toBeGreaterThan(0);
});

test("the inset icon reaches the rendered track, and the size / centered gating holds", async () => {
  // The library's NAME path draws an <Icon> Canvas (no frame). These rows
  // pass an ELEMENT inset icon instead: the slot returns it as-is inside
  // the library's absolute, track-height host, so its onLayout reports the
  // REAL slot geometry — its 24×24 box and, through origin.y, the size
  // row's track height centering it ((56−24)/2 = 16 on l, (96−24)/2 = 36 on
  // xl). The caption text inside the element is composited in the track.
  const app = await open("../../../playground/fixtures/slider.tsx");
  // l: 56dp track → the icon is centered at y=16.
  await app.waitFor("text:24x24@0,16");
  expect(app.shows("id:inset-l-label")).toBe(true);
  // xl: 96dp track → y=36 (the size row's track, not a fixed slot).
  expect(app.shows("text:24x24@0,36")).toBe(true);
  // Gating (a real guard): xs/s have no inset-icon token rows …
  expect(app.shows("id:inset-s-frame")).toBe(false);
  expect(app.shows("id:inset-s-label")).toBe(false);
  // … and a CENTERED slider must not show one (guidelines "Don't use an
  // inset icon on a centered slider") even at a size that has icon rows.
  expect(app.shows("id:inset-centered-frame")).toBe(false);
  expect(app.shows("id:inset-centered-label")).toBe(false);
  // The icon-bearing slider is still fully interactive: a clamp-drag seeks
  // to the max while the icon slot is mounted (pointerEvents="none" host).
  await app.drag("id:slider-icon-el-l", { x: 400, y: 0 });
  await app.waitFor("text:icon-el-l value: 100");
});
