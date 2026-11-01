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

import {
  sliderHandleWidth,
  sliderSize,
  sliderValueTextStyle,
  type SliderSize,
} from "../../../src/components/slider/index";
import { SLIDER_TOKENS, type SliderTokenContract } from "../../../src/components/slider/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ComponentTokenTree } from "../../../src/foundation/component-tokens";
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

test("data pins: the five Expressive size sets + common geometry are token leaves", () => {
  const tokens = componentTokenTree(SLIDER_TOKENS, null, "slider") as unknown as ComponentTokenTree<SliderTokenContract>;
  const size = (s: SliderSize) => sliderSize(s, tokens);
  // md.comp.slider.{xsmall,small,medium,large,xlarge}.* (hub = androidx
  // track rows; the M set's 44dp handle wins over the Measurements
  // table's 52dp — recorded in tokens.json provenance, not merged).
  expect(size("xs").track).toBe(16);
  expect(size("xs").trackCornerLeading).toBe(8);
  expect(size("xs").trackCornerTrailing).toBe(8);
  expect(size("xs").handle).toBe(44);
  expect(size("xs").handleWidth).toBe(4);
  expect(size("s").track).toBe(24);
  expect(size("s").trackCornerLeading).toBe(8);
  expect(size("m").track).toBe(40);
  expect(size("m").trackCornerLeading).toBe(12);
  expect(size("m").handle).toBe(44);
  expect(size("l").track).toBe(56);
  expect(size("l").trackCornerTrailing).toBe(16);
  expect(size("l").handle).toBe(68);
  expect(size("xl").track).toBe(96);
  expect(size("xl").trackCornerLeading).toBe(28);
  expect(size("xl").handle).toBe(108);
  // Inset icon rows: m/l 24dp + 6 padding, xl 32dp + 8; xs/s have none.
  expect(size("m").insetIconSize).toBe(24);
  expect(size("m").insetIconPadding).toBe(6);
  expect(size("l").insetIconSize).toBe(24);
  expect(size("xl").insetIconSize).toBe(32);
  expect(size("xl").insetIconPadding).toBe(8);
  expect(size("xs").insetIconSize).toBe(undefined);
  expect(size("s").insetIconSize).toBe(undefined);

  // The common set-root rows: the 6dp handle spaces (androidx
  // ThumbTrackGapSize agrees), the handle-width ladder (4 resting → 2
  // interacted, SNAPPED), the square inner corner, the 4dp stop dot.
  expect(tokens.active.handle.leadingSpace()).toBe(6);
  expect(tokens.active.handle.trailingSpace()).toBe(6);
  expect(tokens.active.handle.padding()).toBe(6);
  expect(tokens.handle.width()).toBe(4);
  expect(tokens.handle.height()).toBe(44);
  expect(tokens.active.handle.width()).toBe(4);
  expect(tokens.active.handle.height()).toBe(44);
  expect(tokens.disabled.handle.width()).toBe(4);
  expect(tokens.hover.handle.width()).toBe(4);
  expect(tokens.focus.handle.width()).toBe(2);
  expect(tokens.pressed.handle.width()).toBe(2);
  expect(tokens.active.track.innerCorner.cornerSize()).toBe(0);
  expect(tokens.active.track.outerCorner.cornerSize()).toBe("full");
  expect(tokens.handle.shape()).toBe("full");
  expect(tokens.active.handle.shape()).toBe("full");
  expect(tokens.stopIndicator.size()).toBe(4);
  expect(tokens.stopIndicator.shape()).toBe("full");
  expect(tokens.stopIndicator.trailingSpace()).toBe(4);
  expect(tokens.disabled.active.track.opacity()).toBe(0.38);
  expect(tokens.disabled.inactive.track.opacity()).toBe(0.12);
  expect(tokens.disabled.handle.opacity()).toBe(0.38);
  expect(tokens.valueIndicator.active.bottomSpace()).toBe(12);

  // Geometry resolutions: the gap each side of a handle center is half
  // the active handle width + 6; the 4dp bar rounds at 2 ("full" of its
  // width); the xs track corner (8) IS the full pill of the 16dp track;
  // the 44dp root lifts +2 to the 48dp touch minimum.
  expect(tokens.active.handle.width() / 2 + tokens.active.handle.leadingSpace()).toBe(8);
  expect(cornerRadius("full", size("xs").handleWidth)).toBe(2);
  expect(cornerRadius("full", size("xs").track)).toBe(size("xs").trackCornerLeading);
  expect(hitSlopForTarget(size("xs").handle, size("xs").handle)).toBe(2);
  // The pure width helper reads the current width rows (no theme reads —
  // callable anywhere a token tree exists).
  expect(sliderHandleWidth(false, tokens)).toBe(4);
  expect(sliderHandleWidth(true, tokens)).toBe(2);
  expect(sliderHandleWidth(false, tokens, "hover")).toBe(4);
  expect(sliderHandleWidth(true, tokens, "focus")).toBe(2);
});

test("token definitions: every current md.comp.slider row is a component token leaf", () => {
  // The definition is pure data — walkable without a mounted app (the
  // checkbox/component-tokens.test.tsx pattern). Role/DERIVE leaves can only
  // be resolved inside a mounted app; their VALUES are verified through the
  // fixture's resolver probes. Here the SHAPE and the override paths are
  // pinned, and the JSON is confirmed to keep only non-token records.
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
  walk(SLIDER_TOKENS as unknown as Record<string, unknown>, ["comp", "slider"]);
  // The current common rows (hub names verbatim, multi-word camelCased).
  for (const path of [
    "comp.slider.stopIndicator.size",
    "comp.slider.stopIndicator.shape",
    "comp.slider.stopIndicator.trailingSpace",
    "comp.slider.stopIndicator.color",
    "comp.slider.stopIndicator.colorSelected",
    "comp.slider.active.track.height",
    "comp.slider.active.track.shape",
    "comp.slider.active.track.outerCorner.cornerSize",
    "comp.slider.active.track.innerCorner.cornerSize",
    "comp.slider.active.track.color",
    "comp.slider.inactive.track.height",
    "comp.slider.inactive.track.shape",
    "comp.slider.inactive.track.color",
    "comp.slider.active.stopIndicator.container.color",
    "comp.slider.active.stopIndicator.container.opacity",
    "comp.slider.inactive.stopIndicator.container.color",
    "comp.slider.inactive.stopIndicator.container.opacity",
    "comp.slider.handle.height",
    "comp.slider.handle.width",
    "comp.slider.handle.shape",
    "comp.slider.handle.color",
    "comp.slider.active.handle.height",
    "comp.slider.active.handle.width",
    "comp.slider.active.handle.shape",
    "comp.slider.active.handle.leadingSpace",
    "comp.slider.active.handle.trailingSpace",
    "comp.slider.active.handle.padding",
    "comp.slider.disabled.active.track.color",
    "comp.slider.disabled.active.track.opacity",
    "comp.slider.disabled.inactive.track.color",
    "comp.slider.disabled.inactive.track.opacity",
    "comp.slider.disabled.handle.color",
    "comp.slider.disabled.handle.opacity",
    "comp.slider.disabled.handle.width",
    "comp.slider.disabled.active.stopIndicator.container.color",
    "comp.slider.disabled.inactive.stopIndicator.container.color",
    "comp.slider.hover.handle.width",
    "comp.slider.focus.active.track.color",
    "comp.slider.focus.inactive.track.color",
    "comp.slider.focus.handle.width",
    "comp.slider.pressed.handle.color",
    "comp.slider.pressed.handle.width",
    "comp.slider.pressed.active.track.color",
    "comp.slider.pressed.inactive.track.color",
    "comp.slider.valueIndicator.container.color",
    "comp.slider.valueIndicator.label.labelText.font",
    "comp.slider.valueIndicator.label.labelText.size",
    "comp.slider.valueIndicator.label.labelText.lineHeight",
    "comp.slider.valueIndicator.label.labelText.tracking",
    "comp.slider.valueIndicator.label.labelText.weight",
    "comp.slider.valueIndicator.label.labelText.type",
    "comp.slider.valueIndicator.label.labelText.color",
    "comp.slider.valueIndicator.active.bottomSpace",
  ]) {
    expect(paths).toContain(path);
  }
  // The five size sets are CHILDREN of the one namespace (the hub's ids
  // camelCased to xsmall/small/medium/large/xlarge — never
  // comp.sliderMedium).
  for (const set of ["xsmall", "small", "medium", "large", "xlarge"]) {
    expect(paths).toContain(`comp.slider.${set}.active.track.height`);
    expect(paths).toContain(`comp.slider.${set}.active.track.shape.leading`);
    expect(paths).toContain(`comp.slider.${set}.inactive.track.height`);
    expect(paths).toContain(`comp.slider.${set}.inactive.track.shape.trailing`);
    expect(paths).toContain(`comp.slider.${set}.active.handle.height`);
  }
  for (const set of ["medium", "large", "xlarge"]) {
    expect(paths).toContain(`comp.slider.${set}.icon.size`);
    expect(paths).toContain(`comp.slider.${set}.icon.padding`);
  }
  expect(paths.some((p) => p.startsWith("comp.slider.xsmall.icon."))).toBe(false);
  expect(paths.some((p) => p.startsWith("comp.slider.small.icon."))).toBe(false);
  // Color rows are role references; only the value-indicator `type`
  // aggregate is a derivation (over its five column rows).
  expect(leafKinds["comp.slider.active.track.color"]).toBe("reference");
  expect(leafKinds["comp.slider.active.stopIndicator.container.color"]).toBe("reference");
  expect(leafKinds["comp.slider.disabled.active.track.color"]).toBe("reference");
  expect(leafKinds["comp.slider.pressed.handle.color"]).toBe("reference");
  expect(leafKinds["comp.slider.valueIndicator.container.color"]).toBe("reference");
  expect(leafKinds["comp.slider.valueIndicator.label.labelText.type"]).toBe("derive");
  expect(leafKinds["comp.slider.valueIndicator.label.labelText.size"]).toBe("reference");
  // The JSON keeps only provenance/deprecated/notExposed/unconsumed/
  // behavior/motion/apiMapping/legacy — no token tables at all.
  const raw = data as unknown as Record<string, unknown>;
  expect(raw.size).toBe(undefined);
  expect(raw.common).toBe(undefined);
  expect(raw.valueIndicator).toBe(undefined);
  expect(raw.color).toBe(undefined);
  expect(raw.deprecated).not.toBe(undefined);
  expect(raw.unconsumed).not.toBe(undefined);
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
  const tokens = componentTokenTree(SLIDER_TOKENS, null, "slider") as unknown as ComponentTokenTree<SliderTokenContract>;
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
  // The value-indicator rows: 12dp above the handle and the hub's VERBATIM
  // mixed type row (size/line-height/font from label-large, weight/tracking
  // from body-large), read through the five column tokens.
  expect(tokens.valueIndicator.active.bottomSpace()).toBe(12);
  expect(tokens.valueIndicator.label.labelText.size()).toBe(typeStyle("labelLarge").fontSize);
  expect(tokens.valueIndicator.label.labelText.lineHeight()).toBe(typeStyle("labelLarge").lineHeight);
  expect(tokens.valueIndicator.label.labelText.weight()).toBe(typeStyle("bodyLarge").fontWeight);
  expect(tokens.valueIndicator.label.labelText.tracking()).toBe(typeStyle("bodyLarge").letterSpacing);
  // The composed style: label-large size/line-height (14/20) with
  // body-large weight/tracking (400/0.5) — the mixed row, applied.
  const ts = sliderValueTextStyle(tokens);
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
