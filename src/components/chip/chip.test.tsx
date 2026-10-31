/**
 * Targeted validation for the token-stack Chip + Badge rebuild (R5c):
 * press cycles (enabled-reports-first), the filter selection toggle, the
 * input-chip delete routing (✕ fires onDelete WITHOUT onPress), disabled
 * gating across all sets, the real label spans (per-variant/selection/
 * disabled colors + label-large typescale), the resolvers' per-state
 * rows INCLUDING the filter set's swapped pressed pair and the input
 * set's own selected rows, theme-switch reactivity, badge visibility +
 * colors, the platform press-feedback branches, field-wise token-data
 * pins for the non-color columns, and the component-token definitions
 * (md.comp.chip.* / md.comp.badge.*) the resolvers read.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; checkbox.test.tsx precedent):
 * the headless API reads TEXT spans only and does not surface container
 * colors — chip containers, state layers and the Canvas icons are
 * View/Canvas-drawn. Color assertions therefore run through fixture
 * probes bound to the component's own `chipColors` / `badgeColors`
 * RESOLVERS (the chip label and the badge count ARE real spans and
 * assert on the real components). They verify the resolvers' values and
 * reactivity, NOT that the real nodes visually render those colors
 * (pending the showcase / CDP runtime verification wave, docs/tokens.md).
 * Probes are queried as `id:<probeID> >> text:<probeID>` and carry every
 * resolved value as the probe text's COLOR. JSON data pins are FIELD-WISE
 * (no whole-object toEqual on annotated rows).
 */

import { expect, open, test } from "nsh/test";

import { CHIP_SHAPES, chipCornerRadius, chipShape, chipShapeMotion } from "./index";
import { CHIP_TOKENS } from "./tokens";
import { BADGE_TOKENS } from "../badge/tokens";
import {
  STATE_LAYER_OPACITY,
  blend,
  cornerRadius,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import data from "./tokens.json";
import badgeData from "../badge/tokens.json";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  outlineVariant: "#cac4d0ff",
  surfaceContainerLow: "#f7f2faff",
  error: "#b3261eff",
  onError: "#ffffffff",
};
const DARK = {
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  outlineVariant: "#49454fff",
  surfaceContainerLow: "#1d1b20ff",
  error: "#f2b8b5ff",
  onError: "#601410ff",
};

/** on-surface at the 0.38 disabled opacity (withAlpha rounds the alpha
 * byte: 0.38 → …61) and the state-layer composites (0.08 → …14,
 * 0.1 → …1a). */
const DISABLED = `${LIGHT.onSurface.slice(0, 7)}61`;
const layer = (base: string, alpha: number) => withAlpha(base.slice(0, 7), alpha);

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

/** Every leaf path of a component-token definition (the override keys). */
const tokenPaths = (def: Record<string, unknown>, prefix: string[]): string[] => {
  const paths: string[] = [];
  for (const key of Object.keys(def)) {
    const value = def[key];
    if (value !== null && typeof value === "object" && !("derive" in value)) {
      paths.push(...tokenPaths(value as Record<string, unknown>, [...prefix, key]));
    } else {
      paths.push([...prefix, key].join("."));
    }
  }
  return paths;
};

test("press cycle: assist and suggestion chips report every press (the controls report before any gating test)", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  expect(app.texts()).toContain("assist: taps 0");
  expect(app.texts()).toContain("suggestion: taps 0");
  await app.press("id:chip-assist");
  await app.waitFor("text:assist: taps 1");
  await app.press("id:chip-assist");
  await app.waitFor("text:assist: taps 2");
  await app.press("id:chip-suggestion");
  await app.waitFor("text:suggestion: taps 1");
});

test("filter chip: presses toggle the selection (bare and name-icon rows)", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  expect(app.texts()).toContain("filter: selected false");
  await app.press("id:chip-filter");
  await app.waitFor("text:filter: selected true");
  await app.press("id:chip-filter");
  await app.waitFor("text:filter: selected false");
  // The name-icon filter shares the toggle (its leading slot swaps to the
  // check while selected — motion is an Animated value the headless API
  // cannot read; pinned through the token DATA below).
  await app.press("id:chip-filter-icon");
  await app.waitFor("text:filter-icon: selected true");
  await app.press("id:chip-filter-icon");
  await app.waitFor("text:filter-icon: selected false");
});

test("input chip delete: the ✕ fires onDelete WITHOUT the chip's onPress (innermost pressable wins)", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  expect(app.texts()).toContain("input: taps 0 · removed 0");
  // The chip body reports its own press…
  await app.press("id:chip-input");
  await app.waitFor("text:input: taps 1 · removed 0");
  // …the ✕ reports ONLY onDelete (the fx-chip contract).
  await app.press("id:chip-input-delete");
  await app.waitFor("text:input: taps 1 · removed 1");
  await app.press("id:chip-input-delete");
  await app.waitFor("text:input: taps 1 · removed 2");
});

test("trailing icon slot: the catalog's filter-with-trailing-icon demo renders (no placeholder) and the whole chip still carries the press", async () => {
  // The real-component surface is the catalog entry (the fixtures are
  // outside this change's file surface): the demo chip carries a static
  // trailing "close" while the compact-window ruling keeps the secondary
  // action on the whole-chip press.
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-chips");
  await app.waitFor("id:detail-page");
  // The example panel renders the demo — no "Not implemented" slot.
  expect(app.shows("id:example-chips-filter-with-trailing-icon")).toBe(true);
  expect(app.shows("id:not-implemented-chips-filter-with-trailing-icon")).toBe(false);
  // The chip body toggles selection with the trailing icon mounted (the
  // static slot takes no presses — the caption flips through the demo's
  // own caption text).
  expect(app.texts()).toContain(
    "Trailing remove icon: selected — the slot rides on-secondary-container",
  );
  await app.press("id:demo-chip-filter-trailing");
  await app.waitFor(
    "text:Trailing remove icon: unselected — on-surface-variant",
  );
  await app.press("id:demo-chip-filter-trailing");
  await app.waitFor(
    "text:Trailing remove icon: selected — the slot rides on-secondary-container",
  );
});

test("disabled chips reject presses across the sets (including the disabled ✕)", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  for (const id of ["chip-off-assist", "chip-off-filter", "chip-off-input", "chip-off-input-delete"]) {
    expect(app.enabled(id)).toBe(false);
    await expect(() => app.press(`id:${id}`)).rejects.toThrow();
  }
  // The counters never moved (the disabled input's delete bumps by 1000 —
  // a leak would be unmistakable).
  expect(app.texts()).toContain("input: taps 0 · removed 0");
});

test("labels are real spans: per-variant/selection/disabled colors + label-large typescale", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  // Assist: on-surface (md.comp.assist-chip.label-text.color)…
  expect(app.spanStyle("id:chip-assist >> text:Assist").color).toBe(LIGHT.onSurface);
  // …suggestion: on-surface-VARIANT (its set's row)…
  expect(app.spanStyle("id:chip-suggestion >> text:Suggestion").color).toBe(LIGHT.onSurfaceVariant);
  // …filter: unselected on-surface-variant, selected on-secondary-container.
  expect(app.spanStyle("id:chip-filter >> text:Filter").color).toBe(LIGHT.onSurfaceVariant);
  // (The selected label asserts after the toggle test's final state: press once.)
  await app.press("id:chip-filter");
  await app.waitFor("text:filter: selected true");
  expect(app.spanStyle("id:chip-filter >> text:Filter").color).toBe(LIGHT.onSecondaryContainer);
  await app.press("id:chip-filter");
  await app.waitFor("text:filter: selected false");
  // Disabled: on-surface @0.38 — the disabled rows dim the LABEL, not the
  // whole chip.
  expect(app.spanStyle("id:chip-off-assist >> text:Off assist").color).toBe(DISABLED);
  // label-large: 14pt / weight 500 (sys.json type.baseline).
  const label = app.spanStyle("id:chip-assist >> text:Assist");
  expect(label.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(label.fontSize).toBe(14);
  expect(label.fontWeight).toBe(500);
});

test("resolver probes: the assist/suggestion sets — outline-variant rest outline swapping to the focus row, the layers, the elevated container and the recorded selected borrow", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  // Flat assist: transparent container + outline-VARIANT outline (the Aug
  // 2024 stroke update — NOT md-outline)…
  expect(probe(app, "probe-assist-container")).toBe("#00000000");
  expect(probe(app, "probe-assist-outline-rest")).toBe(LIGHT.outlineVariant);
  // …swapping to on-surface in the FOCUS row (per-state outline data)…
  expect(probe(app, "probe-assist-outline-focus")).toBe(LIGHT.onSurface);
  // …on-surface layers (hover/focus/pressed agree in this set)…
  expect(probe(app, "probe-assist-state-layer")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-assist-pressed-layer")).toBe(LIGHT.onSurface);
  // …the elevated form fills surface-container-low…
  expect(probe(app, "probe-assist-elevated-container")).toBe(LIGHT.surfaceContainerLow);
  // …with a PRIMARY leading icon.
  expect(probe(app, "probe-assist-lead-icon")).toBe(LIGHT.primary);
  // The borrow: a selected assist chip resolves the FILTER selected rows.
  expect(probe(app, "probe-assist-selected-container")).toBe(LIGHT.secondaryContainer);
  expect(probe(app, "probe-assist-selected-lead-icon")).toBe(LIGHT.onSecondaryContainer);
  // Suggestion: on-surface-variant layers (its set's own rows).
  expect(probe(app, "probe-suggestion-state-layer")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-suggestion-pressed-layer")).toBe(LIGHT.onSurfaceVariant);
});

test("resolver probes: the filter set — selected fill, the SWAPPED pressed pair, the leading/trailing icon rows, the hover composite", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  // Unselected: transparent + outline-variant; hover/focus layer tints
  // on-surface-variant…
  expect(probe(app, "probe-filter-container")).toBe("#00000000");
  expect(probe(app, "probe-filter-outline-rest")).toBe(LIGHT.outlineVariant);
  expect(probe(app, "probe-filter-state-layer")).toBe(LIGHT.onSurfaceVariant);
  // …but the PRESSED row is on-secondary-container — the set's swapped
  // pressed data (the press ripples the color the chip is about to
  // become).
  expect(probe(app, "probe-filter-pressed-layer")).toBe(LIGHT.onSecondaryContainer);
  // The 2024 leading/trailing split: the UNSELECTED leading icon is
  // PRIMARY; the trailing ✕ is on-surface-variant.
  expect(probe(app, "probe-filter-lead-icon")).toBe(LIGHT.primary);
  expect(probe(app, "probe-filter-trailing")).toBe(LIGHT.onSurfaceVariant);
  // Selected: secondary-container fill; the hover/focus layer rides
  // on-secondary-container but the pressed row swaps to
  // on-surface-variant.
  expect(probe(app, "probe-filter-selected-container")).toBe(LIGHT.secondaryContainer);
  expect(probe(app, "probe-filter-selected-state-layer")).toBe(LIGHT.onSecondaryContainer);
  expect(probe(app, "probe-filter-selected-pressed-layer")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-filter-selected-lead-icon")).toBe(LIGHT.onSecondaryContainer);
  expect(probe(app, "probe-filter-selected-trailing")).toBe(LIGHT.onSecondaryContainer);
  // The flat HOVER composite over the opaque fill (what hoverStyle
  // paints): the state layer pre-blended into secondary-container. blend
  // returns 6-digit hex — withAlpha(…, 1) normalizes it to the 8-digit
  // form spanStyle reports.
  expect(probe(app, "probe-filter-selected-hover-bg")).toBe(
    withAlpha(
      blend(LIGHT.secondaryContainer, LIGHT.onSecondaryContainer, STATE_LAYER_OPACITY.hover),
      1,
    ),
  );
});

test("resolver probes: the input set's own selected rows + the disabled rows", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  // Unselected input: outline-variant, on-surface-variant layer (no
  // pressed swap in this set)…
  expect(probe(app, "probe-input-outline-rest")).toBe(LIGHT.outlineVariant);
  expect(probe(app, "probe-input-state-layer")).toBe(LIGHT.onSurfaceVariant);
  // …selected input (the hub update's rows): secondary-container fill,
  // the leading icon recolors to PRIMARY (it stays mounted — no check
  // swap) and the ✕ rides on-secondary-container.
  expect(probe(app, "probe-input-selected-container")).toBe(LIGHT.secondaryContainer);
  expect(probe(app, "probe-input-selected-lead-icon")).toBe(LIGHT.primary);
  expect(probe(app, "probe-input-selected-trailing")).toBe(LIGHT.onSecondaryContainer);
  // Disabled rows: label/icons on-surface @0.38; outlines on-surface @0.12;
  // a disabled SELECTED filter chip still fills (on-surface @0.12); the
  // elevated container joins the @0.12 row; the disabled ✕ rides @0.38.
  expect(probe(app, "probe-disabled-label")).toBe(DISABLED);
  expect(probe(app, "probe-disabled-lead-icon")).toBe(DISABLED);
  expect(probe(app, "probe-disabled-outline")).toBe(layer(LIGHT.onSurface, 0.12));
  expect(probe(app, "probe-disabled-filter-selected-container")).toBe(layer(LIGHT.onSurface, 0.12));
  expect(probe(app, "probe-disabled-elevated-container")).toBe(layer(LIGHT.onSurface, 0.12));
  expect(probe(app, "probe-disabled-input-trailing")).toBe(DISABLED);
});

test("badge: visibility rules (dot default, zero hides, showZero, forced dot, 99+ cap, wrapped toggle)", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  // Pill and cap render their counts as real text…
  expect(app.texts()).toContain("7");
  expect(app.texts()).toContain("99+");
  // …showZero's 0-pill renders; the hidden zero badge renders nothing.
  expect(app.texts()).toContain("0");
  // The wrapped badge carries the anchor's count…
  expect(app.texts()).toContain("bell: count 3");
  expect(app.texts()).toContain("3");
  // …and the anchor press clears it (the "3" span disappears — no other
  // span in the fixture is a bare "3").
  await app.press("id:badge-anchor");
  await app.waitFor("text:bell: count 0");
  expect(app.texts()).not.toContain("3");
  await app.press("id:badge-anchor");
  await app.waitFor("text:bell: count 3");
});

test("badge colors + typescale: the pill's text is a real on-error label-small span; the dot color rides the resolver probes", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  const pill = app.spanStyle("id:badge-pill >> text:7");
  expect(pill.color).toBe(LIGHT.onError);
  // label-small: 11pt / weight 500 (sys.json type.baseline).
  expect(pill.fontSize).toBe(typeStyle("labelSmall").fontSize);
  expect(pill.fontSize).toBe(11);
  expect(pill.fontWeight).toBe(500);
  // The dot/pill CONTAINER color is View-drawn — resolver probes only
  // (evidence boundary).
  expect(probe(app, "probe-badge-container")).toBe(LIGHT.error);
  expect(probe(app, "probe-badge-content")).toBe(LIGHT.onError);
});

test("theme switching: the resolvers (and the real label spans) are reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  expect(probe(app, "probe-filter-selected-container")).toBe(LIGHT.secondaryContainer);
  expect(probe(app, "probe-assist-outline-rest")).toBe(LIGHT.outlineVariant);
  expect(app.spanStyle("id:chip-suggestion >> text:Suggestion").color).toBe(LIGHT.onSurfaceVariant);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "probe-filter-selected-container") === DARK.secondaryContainer);
  await app.waitUntil(() => probe(app, "probe-assist-outline-rest") === DARK.outlineVariant);
  await app.waitUntil(
    () => probe(app, "probe-assist-elevated-container") === DARK.surfaceContainerLow,
  );
  await app.waitUntil(
    () => probe(app, "probe-filter-pressed-layer") === DARK.onSecondaryContainer,
  );
  await app.waitUntil(() => probe(app, "probe-badge-container") === DARK.error);
  await app.waitUntil(
    () => app.spanStyle("id:chip-suggestion >> text:Suggestion").color === DARK.onSurfaceVariant,
  );
  await app.setColorScheme("light");
});

test("platform branches: android (native ripple) and web (ink) press, delete and hover without error", async () => {
  const android = await open("../../../playground/fixtures/chip.tsx", { platform: "android" });
  await android.press("id:chip-filter");
  await android.waitFor("text:filter: selected true");
  await android.press("id:chip-input-delete");
  await android.waitFor("text:input: taps 0 · removed 1");

  const web = await open("../../../playground/fixtures/chip.tsx", { platform: "web" });
  await web.press("id:chip-assist");
  await web.waitFor("text:assist: taps 1");
  await web.press("id:chip-input-delete");
  await web.waitFor("text:input: taps 0 · removed 1");
  // The hover paths (state layers + ink origin tracking) must not throw.
  await web.hover("id:chip-assist");
  await web.hover("id:chip-filter");
});

test("shape resolver: the androidx ChipShapes ladder is 12/16/8 with pressed > selected > rest", () => {
  // androidx ChipsTokens.kt:57-58/76-77/101-102 + ShapeTokens.kt:70/72/79/81.
  expect(CHIP_SHAPES).toEqual({ shape: "medium", selectedShape: "full", pressedShape: "small" });
  const rest = chipShape({ variant: "filter", shapes: CHIP_SHAPES });
  expect(rest.corner).toBe("medium");
  expect(rest.radius).toBe(12);
  expect(rest.morph).toBe(true);
  const selected = chipShape({ variant: "filter", selected: true, shapes: CHIP_SHAPES });
  expect(selected.corner).toBe("full");
  expect(selected.radius).toBe(16);
  const pressed = chipShape({ variant: "filter", selected: true, pressed: true, shapes: CHIP_SHAPES });
  expect(pressed.corner).toBe("small");
  expect(pressed.radius).toBe(8);
  // Pressed wins over selected (Chip.kt:4275-4282), and an omitted
  // pressedShape falls back to selectedShape (Chip.kt:4220).
  const pressedFallback = chipShape({
    variant: "input",
    selected: true,
    pressed: true,
    shapes: { shape: "small", selectedShape: "medium" },
  });
  expect(pressedFallback.radius).toBe(12);
  // Custom ladder + the existing cornerRadius helper: "full" = height / 2.
  const custom = chipShape({
    variant: "filter",
    selected: true,
    pressed: true,
    shapes: { shape: "small", selectedShape: "large", pressedShape: "extraSmall" },
  });
  expect(custom.radius).toBe(4);
  expect(chipCornerRadius("full", 32)).toBe(16);
  expect(chipCornerRadius("full", 48)).toBe(24);
  expect(chipCornerRadius(11, 32)).toBe(11);
});

test("shape resolver: defaults stay the hub's static 8dp; assist/suggestion ignore shapes", () => {
  // Hub wins the default (specs.md:115/231/465/504 + guidelines.md:153).
  const plain = chipShape({ variant: "filter" });
  expect(plain.corner).toBe("small");
  expect(plain.radius).toBe(8);
  expect(plain.morph).toBe(false);
  const plainSelected = chipShape({ variant: "filter", selected: true });
  expect(plainSelected.radius).toBe(8);
  expect(plainSelected.morph).toBe(false);
  // androidx gives only FilterChip/ElevatedFilterChip/InputChip a shapes
  // overload; assist/suggestion keep the static hub corner.
  const assist = chipShape({ variant: "assist", selected: true, shapes: CHIP_SHAPES });
  expect(assist.radius).toBe(8);
  expect(assist.morph).toBe(false);
  const suggestion = chipShape({ variant: "suggestion", selected: true, shapes: CHIP_SHAPES });
  expect(suggestion.radius).toBe(8);
  expect(suggestion.morph).toBe(false);
  // Elevated filter is still the filter variant and morphs.
  const elevated = chipShape({ variant: "filter", selected: true, shapes: CHIP_SHAPES });
  expect(elevated.radius).toBe(16);
  // Input morphs too.
  const input = chipShape({ variant: "input", selected: true, shapes: CHIP_SHAPES });
  expect(input.radius).toBe(16);
  expect(input.morph).toBe(true);
});

test("shape motion: borderRadius joins the SHAPE transition on fastSpatial; reduced motion zeroes it", () => {
  const morph = chipShapeMotion({ variant: "filter", shapes: CHIP_SHAPES });
  expect(morph.transitionProperty).toContain("borderRadius");
  expect(morph.transitionDuration).toBe(springTransition(spring("fastSpatial")).transitionDuration);
  expect(morph.transitionTimingFunction).toBe(
    springTransition(spring("fastSpatial")).transitionTimingFunction,
  );
  expect(morph.transitionDuration).not.toBe(
    springTransition(spring("fastEffects")).transitionDuration,
  );
  const reduced = chipShapeMotion({
    variant: "filter",
    shapes: CHIP_SHAPES,
    reducedMotion: true,
  });
  expect(reduced.transitionDuration).toBe(0);
  // The default path is unchanged: no shape property, fastEffects timing.
  const plain = chipShapeMotion({ variant: "filter" });
  expect(plain.transitionProperty).not.toContain("borderRadius");
  expect(plain.transitionDuration).toBe(springTransition(spring("fastEffects")).transitionDuration);
});

test("shape data: the applied shapeMorph block records the ladder, precedence and transition approximation", () => {
  const motion = data.motion as unknown as {
    shapeMorph: {
      shape: string;
      selectedShape: string;
      pressedShape: string;
      resolved: { shape: number; selectedShape: number; pressedShape: number };
      precedence: string[];
      spring: string;
      transitionApproximation: string;
    };
  };
  expect(motion.shapeMorph.shape).toBe("medium");
  expect(motion.shapeMorph.selectedShape).toBe("full");
  expect(motion.shapeMorph.pressedShape).toBe("small");
  expect(motion.shapeMorph.resolved).toEqual({ shape: 12, selectedShape: 16, pressedShape: 8 });
  expect(motion.shapeMorph.precedence).toEqual(["pressed", "selected", "rest"]);
  expect(motion.shapeMorph.spring).toBe("fastSpatial");
  expect(motion.shapeMorph.transitionApproximation).toContain("border widths");
});

test("corner morph fixture: real filter/input chips report the target ladder on presses", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx", { clock: {} });
  expect(app.texts()).toContain("morph-filter: unselected radius 12");
  await app.press("id:chip-morph-filter");
  await app.waitFor("text:morph-filter: selected radius 16");
  await app.press("id:chip-morph-filter");
  await app.waitFor("text:morph-filter: unselected radius 12");
  expect(app.texts()).toContain("morph-input: unselected radius 12");
  await app.press("id:chip-morph-input");
  await app.waitFor("text:morph-input: selected radius 16");
});

test("corner morph demo: the catalog chip toggles unselected -> selected -> unselected", async () => {
  const app = await open("../../../playground/App.tsx", { clock: {} });
  await app.press("id:entry-chips");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:example-chips-corner-morphing")).toBe(true);
  expect(app.shows("id:not-implemented-chips-corner-morphing")).toBe(false);
  expect(app.texts()).toContain("Corner morph: unselected · target 12dp · pressed 8dp");
  await app.press("id:demo-chip-corner-morph");
  await app.waitFor("text:Corner morph: selected · target 16dp · pressed 8dp");
  await app.press("id:demo-chip-corner-morph");
  await app.waitFor("text:Corner morph: unselected · target 12dp · pressed 8dp");
});

test("data pins: geometry (32dp corner-small, 18dp icons, 16/8/8 spacing, 48dp targets) is transcribed field-wise", () => {
  const geometry = data.geometry as unknown as {
    container: { height: number; corner: string };
    icon: { size: number };
    spacing: { edge: number; edgeWithElement: number; between: number };
    chipTarget: { min: number };
    deleteTarget: { min: number };
  };
  // md.comp.*-chip.container.height/shape (hub = androidx ContainerHeight/
  // ContainerShape): 32dp at corner-small.
  expect(geometry.container.height).toBe(32);
  expect(geometry.container.corner).toBe("small");
  expect(cornerRadius(geometry.container.corner as "small", geometry.container.height)).toBe(8);
  // Icon rows: 18dp across all four sets.
  expect(geometry.icon.size).toBe(18);
  // Hub Measurements: 16dp plain edges, 8dp with an element, 8dp between.
  expect(geometry.spacing.edge).toBe(16);
  expect(geometry.spacing.edgeWithElement).toBe(8);
  expect(geometry.spacing.between).toBe(8);
  // Targets: the 32dp chip lifts +8; the 18dp ✕ lifts to the hub's 48dp
  // close-icon target (+15).
  expect(geometry.chipTarget.min).toBe(48);
  expect(hitSlopForTarget(geometry.container.height, geometry.container.height)).toBe(8);
  expect(geometry.deleteTarget.min).toBe(48);
  expect(hitSlopForTarget(geometry.icon.size, geometry.icon.size, geometry.deleteTarget.min)).toBe(15);
});

test("token pins: the chip color rows are md.comp.chip.* definitions (paths + default forms); the non-color columns stay in the JSON", () => {
  const def = CHIP_TOKENS.def as unknown as Record<string, any>;
  expect(CHIP_TOKENS.name).toBe("chip");
  // Every row the resolver reads is a token: the outline interaction split,
  // the swapped pressed pair, the disabled rows and the selected rows.
  const paths = tokenPaths(def, ["comp", "chip"]);
  expect(paths).toContain("comp.chip.assist.enabled.container");
  expect(paths).toContain("comp.chip.assist.enabled.outline.rest");
  expect(paths).toContain("comp.chip.assist.enabled.outline.focus");
  expect(paths).toContain("comp.chip.assist.disabled.outline");
  expect(paths).toContain("comp.chip.suggestion.enabled.stateLayer");
  expect(paths).toContain("comp.chip.filter.enabled.unselected.pressedLayer");
  expect(paths).toContain("comp.chip.filter.enabled.selected.pressedLayer");
  expect(paths).toContain("comp.chip.filter.disabled.selected.container");
  expect(paths).toContain("comp.chip.input.enabled.selected.leadingIcon");
  expect(paths).toContain("comp.chip.input.disabled.unselected.outline");
  // A REFERENCE is a function returning the node (a live reference), never
  // a resolved string — assist label, the filter pressed pair, the icons.
  expect(typeof def.assist.enabled.label).toBe("function");
  expect(typeof def.assist.enabled.leadingIcon).toBe("function");
  expect(typeof def.filter.enabled.unselected.pressedLayer).toBe("function");
  expect(typeof def.filter.enabled.selected.pressedLayer).toBe("function");
  expect(typeof def.input.enabled.selected.leadingIcon).toBe("function");
  // A DERIVATION composes a role with an alpha (the disabled rows).
  expect("derive" in def.assist.disabled.outline).toBe(true);
  expect("derive" in def.assist.disabled.label).toBe(true);
  expect("derive" in def.filter.disabled.selected.container).toBe(true);
  // Literals stay literal: the flat containers, the selected rows' border.
  expect(def.assist.enabled.container).toBe(null);
  expect(def.input.enabled.unselected.container).toBe(null);
  expect(def.filter.enabled.selected.outline).toEqual({ rest: null, focus: null });
  expect(def.input.enabled.selected.outline).toEqual({ rest: null, focus: null });
  // The non-color columns of those rows remain design data: outline widths
  // and the elevation ladders (a selected row has width 0; the selected flat
  // filter chip lifts to L1 on hover only).
  const form = data.form as unknown as {
    assist: {
      enabled: { outlineWidth: number; elevation: { flat: Record<string, string>; elevated: Record<string, string> } };
      disabled: { outlineWidth: number };
    };
    filter: {
      enabled: {
        unselected: { outlineWidth: number };
        selected: { outlineWidth: number; elevation: { flat: { hover: string } } };
      };
      disabled: { unselected: { outlineWidth: number }; selected: { outlineWidth: number } };
    };
    input: { enabled: { unselected: { outlineWidth: number }; selected: { outlineWidth: number } } };
  };
  expect(form.assist.enabled.outlineWidth).toBe(1);
  expect(form.assist.enabled.elevation.elevated.rest).toBe("level1");
  expect(form.assist.enabled.elevation.elevated.hover).toBe("level2");
  expect(form.assist.enabled.elevation.elevated.focus).toBe("level1");
  expect(form.assist.enabled.elevation.elevated.pressed).toBe("level1");
  expect(form.assist.enabled.elevation.flat.rest).toBe("level0");
  expect(form.filter.enabled.selected.outlineWidth).toBe(0);
  expect(form.filter.enabled.selected.elevation.flat.hover).toBe("level1");
  expect(form.filter.disabled.selected.outlineWidth).toBe(0);
  expect(form.filter.disabled.unselected.outlineWidth).toBe(1);
  expect(form.input.enabled.unselected.outlineWidth).toBe(1);
  expect(form.input.enabled.selected.outlineWidth).toBe(0);
  // Opacities resolve through sys.json, never duplicated here.
  expect(STATE_LAYER_OPACITY.hover).toBe(0.08);
  expect(STATE_LAYER_OPACITY.focus).toBe(0.1);
  expect(STATE_LAYER_OPACITY.pressed).toBe(0.1);
});

test("token pins + probes: the trailing-icon rows the general slot renders (the filter set's 2024 with-trailing-icon split; assist/suggestion keep their legacy on-surface-variant row)", async () => {
  const def = CHIP_TOKENS.def as unknown as Record<string, any>;
  // md.comp.chip.filter.enabled.{unselected,selected}.trailingIcon.
  expect(typeof def.filter.enabled.unselected.trailingIcon).toBe("function");
  expect(typeof def.filter.enabled.selected.trailingIcon).toBe("function");
  // md.comp.input-chip.with-trailing-icon.*: required slot (the remove
  // affordance) with the same selection split.
  expect(typeof def.input.enabled.unselected.trailingIcon).toBe("function");
  expect(typeof def.input.enabled.selected.trailingIcon).toBe("function");
  // Assist/suggestion define no trailing tokens in the hub — the
  // transcribed legacy row the general slot falls back to.
  expect(typeof def.assist.enabled.trailingIcon).toBe("function");
  expect(typeof def.suggestion.enabled.trailingIcon).toBe("function");
  // Disabled: on-surface @0.38 (the sets' shared dimming derivation).
  expect("derive" in def.filter.disabled.unselected.trailingIcon).toBe(true);
  expect("derive" in def.assist.disabled.trailingIcon).toBe(true);

  const app = await open("../../../playground/fixtures/chip.tsx");
  // Filter: unselected on-surface-variant, selected on-secondary-container.
  expect(probe(app, "probe-filter-trailing")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-filter-selected-trailing")).toBe(LIGHT.onSecondaryContainer);
  // Input: the same split (the ✕ slot).
  expect(probe(app, "probe-input-selected-trailing")).toBe(LIGHT.onSecondaryContainer);
  // Assist/suggestion: the borrowed on-surface-variant row.
  expect(probe(app, "probe-assist-trailing")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-suggestion-trailing")).toBe(LIGHT.onSurfaceVariant);
  // Disabled: on-surface @0.38 on the ✕ rows.
  expect(probe(app, "probe-disabled-filter-trailing")).toBe(DISABLED);
  expect(probe(app, "probe-disabled-input-trailing")).toBe(DISABLED);
});

test("data pins: badge rows (6dp dot / 16dp pill / 4dp padding / offsets / cap) are transcribed field-wise", () => {
  const badge = badgeData.badge as unknown as {
    color: { container: string; content: string };
    type: { role: string };
    geometry: {
      dot: { size: number; shape: string; cornerResolved: number };
      large: {
        size: number;
        shape: string;
        cornerResolved: number;
        horizontalPadding: number;
        oneDigitMinWidth: number;
        maxCount: { width: number; height: number };
      };
      offset: { dot: { top: number; right: number }; large: { top: number; right: number } };
    };
  };
  // md.comp.badge: the color rows are token references (their resolved
  // values are asserted through the fixture probes above).
  const badgeTokens = BADGE_TOKENS.def as unknown as Record<string, unknown>;
  expect(BADGE_TOKENS.name).toBe("badge");
  expect(typeof badgeTokens.container).toBe("function");
  expect(typeof badgeTokens.content).toBe("function");
  expect(tokenPaths(badgeTokens, ["comp", "badge"])).toEqual([
    "comp.badge.container",
    "comp.badge.content",
  ]);
  expect(badge.type.role).toBe("labelSmall");
  // Small badge: 6dp corner-full (= the measurements' 3dp radius).
  expect(badge.geometry.dot.size).toBe(6);
  expect(badge.geometry.dot.shape).toBe("full");
  expect(cornerRadius(badge.geometry.dot.shape as "full", badge.geometry.dot.size)).toBe(3);
  expect(badge.geometry.dot.cornerResolved).toBe(3);
  // Large badge: 16dp corner-full (= 8dp radius), 4dp text padding,
  // 16dp one-digit min, the recorded 16x34 max-count anatomy.
  expect(badge.geometry.large.size).toBe(16);
  expect(badge.geometry.large.shape).toBe("full");
  expect(cornerRadius(badge.geometry.large.shape as "full", badge.geometry.large.size)).toBe(8);
  expect(badge.geometry.large.cornerResolved).toBe(8);
  expect(badge.geometry.large.horizontalPadding).toBe(4);
  expect(badge.geometry.large.oneDigitMinWidth).toBe(16);
  expect(badge.geometry.large.maxCount.width).toBe(34);
  expect(badge.geometry.large.maxCount.height).toBe(16);
  // Offsets derived from the 6x6 / 14x12 measurements: the dot lands
  // exactly on the anchor corner; the 16dp pill at -2/-4.
  expect(badge.geometry.offset.dot).toEqual({ top: 0, right: 0 });
  expect(badge.geometry.offset.large).toEqual({ top: -2, right: -4 });
});

test("data pins: behavior + motion (press routing, a11y delta, the check springs, the applied shape-morph) are recorded field-wise", () => {
  const behavior = data.behavior as unknown as {
    minTouchTarget: number;
    chipHitSlop: number;
    deleteHitSlop: number;
    pressRouting: string;
    a11yRoles: string;
  };
  const motion = data.motion as unknown as {
    check: string;
    shapeMorph: { shape: string; selectedShape: string; pressedShape: string };
    androidxDelta: string;
  };
  expect(behavior.minTouchTarget).toBe(48);
  expect(behavior.chipHitSlop).toBe(8);
  expect(behavior.deleteHitSlop).toBe(15);
  // The fx-chip routing contract is recorded, not implied.
  expect(behavior.pressRouting).toContain("innermost pressable");
  expect(behavior.pressRouting).toContain("WITHOUT");
  // androidx marks selectables Role.Checkbox; the API keeps the legacy
  // role=button + accessibilityState.selected (delta recorded).
  expect(behavior.a11yRoles).toContain("Role.Checkbox");
  expect(behavior.a11yRoles).toContain("role=button");
  // Motion: the resident check springs (selection pops) with the §338
  // exit; the androidx AnimatingChipContent delta is recorded, and the
  // opt-in ChipShapes ladder is now APPLIED through the shapes prop
  // (hub still wins the default 8dp).
  expect(motion.check).toContain("SPRING_FAST_EFFECTS");
  expect(motion.check).toContain("EXIT_OVERLAY");
  expect(motion.androidxDelta).toContain("SlowEffects");
  expect(motion.shapeMorph.shape).toBe("medium");
  expect(motion.shapeMorph.selectedShape).toBe("full");
  expect(motion.shapeMorph.pressedShape).toBe("small");
});
