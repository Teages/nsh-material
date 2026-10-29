/**
 * Targeted validation for the token-stack Slider rebuild (R5a): the
 * enabled control reporting FIRST (drag + center tap-seek with a change
 * counter pinning continuous vs single reports), the directional-drag
 * window, step-grid snapping including the non-divisible-range top,
 * range mode (nearest-end grab, slot-order reports, slot crossing),
 * disabled gating, the state colors through the exported `sliderColors`
 * resolver probes (fixture), theme-switch reactivity, the platform
 * branches, and the geometry / color / value-indicator / behavior /
 * motion data pins (field-wise).
 *
 * EVIDENCE BOUNDARY (coordinator ruling; radio.test.tsx precedent): the
 * headless API reads TEXT spans only. A slider renders NO text of its
 * own — track segments, handle bars, stops and gaps are View-drawn; the
 * value indicator mounts only while a drag is in flight — so every
 * color assertion runs through fixture probes bound to the component's
 * own `sliderColors` RESOLVER (playground/slider.tsx): they verify the
 * resolver's values and reactivity, NOT the rendered visuals (pending
 * the showcase / CDP runtime verification wave, docs/tokens.md). Probes
 * are queried as `id:<probeID> >> text:<probeID>` (a bare top-level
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

import { sliderHandleWidth, sliderValueTextStyle } from "./slider";
import {
  cornerRadius,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/slider.json";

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

test("enabled control reports FIRST: a clamp-drag walks the value with MANY reports; a center tap seeks 50 with EXACTLY one; a short drag lands in the directional window", async () => {
  const app = await open("../playground/fixtures/slider.tsx");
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
  const app = await open("../playground/fixtures/slider.tsx");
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
  const app = await open("../playground/fixtures/slider.tsx");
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
  const app = await open("../playground/fixtures/slider.tsx");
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
  const app = await open("../playground/fixtures/slider.tsx");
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
  const app = await open("../playground/fixtures/slider.tsx");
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
  const app = await open("../playground/fixtures/slider.tsx");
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
  const android = await open("../playground/fixtures/slider.tsx", { platform: "android" });
  await android.drag("id:slider-main", { x: 400, y: 0 });
  await android.waitFor("text:main value: 100");
  await android.press("id:slider-main");
  await android.waitFor("text:main value: 50");

  const web = await open("../playground/fixtures/slider.tsx", { platform: "web" });
  await web.drag("id:slider-main", { x: 400, y: 0 });
  await web.waitFor("text:main value: 100");
  // The labeled row's drag mounts the transient value indicator (its
  // enter/exit fade is an Animated visual, asserted via the token DATA —
  // not gated here).
  await web.drag("id:slider-labeled", { x: 200, y: 0 });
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
    stopIndicator: { size: number; shape: string; color: string; colorSelected: string };
  };
  // The 6dp gap (active.handle.*-space; androidx ThumbTrackGapSize agrees)
  // and the handle-width ladder (4 resting → 2 interacted, SNAPPED).
  expect(common.gap).toBe(6);
  expect(common.handleWidthRest).toBe(4);
  expect(common.handleWidthInteracted).toBe(2);
  expect(common.trackInnerCorner).toBe(0);
  expect(common.stopIndicator.size).toBe(4);
  expect(common.stopIndicator.shape).toBe("full");
  expect(common.stopIndicator.color).toBe("onSecondaryContainer");
  expect(common.stopIndicator.colorSelected).toBe("onPrimary");

  // Geometry resolutions: the gap each side of a handle center is half
  // the rest width + 6; the 4dp bar rounds at 2 ("full" of its width);
  // the xs track corner (8) IS the full pill of the 16dp track; the 44dp
  // root lifts +2 to the 48dp touch minimum.
  expect(4 / 2 + common.gap).toBe(8);
  expect(cornerRadius("full", size.xs.handleWidth)).toBe(2);
  expect(cornerRadius("full", size.xs.track)).toBe(size.xs.trackCorner);
  expect(hitSlopForTarget(size.xs.handle, size.xs.handle)).toBe(2);
  // The pure width helper (no role() reads — callable anywhere).
  expect(sliderHandleWidth(false)).toBe(4);
  expect(sliderHandleWidth(true)).toBe(2);
});

test("data pins: the color rows (enabled + disabled, hub wins over androidx) are transcribed field-wise", () => {
  const color = data.color as unknown as {
    enabled: {
      activeTrack: string;
      inactiveTrack: string;
      handle: string;
      stopActive: string;
      stopInactive: string;
    };
    disabled: {
      activeTrack: { color: string; opacity: number };
      inactiveTrack: { color: string; opacity: number };
      handle: { color: string; opacity: number };
      stopActive: { color: string; opacity: number };
      stopInactive: { color: string; opacity: number };
    };
  };
  // Enabled: primary / secondary-container / primary; stops on-primary
  // and on-secondary-container.
  expect(color.enabled.activeTrack).toBe("primary");
  expect(color.enabled.inactiveTrack).toBe("secondaryContainer");
  expect(color.enabled.handle).toBe("primary");
  expect(color.enabled.stopActive).toBe("onPrimary");
  expect(color.enabled.stopInactive).toBe("onSecondaryContainer");
  // Disabled: on-surface @0.38 (active track, handle, inactive stops),
  // @0.12 (inactive track), inverse-on-surface @0.38 (active stops).
  expect(color.disabled.activeTrack).toEqual({ color: "onSurface", opacity: 0.38 });
  expect(color.disabled.inactiveTrack).toEqual({ color: "onSurface", opacity: 0.12 });
  expect(color.disabled.handle).toEqual({ color: "onSurface", opacity: 0.38 });
  expect(color.disabled.stopActive).toEqual({ color: "inverseOnSurface", opacity: 0.38 });
  expect(color.disabled.stopInactive).toEqual({ color: "onSurface", opacity: 0.38 });
});

test("data pins: the value indicator (mixed type row verbatim, 12dp bottom space), behavior and motion are recorded field-wise", () => {
  const vi = data.valueIndicator as unknown as {
    container: string;
    text: string;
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
  // The value-indicator rows: inverse-surface / inverse-on-surface, 12dp
  // above the handle, the hub's VERBATIM mixed type row.
  expect(vi.container).toBe("inverseSurface");
  expect(vi.text).toBe("inverseOnSurface");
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
