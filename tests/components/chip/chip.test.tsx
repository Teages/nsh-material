/**
 * Targeted validation for the token-stack Chip rebuild (R5c):
 * press cycles (enabled-reports-first), the filter selection toggle, the
 * input-chip delete routing (✕ fires onDelete WITHOUT onPress), disabled
 * gating across all sets, the real label spans (per-variant/selection/
 * disabled colors + label-large typescale), the resolvers' per-state
 * rows INCLUDING the filter set's swapped pressed pair and the input
 * set's own selected rows, theme-switch reactivity, the platform
 * press-feedback branches, field-wise token-data pins for the non-color
 * columns, and the component-token definition (md.comp.chip.*) the
 * resolvers read.
 *
 * The BADGE has its own suite (`../badge/badge.test.tsx`): both components
 * share the chip catalog screen (`playground/fixtures/chip.tsx`) but not a
 * token set, so each suite pins only its own data.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; checkbox.test.tsx precedent):
 * the headless API reads TEXT spans only and does not surface container
 * colors — chip containers, state layers and the Canvas icons are
 * View/Canvas-drawn. Color assertions therefore run through fixture
 * probes bound to the component's own `chipColors` state resolver and the
 * badge token nodes (the chip label and the badge count ARE real spans and
 * assert on the real components). They verify those values and
 * reactivity, NOT that the real nodes visually render those colors
 *.
 * Probes are queried as `id:<probeID> >> text:<probeID>` and carry every
 * resolved value as the probe text's COLOR. JSON data pins are FIELD-WISE
 * (no whole-object toEqual on annotated rows).
 */

import { expect, open, test } from "nsh/test";

import {
  CHIP_SHAPES,
  chipContainer,
  chipCornerRadius,
  chipFocusIndicator,
  chipIconSize,
  chipShape,
  chipShapeMotion,
  type ChipTokenTrees,
} from "../../../src/components/chip/index";
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,
  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,
  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,
  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,
} from "../../../src/components/chip/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { tokenPath } from "../../../src/foundation/material-theme";
import {
  STATE_LAYER_OPACITY,
  blend,
  cornerRadius,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../../src/foundation/theme";
import data from "../../../src/components/chip/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  secondary: "#625b71",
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

/** The four component-token trees (one registration namespace per hub set),
 * built from the definitions at the baseline scope — the same shape the
 * component/fixture bind through `useCompTokens`, but readable without a
 * mounting component so the data pins stay pure. */
const TREE = {
  assist: componentTokenTree(ASSIST_CHIP_TOKENS, null, ASSIST_CHIP_TOKEN_NAME),
  filter: componentTokenTree(FILTER_CHIP_TOKENS, null, FILTER_CHIP_TOKEN_NAME),
  input: componentTokenTree(INPUT_CHIP_TOKENS, null, INPUT_CHIP_TOKEN_NAME),
  suggestion: componentTokenTree(SUGGESTION_CHIP_TOKENS, null, SUGGESTION_CHIP_TOKEN_NAME),
};

/** The four `container.{shape,height}` rows (the shape resolver's input). */
const CONTAINER = {
  assist: chipContainer(TREE, "assist"),
  filter: chipContainer(TREE, "filter"),
  input: chipContainer(TREE, "input"),
  suggestion: chipContainer(TREE, "suggestion"),
};

/** `chipShape` bound to the variant's own container row. */
const shapeOf = (state: Parameters<typeof chipShape>[0]) =>
  chipShape(state, CONTAINER[(state.variant ?? "assist") as keyof typeof CONTAINER]);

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
  // 2024 stroke update — NOT outline)…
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
  const rest = shapeOf({ variant: "filter", shapes: CHIP_SHAPES });
  expect(rest.corner).toBe("medium");
  expect(rest.radius).toBe(12);
  expect(rest.morph).toBe(true);
  const selected = shapeOf({ variant: "filter", selected: true, shapes: CHIP_SHAPES });
  expect(selected.corner).toBe("full");
  expect(selected.radius).toBe(16);
  const pressed = shapeOf({ variant: "filter", selected: true, pressed: true, shapes: CHIP_SHAPES });
  expect(pressed.corner).toBe("small");
  expect(pressed.radius).toBe(8);
  // Pressed wins over selected (Chip.kt:4275-4282), and an omitted
  // pressedShape falls back to selectedShape (Chip.kt:4220).
  const pressedFallback = shapeOf({
    variant: "input",
    selected: true,
    pressed: true,
    shapes: { shape: "small", selectedShape: "medium" },
  });
  expect(pressedFallback.radius).toBe(12);
  // Custom ladder + the existing cornerRadius helper: "full" = height / 2.
  const custom = shapeOf({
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
  const plain = shapeOf({ variant: "filter" });
  expect(plain.corner).toBe("small");
  expect(plain.radius).toBe(8);
  expect(plain.morph).toBe(false);
  const plainSelected = shapeOf({ variant: "filter", selected: true });
  expect(plainSelected.radius).toBe(8);
  expect(plainSelected.morph).toBe(false);
  // androidx gives only FilterChip/ElevatedFilterChip/InputChip a shapes
  // overload; assist/suggestion keep the static hub corner.
  const assist = shapeOf({ variant: "assist", selected: true, shapes: CHIP_SHAPES });
  expect(assist.radius).toBe(8);
  expect(assist.morph).toBe(false);
  const suggestion = shapeOf({ variant: "suggestion", selected: true, shapes: CHIP_SHAPES });
  expect(suggestion.radius).toBe(8);
  expect(suggestion.morph).toBe(false);
  // Elevated filter is still the filter variant and morphs.
  const elevated = shapeOf({ variant: "filter", selected: true, shapes: CHIP_SHAPES });
  expect(elevated.radius).toBe(16);
  // Input morphs too.
  const input = shapeOf({ variant: "input", selected: true, shapes: CHIP_SHAPES });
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

test("data pins: the container shape/height and icon sizes are TOKEN rows; the 16/8/8 paddings and 48dp targets stay measurements", () => {
  // md.comp.*-chip.container.{height,shape} (hub = androidx ContainerHeight/
  // ContainerShape) — one row per set, all 32dp at corner-small.
  for (const c of [CONTAINER.assist, CONTAINER.filter, CONTAINER.input, CONTAINER.suggestion]) {
    expect(c.height).toBe(32);
    expect(c.shape).toBe("small");
    expect(cornerRadius(c.shape, c.height)).toBe(8);
  }
  // The 18dp icon rows: assist/filter print with-icon.icon.size, suggestion/
  // input print the with-leading-icon / with-trailing-icon sizes.
  expect(chipIconSize(TREE, "assist")).toBe(18);
  expect(chipIconSize(TREE, "suggestion")).toBe(18);
  expect(chipIconSize(TREE, "filter")).toBe(18);
  expect(chipIconSize(TREE, "input")).toBe(18);
  expect(TREE.input.withTrailingIcon.trailingIcon.size()).toBe(18);
  // Hub Measurements (NON-token data — the only geometry left in the JSON):
  // 16dp plain edges, 8dp with an element, 8dp between.
  const geometry = data.geometry as unknown as {
    spacing: { edge: number; edgeWithElement: number; between: number };
    chipTarget: { min: number };
    deleteTarget: { min: number };
  };
  expect(geometry.spacing.edge).toBe(16);
  expect(geometry.spacing.edgeWithElement).toBe(8);
  expect(geometry.spacing.between).toBe(8);
  // Targets: the 32dp chip lifts +8; the 18dp ✕ lifts to the hub's 48dp
  // close-icon target (+15).
  expect(geometry.chipTarget.min).toBe(48);
  expect(hitSlopForTarget(CONTAINER.assist.height, CONTAINER.assist.height)).toBe(8);
  expect(geometry.deleteTarget.min).toBe(48);
  expect(
    hitSlopForTarget(chipIconSize(TREE, "input"), chipIconSize(TREE, "input"), geometry.deleteTarget.min),
  ).toBe(15);
  // No row value is duplicated in the JSON any more.
  const raw = data as unknown as Record<string, unknown>;
  expect("container" in geometry).toBe(false);
  expect("icon" in geometry).toBe(false);
  expect("form" in raw).toBe(false);
});

test("token pins: the four hub sets are addressable under their own namespaces (md.comp.assistChip / filterChip / inputChip / suggestionChip)", () => {
  // ── Assist: the flat/elevated rows, the typography row, the icon slot and
  // the per-interaction state layers.
  expect(tokenPath(TREE.assist.container.height)).toBe("comp.assistChip.container.height");
  expect(tokenPath(TREE.assist.container.shape)).toBe("comp.assistChip.container.shape");
  expect(tokenPath(TREE.assist.flat.outline.color)).toBe("comp.assistChip.flat.outline.color");
  expect(tokenPath(TREE.assist.flat.outline.width)).toBe("comp.assistChip.flat.outline.width");
  expect(tokenPath(TREE.assist.flat.focus.outline.color)).toBe(
    "comp.assistChip.flat.focus.outline.color",
  );
  expect(tokenPath(TREE.assist.elevated.hover.container.elevation)).toBe(
    "comp.assistChip.elevated.hover.container.elevation",
  );
  expect(tokenPath(TREE.assist.labelText.type)).toBe("comp.assistChip.labelText.type");
  expect(tokenPath(TREE.assist.labelText.size)).toBe("comp.assistChip.labelText.size");
  expect(tokenPath(TREE.assist.hover.stateLayer.opacity)).toBe(
    "comp.assistChip.hover.stateLayer.opacity",
  );
  expect(tokenPath(TREE.assist.withIcon.icon.size)).toBe("comp.assistChip.withIcon.icon.size");
  expect(tokenPath(TREE.assist.disabled.labelText.opacity)).toBe(
    "comp.assistChip.disabled.labelText.opacity",
  );
  // ── Suggestion: the hub's with-leading-icon slot names.
  expect(tokenPath(TREE.suggestion.withLeadingIcon.leadingIcon.color)).toBe(
    "comp.suggestionChip.withLeadingIcon.leadingIcon.color",
  );
  expect(tokenPath(TREE.suggestion.flat.focus.outline.color)).toBe(
    "comp.suggestionChip.flat.focus.outline.color",
  );
  // ── Filter: the selection split, the swapped pressed rows and the
  // leading/trailing icon rows.
  expect(tokenPath(TREE.filter.flat.unselected.outline.width)).toBe(
    "comp.filterChip.flat.unselected.outline.width",
  );
  expect(tokenPath(TREE.filter.flat.selected.container.color)).toBe(
    "comp.filterChip.flat.selected.container.color",
  );
  expect(tokenPath(TREE.filter.unselected.pressed.stateLayer.color)).toBe(
    "comp.filterChip.unselected.pressed.stateLayer.color",
  );
  expect(tokenPath(TREE.filter.selected.pressed.stateLayer.color)).toBe(
    "comp.filterChip.selected.pressed.stateLayer.color",
  );
  expect(tokenPath(TREE.filter.withLeadingIcon.selected.leadingIcon.color)).toBe(
    "comp.filterChip.withLeadingIcon.selected.leadingIcon.color",
  );
  expect(tokenPath(TREE.filter.withTrailingIcon.unselected.trailingIcon.color)).toBe(
    "comp.filterChip.withTrailingIcon.unselected.trailingIcon.color",
  );
  expect(tokenPath(TREE.filter.elevated.disabled.container.opacity)).toBe(
    "comp.filterChip.elevated.disabled.container.opacity",
  );
  // ── Input: its own selected/unselected rows and the avatar rows.
  expect(tokenPath(TREE.input.unselected.outline.width)).toBe(
    "comp.inputChip.unselected.outline.width",
  );
  expect(tokenPath(TREE.input.selected.container.color)).toBe(
    "comp.inputChip.selected.container.color",
  );
  expect(tokenPath(TREE.input.selected.focus.stateLayer.opacity)).toBe(
    "comp.inputChip.selected.focus.stateLayer.opacity",
  );
  expect(tokenPath(TREE.input.disabled.selected.container.opacity)).toBe(
    "comp.inputChip.disabled.selected.container.opacity",
  );
  expect(tokenPath(TREE.input.withTrailingIcon.selected.trailingIcon.color)).toBe(
    "comp.inputChip.withTrailingIcon.selected.trailingIcon.color",
  );
  expect(tokenPath(TREE.input.withAvatar.avatar.size)).toBe("comp.inputChip.withAvatar.avatar.size");

  // ── Default forms: references stay node-returning functions; the disabled
  // color+opacity pairs stay TWO leaves; the typography aggregate is derived.
  const assistDef = ASSIST_CHIP_TOKENS as unknown as Record<string, any>;
  const filterDef = FILTER_CHIP_TOKENS as unknown as Record<string, any>;
  const inputDef = INPUT_CHIP_TOKENS as unknown as Record<string, any>;
  expect(typeof assistDef.flat.outline.color).toBe("function");
  expect(typeof assistDef.labelText.type).toBe("object");
  expect("derive" in assistDef.labelText.type).toBe(true);
  expect(typeof assistDef.disabled.labelText.color).toBe("function");
  expect(assistDef.disabled.labelText.opacity).toBe(0.38);
  expect(typeof assistDef.withTrailingIcon.trailingIcon.color).toBe("function");
  expect("derive" in filterDef.labelText.type).toBe(true);
  expect("derive" in inputDef.labelText.type).toBe(true);
  // Literals stay literal: geometry rows, the outline widths, the null-free
  // selected borders.
  expect(assistDef.container.height).toBe(32);
  expect(assistDef.container.shape).toBe("small");
  expect(assistDef.flat.outline.width).toBe(1);
  expect(filterDef.flat.unselected.outline.width).toBe(1);
  expect(filterDef.flat.selected.outline.width).toBe(0);
  expect(inputDef.unselected.outline.width).toBe(1);
  expect(inputDef.selected.outline.width).toBe(0);

  // ── Values that reference the system rows resolve through the SAME tree
  // the component reads (an override would move them).
  expect(TREE.assist.flat.container.elevation().dp).toBe(0);
  expect(TREE.assist.elevated.container.elevation().dp).toBe(1);
  expect(TREE.assist.elevated.hover.container.elevation().dp).toBe(3);
  expect(TREE.assist.elevated.focus.container.elevation().dp).toBe(1);
  expect(TREE.filter.flat.unselected.hover.container.elevation().dp).toBe(0);
  expect(TREE.filter.flat.selected.hover.container.elevation().dp).toBe(1);
  expect(TREE.assist.hover.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.hover);
  expect(TREE.assist.focus.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.focus);
  expect(TREE.assist.pressed.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.pressed);
  expect(TREE.assist.dragged.stateLayer.opacity()).toBe(0.16);
  // The label TYPOGRAPHY aggregate is the five label-large columns.
  const typed = TREE.filter.labelText.type();
  const label = typeStyle("labelLarge");
  expect(typed.fontSize).toBe(label.fontSize);
  expect(typed.lineHeight).toBe(label.lineHeight);
  expect(typed.fontWeight).toBe(label.fontWeight);
  expect(typed.letterSpacing).toBe(label.letterSpacing);
  // The focus-indicator thickness/offset stay the addressable NULL rows.
  expect(TREE.assist.focus.indicator.color()).toBe(LIGHT.secondary);
  expect(TREE.assist.focus.indicator.thickness()).toBe(null);
  expect(TREE.assist.focus.indicator.outline.offset()).toBe(null);
});

test("token pins + probes: the trailing-icon rows the general slot renders (the filter set's 2024 with-trailing-icon split; assist/suggestion keep their legacy on-surface-variant row)", async () => {
  const filterDef = FILTER_CHIP_TOKENS as unknown as Record<string, any>;
  const inputDef = INPUT_CHIP_TOKENS as unknown as Record<string, any>;
  const assistDef = ASSIST_CHIP_TOKENS as unknown as Record<string, any>;
  const suggestionDef = SUGGESTION_CHIP_TOKENS as unknown as Record<string, any>;
  // md.comp.filter-chip.with-trailing-icon.*: the 2024 selection split.
  expect(typeof filterDef.withTrailingIcon.unselected.trailingIcon.color).toBe("function");
  expect(typeof filterDef.withTrailingIcon.selected.trailingIcon.color).toBe("function");
  // md.comp.input-chip.with-trailing-icon.*: required slot (the remove
  // affordance) with the same selection split.
  expect(typeof inputDef.withTrailingIcon.unselected.trailingIcon.color).toBe("function");
  expect(typeof inputDef.withTrailingIcon.selected.trailingIcon.color).toBe("function");
  // Assist/suggestion define no trailing tokens in the hub — their general
  // slot reads the explicit COMPONENT-EXTENSION rows.
  expect(typeof assistDef.withTrailingIcon.trailingIcon.color).toBe("function");
  expect(typeof suggestionDef.withTrailingIcon.trailingIcon.color).toBe("function");
  // Disabled: on-surface + a separate 0.38 opacity leaf.
  expect(filterDef.withTrailingIcon.disabled.trailingIcon.opacity).toBe(0.38);
  expect(assistDef.withTrailingIcon.disabled.trailingIcon.opacity).toBe(0.38);
  expect(tokenPath(TREE.filter.withTrailingIcon.disabled.trailingIcon.color)).toBe(
    "comp.filterChip.withTrailingIcon.disabled.trailingIcon.color",
  );
  expect(tokenPath(TREE.assist.withTrailingIcon.disabled.trailingIcon.opacity)).toBe(
    "comp.assistChip.withTrailingIcon.disabled.trailingIcon.opacity",
  );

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

test("theme override: a typography column, a geometry row and a state-layer opacity reach the real consumers", async () => {
  const app = await open("../../../playground/fixtures/chip-override.tsx");
  // The DERIVED aggregate sees the overridden size, the container row the
  // overridden height, and the hover row composes at the overridden alpha
  // (on-surface-variant #49454f @0.2 = #49454f33; the sys row is 0.08).
  expect(app.texts()).toContain("15");
  expect(app.texts()).toContain("40");
  expect(app.texts()).toContain("#49454f33");
  // … and the REAL assist label span carries the overridden size while the
  // untouched columns keep their label-large rows (w500, 20pt line).
  const span = app.spanStyle("id:chc >> text:Assist");
  expect(span.fontSize).toBe(15);
  expect(span.fontWeight).toBe(500);
  // The filter set was NOT overridden — its real label keeps label-large.
  const filterSpan = app.spanStyle("id:chf >> text:Filter");
  expect(filterSpan.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(filterSpan.fontSize).toBe(14);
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
  expect(motion.check).toContain("scoped fastEffects spring");
  expect(motion.check).toContain("EXIT_OVERLAY");
  expect(motion.androidxDelta).toContain("SlowEffects");
  expect(motion.shapeMorph.shape).toBe("medium");
  expect(motion.shapeMorph.selectedShape).toBe("full");
  expect(motion.shapeMorph.pressedShape).toBe("small");
});

test("focus indicator: the unpublished sys values draw no ring; assigned thickness/offset wire the nsh outline channel", () => {
  // Defaults are the hub's sys references, whose numeric values are absent
  // from both pinned snapshots (sys.json focusIndicator note): every set
  // resolves to no outline and the focus state layer stays the cue.
  expect(chipFocusIndicator(TREE, "assist")).toEqual({});
  expect(chipFocusIndicator(TREE, "filter")).toEqual({});
  expect(chipFocusIndicator(TREE, "input")).toEqual({});
  expect(chipFocusIndicator(TREE, "suggestion")).toEqual({});

  // A theme assignment at the published rows is CONSUMED: nsh's outline is
  // the native channel for a line OUTSIDE the chip's own outline row (a
  // borderWidth would replace it), so the ring never eats the container.
  const ring = (thickness: number, offset: number, color: string) => ({
    thickness: () => thickness,
    outline: { offset: () => offset },
    color: () => color,
  });
  const stub = (assist: unknown, filter: unknown) =>
    ({
      assist: { focus: { indicator: assist } },
      filter: { focus: { indicator: filter } },
    }) as unknown as ChipTokenTrees;
  expect(chipFocusIndicator(stub(ring(3, 2, "#6750a4"), ring(4, 1, "#ff0000")), "assist")).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: "#6750a4",
    outlineStyle: "solid",
  });
  // Each set reads its OWN focus.indicator rows (a filter override must not
  // leak into the assist chip).
  expect(chipFocusIndicator(stub(ring(3, 2, "#6750a4"), ring(4, 1, "#ff0000")), "filter")).toEqual({
    outlineWidth: 4,
    outlineOffset: 1,
    outlineColor: "#ff0000",
    outlineStyle: "solid",
  });
});
