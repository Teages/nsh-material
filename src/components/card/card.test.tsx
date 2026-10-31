/**
 * Targeted validation for the token-stack Card + Divider rebuild (R5b):
 * the enabled-reports-first rule (pressable cards count presses before
 * any gating test), disabled/static gating, the container/outline/
 * state-layer/disabled colors through the exported `cardColors` +
 * `dividerColors` resolver probes, the divider inset margins (pure data
 * helper), theme-switch reactivity, the platform press-feedback branches
 * (android native ripple vs the ported ink) and field-wise token-data
 * pins.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; radio.test.tsx precedent): the
 * headless API reads TEXT spans only. Card containers, outlines, state
 * layers and the divider rule are View-drawn — no span carries them — so
 * those assertions run through fixture probes bound to `cardColors` /
 * `dividerColors` and verify the RESOLVER's values and reactivity, NOT
 * the rendered visuals (pending the showcase / CDP runtime verification
 * wave, docs/tokens.md). Probes are queried as `id:<probeID> >>
 * text:<probeID>` and carry the resolved values as the probe text's
 * COLOR — this engine build does not surface
 * spanStyle().backgroundColor. Resolvers are NEVER called from test
 * code (raw calls are unthemed); only their probe-rendered values and
 * the pure JSON data are asserted.
 */

import { expect, open, test } from "nsh/test";

import { CARD_TOKENS } from "./tokens";
import { componentTokenTree } from "../../foundation/component-tokens";
import { DIVIDER_TOKENS } from "../divider";
import { blend, cornerRadius, elevationStyle, withAlpha } from "../../foundation/theme";
import { dividerInsetMargins } from "../divider";
import data from "./tokens.json";
import dividerData from "../divider/tokens.json";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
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

test("resolver probes: the containers, the outlined per-state outline and the state layers follow the hub rows (evidence boundary: the RESOLVER, not the nodes)", async () => {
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
  // exact hub row, resolvable since surfaceVariant joined theme.json +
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

test("divider: the rule color rides outline-variant (probe); the inset margins follow the hub measurements (pure data helper)", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  expect(probe(app, "probe-divider-color")).toBe(LIGHT.outlineVariant);
  // All four rules render (full + three inset modes).
  expect(app.texts()).toContain("probe-divider-color");

  // dividerInsetMargins is pure JSON math (no theme reads) — safe to
  // call from test code.
  expect(dividerInsetMargins(undefined)).toEqual({ marginLeft: 0, marginRight: 0 });
  expect(dividerInsetMargins("none")).toEqual({ marginLeft: 0, marginRight: 0 });
  // "start" = the hub's inset (left 16 / right 0).
  expect(dividerInsetMargins("start")).toEqual({ marginLeft: 16, marginRight: 0 });
  // "both" = the hub's middle-inset (16/16).
  expect(dividerInsetMargins("both")).toEqual({ marginLeft: 16, marginRight: 16 });
  // "end" = the recorded mirror (0/16 — no explicit hub row).
  expect(dividerInsetMargins("end")).toEqual({ marginLeft: 0, marginRight: 16 });
});

test("data pins: geometry (corner medium 12, 16dp paddings, 1dp divider) and the elevation levels are transcribed field-wise", () => {
  const geometry = data.geometry as unknown as {
    corner: { shape: string; dp: number };
    paddingH: { dp: number };
    paddingV: { dp: number };
    gapBetweenCards: { dpMax: number };
    dividerThickness: { dp: number };
  };
  expect(geometry.corner.shape).toBe("medium");
  expect(geometry.corner.dp).toBe(12);
  expect(cornerRadius("medium", 0)).toBe(12);
  expect(geometry.paddingH.dp).toBe(16);
  expect(geometry.paddingV.dp).toBe(16);
  expect(geometry.gapBetweenCards.dpMax).toBe(8);
  expect((dividerData.geometry as unknown as { dividerThickness: { dp: number } }).dividerThickness.dp).toBe(1);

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
  const card = componentTokenTree(CARD_TOKENS, null);
  expect(card.elevated.container.path).toBe("comp.card.elevated.container");
  expect(card.filled.container.path).toBe("comp.card.filled.container");
  expect(card.outlined.container.path).toBe("comp.card.outlined.container");
  expect(card.outlined.focusOutline.path).toBe("comp.card.outlined.focusOutline");
  expect(card.outlined.disabled.outline.path).toBe("comp.card.outlined.disabled.outline");
  expect(card.elevated.disabled.container.path).toBe("comp.card.elevated.disabled.container");
  expect(card.filled.disabled.container.path).toBe("comp.card.filled.disabled.container");
  // Literal leaves: no border on filled/elevated, no outlined disabled
  // container (the container keeps its enabled surface).
  expect(CARD_TOKENS.def.elevated.outline).toBeNull();
  expect(CARD_TOKENS.def.filled.outline).toBeNull();
  expect(CARD_TOKENS.def.outlined.disabled.container).toBeNull();
  // References are the node-returning function form; derived rows are
  // explicit `derive(...)` constructors (the disabled color rows).
  expect(typeof CARD_TOKENS.def.filled.container).toBe("function");
  expect(typeof CARD_TOKENS.def.outlined.stateLayer).toBe("function");
  expect(typeof CARD_TOKENS.def.outlined.focusOutline).toBe("function");
  expect(typeof CARD_TOKENS.def.elevated.disabled.container.derive).toBe("function");
  expect(typeof CARD_TOKENS.def.outlined.disabled.outline.derive).toBe("function");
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

test("data pins: divider rows (2-token set, 16dp inset semantics, the vertical exposure retiring the gap) and the legacy delta are recorded field-wise", () => {
  const divider = dividerData.divider as unknown as {
    color?: string;
    thickness: number;
    inset: { start: number; middle: number; fullWidth: string; legacyDelta: string; mirrorEnd: string };
  };
  // The color is the component token (md.comp.divider.color); the JSON keeps
  // the non-color thickness/inset rows.
  const dividerTokens = componentTokenTree(DIVIDER_TOKENS, null);
  expect(dividerTokens.color.path).toBe("comp.divider.color");
  expect(typeof DIVIDER_TOKENS.def.color).toBe("function");
  expect(divider.color).toBe(undefined);
  expect(divider.thickness).toBe(1);
  expect(divider.inset.start).toBe(16);
  expect(divider.inset.middle).toBe(16);
  expect(divider.inset.fullWidth).toContain("100%");
  // The 72pt legacy indent is superseded by the hub's 16dp.
  expect(divider.inset.legacyDelta).toContain("72");
  expect(divider.inset.legacyDelta).toContain("16dp");
  expect(divider.inset.mirrorEnd).toContain("no hub row names a right-only inset");
  // The orientation row records the 2026-10-30 exposure — the
  // coordinator decision the divider prop implements.
  const dividerApi = (dividerData as unknown as { apiMapping: Record<string, string> }).apiMapping;
  expect(dividerApi["divider.orientation"]).toContain("EXPOSED 2026-10-30");
  expect(dividerApi["divider.orientation"]).toContain("`orientation` prop");

  const notExposed = (dividerData as unknown as {
    notExposed: Record<string, { source: string; whyNotExposed?: string; status?: string }>;
  }).notExposed;
  // The VerticalDivider evidence is recorded; the 2026-10-30 exposure
  // RETIRED the gap (the row stays for the review trail).
  expect(notExposed.dividerVertical.source).toContain("VerticalDivider");
  expect(notExposed.dividerVertical.status).toContain("RETIRED 2026-10-30");
  // Page margins (8dp/8dp/4dp) are parent-layout guidance.
  expect(notExposed.dividerPageMargins.whyNotExposed).toContain("parent-layout");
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
