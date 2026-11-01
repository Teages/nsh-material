/**
 * Targeted validation for the token-stack Card rebuild (R5b): the
 * enabled-reports-first rule (pressable cards count presses before any gating
 * test), disabled/static gating, the container/outline/state-layer/disabled
 * colors through fixture probes bound to the card token nodes, theme-switch
 * reactivity, the platform press-feedback branches (android native ripple vs
 * the ported ink) and field-wise token-data pins.
 *
 * The DIVIDER has its own suite (`../divider/divider.test.tsx`) — it draws on
 * the same catalog screen, but its rows, resolver and inset helpers are pinned
 * there. This file only reads `./tokens.json`.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; radio.test.tsx precedent): the
 * headless API reads TEXT spans only. Card containers, outlines, state
 * layers are View-drawn — no span carries them — so those assertions run
 * through fixture probes bound to the card token nodes and verify those
 * leaves' values and reactivity, NOT
 * the rendered visuals. Probes are queried as `id:<probeID> >>
 * text:<probeID>` and carry the resolved values as the probe text's
 * COLOR — this engine build does not surface
 * spanStyle().backgroundColor. Resolvers are NEVER called from test
 * code (raw calls are unthemed); only their probe-rendered values and
 * the pure JSON data are asserted.
 */

import { expect, open, test } from "nsh/test";
import type { AnimatedNode } from "nsh";

import { tokenPath } from "../../../src/foundation/material-theme";

import { CARD_TOKENS } from "../../../src/components/card/tokens";
import type { CardTokenContract, CardVariantTokenContract } from "../../../src/components/card/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ComponentOverrides } from "../../../src/foundation/define-theme";
import type { ComponentDefaults } from "../../../src/foundation/component-tokens";
import { blend, cornerRadius, elevationStyle, withAlpha } from "../../../src/foundation/theme";
import data from "../../../src/components/card/tokens.json";

/** Type-only: the REAL Card token table's app override surface, derived from
 * the EXPLICIT contract (CARD_TOKENS is annotated `ComponentDefaults<
 * CardTokenContract>`, so nothing here comes from `typeof` narrow defaults).
 * The enlarged/disabled border and disabled-container leaves accept a native
 * node; the enabled `container`/`stateLayer` feed `blend`/`withAlpha` and stay
 * static. `nsh check` reads this body; the test below only keeps it
 * referenced. */
const cardOverrideTypeOnly = () => {
  type CardOverrides = ComponentOverrides<{ card: CardTokenContract }>;
  const node = null as unknown as AnimatedNode;
  const ok: CardOverrides = {
    card: {
      outlined: {
        outline: node,
        focusOutline: node,
        disabled: { container: node, outline: node },
      },
      // A slot whose default is `null` still accepts a plain legal color:
      // the outlined disabled container falls back to the enabled surface
      // only while it IS null.
      filled: { disabled: { container: "#00ff00" } },
      // The same nullable leaf accepts a native node on the other variant.
      elevated: { disabled: { outline: node } },
    },
  };
  const bad: CardOverrides = {
    card: {
      outlined: {
        // @ts-expect-error the enabled container feeds blend(): static
        container: node,
      },
      filled: {
        // @ts-expect-error the state layer feeds blend/withAlpha: static
        stateLayer: node,
      },
    },
  };
  // A namespace the app did not register is rejected at the component key.
  const badKey: CardOverrides = {
    // @ts-expect-error `slider` is not registered under this app's `card` key
    slider: {},
  };
  return { ok, bad, badKey };
};

/** Type-only: the DEFAULTS are checked against the contract too — a missing
 * field or a wrong leaf type is a compile error, not a silently inferred
 * shape. */
const cardDefaultsTypeOnly = () => {
  const node = null as unknown as AnimatedNode;
  const check = (defaults: ComponentDefaults<CardVariantTokenContract>) => defaults;
  const ok = check({
    container: "#ffffff",
    stateLayer: "#000000",
    outline: node,
    focusOutline: null,
    disabled: { container: null, outline: node },
  });
  const badType = check({
    // @ts-expect-error a static container cannot be an AnimatedNode
    container: node,
    stateLayer: "#000000",
    outline: null,
    focusOutline: null,
    disabled: { container: null, outline: null },
  });
  // @ts-expect-error `stateLayer` is required
  const missing = check({
    container: "#ffffff",
    outline: null,
    focusOutline: null,
    disabled: { container: null, outline: null },
  });
  return { ok, badType, missing };
};

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  surface: "#fef7ffff",
  surfaceContainerLow: "#f7f2faff",
  surfaceContainerHighest: "#e6e0e9ff",
  surfaceVariant: "#e7e0ecff",
  onSurface: "#1d1b20ff",
  outline: "#79747eff",
  outlineVariant: "#cac4d0ff",
};
const DARK = {
  surface: "#141218ff",
  surfaceContainerLow: "#1d1b20ff",
  surfaceContainerHighest: "#36343bff",
  surfaceVariant: "#49454fff",
  onSurface: "#e6e0e9ff",
  outline: "#938f99ff",
  outlineVariant: "#49454fff",
};

/** The state-layer composites (the same math theme.ts applies: blend for
 * opaque containers, withAlpha for the ripple color). blend returns a
 * 6-digit hex; spanStyle reports `#rrggbbaa`, so the opaque alpha rides
 * on. */
const hoverLayer = (container: string, onSurface: string = LIGHT.onSurface) =>
  `${blend(container.slice(0, 7), onSurface.slice(0, 7), 0.08)}ff`;
const focusLayer = (container: string, onSurface: string = LIGHT.onSurface) =>
  `${blend(container.slice(0, 7), onSurface.slice(0, 7), 0.1)}ff`;
const rippleColor = (base: string) => withAlpha(base.slice(0, 7), 0.1);

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

test("pressable cards report presses (enabled-reports-first): every variant's counter moves", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  // Fresh app: every counter at zero — the control actually reports.
  expect(app.texts()).toContain("elevated presses: 0");
  await app.press("id:card-elevated");
  await app.waitFor("text:elevated presses: 1");
  await app.press("id:card-filled");
  await app.waitFor("text:filled presses: 1");
  await app.press("id:card-outlined");
  await app.waitFor("text:outlined presses: 1");
  // Repeated presses keep counting (no gating on the enabled path).
  await app.press("id:card-elevated");
  await app.waitFor("text:elevated presses: 2");
});

test("disabled + static cards take no presses (their counters/content stay put)", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  // The disabled card's counter is pinned at zero (the press rejects).
  expect(app.texts()).toContain("disabled presses: 0");
  expect(app.enabled("id:card-disabled")).toBe(false);
  await expect(() => app.press("id:card-disabled")).rejects.toThrow();
  expect(app.texts()).toContain("disabled presses: 0");
  // Static (non-actionable) cards are not pressable at all
  // (accessibility.md: "Non-actionable cards don't ripple").
  await expect(() => app.press("id:card-static-filled")).rejects.toThrow();
  await expect(() => app.press("id:card-static-outlined")).rejects.toThrow();
});

test("resolver probes: the containers, the outlined per-state outline and the state layers follow the hub rows (evidence boundary: the bound token nodes)", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  // Containers (md.comp.*-card.container.color; hub = androidx).
  expect(probe(app, "probe-filled-container")).toBe(LIGHT.surfaceContainerHighest);
  expect(probe(app, "probe-elevated-container")).toBe(LIGHT.surfaceContainerLow);
  expect(probe(app, "probe-outlined-container")).toBe(LIGHT.surface);
  // The outlined border: outline-variant at rest AND hover (the hub's
  // hover outline row equals rest)…
  expect(probe(app, "probe-outlined-outline")).toBe(LIGHT.outlineVariant);
  // …swapping to ON-SURFACE in focus (the set's one per-state change).
  expect(probe(app, "probe-outlined-focus-outline")).toBe(LIGHT.onSurface);
  // Filled/elevated have no outline rows — probe absence is structural
  // (the JSON pins carry them), so no probe exists for those.
  // Hover/focus state layers: on-surface at the sys alphas over the
  // enabled container (md.comp.*-card.(hover|focus).state-layer.*).
  expect(probe(app, "probe-filled-hover-layer")).toBe(hoverLayer(LIGHT.surfaceContainerHighest));
  expect(probe(app, "probe-filled-focus-layer")).toBe(focusLayer(LIGHT.surfaceContainerHighest));
  expect(probe(app, "probe-elevated-hover-layer")).toBe(hoverLayer(LIGHT.surfaceContainerLow));
  // Pressed: the state layer is the ripple — on-surface base @ the 0.1
  // pressed alpha (Android native; the ink input elsewhere).
  expect(probe(app, "probe-pressed-base")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-pressed-ripple")).toBe(rippleColor(LIGHT.onSurface));
});

test("disabled probes: elevated swaps its container, outlined its border, filled applies the surfaceVariant row", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  // Elevated: disabled.container.color = surface @0.38 (hub = androidx).
  expect(probe(app, "probe-disabled-elevated-container")).toBe(withAlpha(LIGHT.surface.slice(0, 7), 0.38));
  // Outlined: border outline @0.12 (hub = androidx); the container has
  // NO disabled row and keeps the enabled surface.
  expect(probe(app, "probe-disabled-outlined-outline")).toBe(withAlpha(LIGHT.outline.slice(0, 7), 0.12));
  expect(probe(app, "probe-disabled-outlined-container")).toBe(LIGHT.surface);
  // Filled: disabled.container.color = surface-variant @0.38 — the
  // exact hub row, resolvable since surfaceVariant joined the baseline data +
  // ROLE_TOKEN (coordinator ruling 2026-10-30; the interim whole-card-
  // opacity fallback is retired).
  expect(probe(app, "probe-disabled-filled-container")).toBe(withAlpha(LIGHT.surfaceVariant.slice(0, 7), 0.38));
});

test("theme switching: the resolvers (through their probes) are reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  expect(probe(app, "probe-filled-container")).toBe(LIGHT.surfaceContainerHighest);
  expect(probe(app, "probe-outlined-outline")).toBe(LIGHT.outlineVariant);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "probe-filled-container") === DARK.surfaceContainerHighest);
  await app.waitUntil(() => probe(app, "probe-elevated-container") === DARK.surfaceContainerLow);
  await app.waitUntil(() => probe(app, "probe-outlined-container") === DARK.surface);
  await app.waitUntil(() => probe(app, "probe-outlined-outline") === DARK.outlineVariant);
  await app.waitUntil(() => probe(app, "probe-outlined-focus-outline") === DARK.onSurface);
  await app.waitUntil(() => probe(app, "probe-filled-hover-layer") === hoverLayer(DARK.surfaceContainerHighest, DARK.onSurface));
  await app.waitUntil(() => probe(app, "probe-pressed-ripple") === rippleColor(DARK.onSurface));
  await app.waitUntil(
    () => probe(app, "probe-disabled-elevated-container") === withAlpha(DARK.surface.slice(0, 7), 0.38),
  );
  await app.waitUntil(() => probe(app, "probe-divider-color") === DARK.outlineVariant);
  await app.setColorScheme("light");
  await app.waitUntil(() => probe(app, "probe-filled-container") === LIGHT.surfaceContainerHighest);
});

test("platform branches: android (native ripple) and web (ink) press, hover and render without error", async () => {
  const android = await open("../../../playground/fixtures/card.tsx", { platform: "android" });
  await android.press("id:card-elevated");
  await android.waitFor("text:elevated presses: 1");
  await android.press("id:card-filled");
  await android.waitFor("text:filled presses: 1");

  const web = await open("../../../playground/fixtures/card.tsx", { platform: "web" });
  await web.press("id:card-outlined");
  await web.waitFor("text:outlined presses: 1");
  // The hover paths (state layer + elevation lift, press host only)
  // must not throw.
  await web.hover("id:card-elevated");
  await web.hover("id:card-static-filled");
});

test("data pins: geometry (corner medium 12, 16dp paddings) and the elevation levels are transcribed field-wise", () => {
  const geometry = data.geometry as unknown as {
    corner: { shape: string; dp: number };
    paddingH: { dp: number };
    paddingV: { dp: number };
    gapBetweenCards: { dpMax: number };
  };
  expect(geometry.corner.shape).toBe("medium");
  expect(geometry.corner.dp).toBe(12);
  expect(cornerRadius("medium", 0)).toBe(12);
  expect(geometry.paddingH.dp).toBe(16);
  expect(geometry.paddingV.dp).toBe(16);
  expect(geometry.gapBetweenCards.dpMax).toBe(8);

  const variant = data.variant as unknown as Record<
    "elevated" | "filled" | "outlined",
    {
      elevation: { rest: string; hover: string; focus: string; pressed: string; disabled: string };
      outlineWidth: number;
    }
  >;
  // Elevated rests at L1, lifts to L2 on hover, stays at L1 elsewhere
  // (md.comp.elevated-card.container.elevation rows) — field-wise: the
  // rows carry source annotations.
  expect(variant.elevated.elevation.rest).toBe("level1");
  expect(variant.elevated.elevation.hover).toBe("level2");
  expect(variant.elevated.elevation.focus).toBe("level1");
  expect(variant.elevated.elevation.pressed).toBe("level1");
  expect(variant.elevated.elevation.disabled).toBe("level1");
  // Filled/outlined rest at L0, lift to L1 on hover, stay at L0.
  for (const name of ["filled", "outlined"] as const) {
    expect(variant[name].elevation.rest).toBe("level0");
    expect(variant[name].elevation.hover).toBe("level1");
    expect(variant[name].elevation.focus).toBe("level0");
    expect(variant[name].elevation.pressed).toBe("level0");
    expect(variant[name].elevation.disabled).toBe("level0");
  }
  // Elevation resolution: L0 is shadowless, L1 carries the dual
  // key+ambient shadow (sys.json).
  expect(elevationStyle("level0").boxShadow).toBeFalsy();
  expect(elevationStyle("level1").boxShadow).toBeTruthy();
  // The outlined border is 1dp.
  expect(variant.outlined.outlineWidth).toBe(1);
  expect(variant.filled.outlineWidth).toBe(0);
  expect(variant.elevated.outlineWidth).toBe(0);
});

test("data pins: the color tables now live as component tokens (md.comp.card.*) — references/derivations, no JSON color columns", () => {
  // The definition's shape and paths are data; the VALUES are asserted
  // through the fixture probes above (the evidence boundary: a token has no
  // value at module scope, and raw resolver calls are unthemed).
  const card = componentTokenTree(CARD_TOKENS, null, "card");
  expect(tokenPath(card.elevated.container)).toBe("comp.card.elevated.container");
  expect(tokenPath(card.filled.container)).toBe("comp.card.filled.container");
  expect(tokenPath(card.outlined.container)).toBe("comp.card.outlined.container");
  expect(tokenPath(card.outlined.focusOutline)).toBe("comp.card.outlined.focusOutline");
  expect(tokenPath(card.outlined.disabled.outline)).toBe("comp.card.outlined.disabled.outline");
  expect(tokenPath(card.elevated.disabled.container)).toBe("comp.card.elevated.disabled.container");
  expect(tokenPath(card.filled.disabled.container)).toBe("comp.card.filled.disabled.container");
  // The defaults' public type is the CONTRACT, so a nested variant can also
  // be a whole reference/derive; narrow to the inline defaults we wrote.
  type VariantDefaults = ComponentDefaults<CardVariantTokenContract>;
  const elevated = CARD_TOKENS.elevated as VariantDefaults;
  const filled = CARD_TOKENS.filled as VariantDefaults;
  const outlined = CARD_TOKENS.outlined as VariantDefaults;
  const disabledOf = (v: VariantDefaults) =>
    v.disabled as ComponentDefaults<CardVariantTokenContract["disabled"]>;
  // Literal leaves: no border on filled/elevated, no outlined disabled
  // container (the container keeps its enabled surface).
  expect(elevated.outline).toBeNull();
  expect(filled.outline).toBeNull();
  expect(disabledOf(outlined).container).toBeNull();
  // References are the node-returning function form; derived rows are
  // explicit `derive(...)` constructors (the disabled color rows).
  expect(typeof filled.container).toBe("function");
  expect(typeof outlined.stateLayer).toBe("function");
  expect(typeof outlined.focusOutline).toBe("function");
  const isDerive = (v: unknown) =>
    typeof v === "object" && v !== null && "derive" in v;
  expect(isDerive(disabledOf(elevated).container)).toBe(true);
  expect(isDerive(disabledOf(outlined).outline)).toBe(true);
  // The JSON keeps the non-color columns only: containers/state layers/
  // disabled rows are gone, while the elevation set and the outlined border
  // width stay.
  const raw = data.variant as unknown as Record<string, Record<string, unknown>>;
  for (const name of ["elevated", "filled", "outlined"] as const) {
    expect("container" in raw[name]).toBe(false);
    expect("stateLayer" in raw[name]).toBe(false);
    expect("disabledContainer" in raw[name]).toBe(false);
    expect("disabledOutline" in raw[name]).toBe(false);
    expect("disabledOpacityFallback" in raw[name]).toBe(false);
    expect(raw[name].outlineWidth).toBe(name === "outlined" ? 1 : 0);
  }
  expect("outline" in raw.elevated).toBe(false);
  expect("outline" in raw.filled).toBe(false);
  expect((raw.outlined.outline as { width: number }).width).toBe(1);
});

test("data pins: notExposed rows (icon, dragged, surface-tint deprecation, focus indicator, shadow color, content color) are recorded with sources", () => {
  const notExposed = data.notExposed as unknown as Record<string, { source: string; whyNotExposed: string }>;
  // Icon rows: primary at 24dp in every set — no API slot (container).
  expect(notExposed.iconRows.source).toContain("primary");
  expect(notExposed.iconRows.source).toContain("24dp");
  // Dragged elevations + the 0.16 dragged layer alpha.
  expect(notExposed.draggedStates.source).toContain("level4");
  expect(notExposed.draggedStates.source).toContain("0.16");
  // The hub's own surface-tint deprecation, quoted.
  expect(notExposed.surfaceTintRows.whyNotExposed).toContain("Deprecated");
  // Focus indicator: values absent from both snapshots (checkbox
  // precedent) — nsh renders the focus STATE LAYER only.
  expect(notExposed.focusIndicator.whyNotExposed).toContain("NEITHER snapshot");
  // Shadow color bakes black (sys.json shadowColorRole note).
  expect(notExposed.shadowColor.whyNotExposed).toContain("black");
  // androidx contentColor rows have no nsh slot (children own colors).
  expect(notExposed.contentColor.whyNotExposed).toContain("children own their colors");

  // behavior: the press-host rule (accessibility.md) and the hover-only
  // elevation lift are recorded.
  const behavior = data.behavior as unknown as Record<string, string>;
  expect(behavior.pressHost).toContain("don't ripple");
  expect(behavior.elevationLift).toContain("HOVER");
  expect(behavior.disabledElevationSnap).toContain("snapTo");
});

test("the app override surface accepts a native node on the animated border leaves only", () => {
  // Compile-time only: `nsh check` reads cardOverrideTypeOnly's body, proving
  // the REAL Card table's override types agree with the consumer audit (the
  // borders are AnimatedColor, the blended container is StaticColor).
  expect(typeof cardOverrideTypeOnly).toBe("function");
});

test("the explicit contract also checks the defaults (missing/wrong leaf rejected)", () => {
  // Compile-time only: `nsh check` reads cardDefaultsTypeOnly's body; the
  // runtime test only keeps the function referenced.
  expect(typeof cardDefaultsTypeOnly).toBe("function");
});
