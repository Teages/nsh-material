/**
 * Targeted validation for the token-stack Radio rebuild (R4b): the
 * RadioGroup selection cycle (press → onChange(id) → value moves; the
 * no-deselect re-press rule pinned by a change counter), per-option
 * disabled gating, bare-radio presses (onChange on every press — the
 * bare contract; the group enforces single-select), label colors and
 * typescale through the REAL spans, the glyph/state-layer/label colors
 * through the exported `radioColors` resolver probes, theme-switch
 * reactivity, the platform press-feedback branches (android native
 * ripple vs the ported ink) and field-wise token-data pins.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; fab-menu.test.tsx precedent):
 * the headless API reads TEXT spans only. A group row's LABEL is the
 * real component's Text (the adjacent-label color; queried on the real
 * row testIDs), but the glyph (ring/dot) and the state layers are
 * View-drawn — no span carries them — so those assertions run through
 * fixture probes bound to `radioColors` and verify the RESOLVER's
 * values and reactivity, NOT the rendered visuals. Probes are
 * queried as `id:<probeID> >> text:<probeID>` (a bare top-level Text
 * testID registers no span range — only nested texts do) and carry the
 * resolved values as the probe text's COLOR — this engine build does
 * not surface spanStyle().backgroundColor. The dot's spring motion is
 * an Animated value the headless API cannot read — pinned through the
 * token DATA (JSON assertions, field-wise) + inspection, stated per
 * test.
 */

import { expect, open, test } from "nsh/test";

import { RADIO_TOKENS } from "../../../src/components/radio/tokens";
import { STATE_LAYER_OPACITY, cornerRadius, hitSlopForTarget, spring, springTransition, typeStyle, withAlpha } from "../../../src/foundation/theme";
import data from "../../../src/components/radio/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
};
const DARK = { primary: "#d0bcffff", onSurface: "#e6e0e9ff", onSurfaceVariant: "#cac4d0ff" };

/** on-surface at the disabled glyph opacity (withAlpha rounds the alpha
 * byte: 0.38 → …61) and the state-layer composites (0.08 → …14,
 * 0.1 → …1a). */
const DISABLED_GLYPH = `${LIGHT.onSurface.slice(0, 7)}61`;
const layer = (base: string, alpha: number) => withAlpha(base.slice(0, 7), alpha);

test("selection cycle: presses move the value and count; a re-press of the selected row is a no-op", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  expect(app.texts()).toContain("main value: home");
  expect(app.texts()).toContain("main picks: 0");
  // Selecting another option reports it and moves the value.
  await app.press("id:rg-main-office");
  await app.waitFor("text:main value: office");
  await app.waitFor("text:main picks: 1");
  // Moving back counts again.
  await app.press("id:rg-main-home");
  await app.waitFor("text:main value: home");
  await app.waitFor("text:main picks: 2");
  // NO-DESELECT RULE (hub a11y: "Once a radio button is selected, the
  // group can't be deselected"; keyboard: "If already selected, does
  // nothing"): pressing the selected row calls NO onChange — the value
  // and the counter stay put.
  await app.press("id:rg-main-home");
  await app.waitFor("text:main value: home");
  expect(app.texts()).toContain("main picks: 2");
});

test("disabled option: rejects presses, never enters the cycle (the counter cannot move)", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  await expect(() => app.press("id:rg-main-off")).rejects.toThrow();
  expect(app.enabled("id:rg-main-off")).toBe(false);
  // The rejected press left the counter at its fresh-app value.
  expect(app.texts()).toContain("main picks: 0");
  // An enabled sibling in the same group still works.
  await app.press("id:rg-main-office");
  await app.waitFor("text:main value: office");
  await app.waitFor("text:main picks: 1");
});

test("preset group: mounts selected without playing the dot entrance; still single-select", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  // Mounted with value "office" (the dot's animated values start from
  // the mount state — animation.md §Animated values).
  expect(app.texts()).toContain("preset value: office");
  await app.press("id:rg-preset-home");
  await app.waitFor("text:preset value: home");
  expect(app.texts()).toContain("preset picks: 1");
});

test("bare radios: onChange reports EVERY press (the fixture toggles its own signal); disabled rejects", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  expect(app.texts()).toContain("preset-on checked: true");
  await app.press("id:radio-plain");
  await app.waitFor("text:plain checked: true");
  // The bare contract: every press reports (the single-select no-
  // deselect rule belongs to the group, not the bare control).
  await app.press("id:radio-plain");
  await app.waitFor("text:plain checked: false");
  await app.press("id:radio-preset-on");
  await app.waitFor("text:preset-on checked: false");
  // The disabled bare radio takes no presses and keeps its state.
  await expect(() => app.press("id:radio-off")).rejects.toThrow();
  expect(app.enabled("id:radio-off")).toBe(false);
  expect(app.texts()).toContain("off checked: false");
});

test("label colors + typescale: the real spans carry on-surface at body-large, selected or not, never dimmed while disabled", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  // Hub Color section: the adjacent label is on-surface and "remains
  // the same even if interacting" — selected and unselected rows equal.
  expect(app.spanStyle("id:rg-main-home >> text:Home").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:rg-main-office >> text:Office").color).toBe(LIGHT.onSurface);
  // No disabled label row exists: the disabled option's label does NOT
  // dim with its glyph (real span).
  expect(app.spanStyle("id:rg-gated-off >> text:Not applicable").color).toBe(LIGHT.onSurface);
  // body-large: 16pt / weight 400 (sys.json type.baseline).
  const label = app.spanStyle("id:rg-main-home >> text:Home");
  expect(label.fontSize).toBe(typeStyle("bodyLarge").fontSize);
  expect(label.fontSize).toBe(16);
  expect(label.fontWeight).toBe(400);
});

test("resolver probes: the glyph/state-layer/label colors follow the hub rows (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  // Selected glyph = primary in every state; its pressed layer is the
  // set's asymmetric row: ON-SURFACE.
  expect(app.spanStyle("id:probe-sel-icon >> text:probe-sel-icon").color).toBe(LIGHT.primary);
  expect(app.spanStyle("id:probe-sel-hover-layer >> text:probe-sel-hover-layer").color).toBe(
    layer(LIGHT.primary, STATE_LAYER_OPACITY.hover),
  );
  expect(app.spanStyle("id:probe-sel-focus-layer >> text:probe-sel-focus-layer").color).toBe(
    layer(LIGHT.primary, STATE_LAYER_OPACITY.focus),
  );
  expect(app.spanStyle("id:probe-sel-pressed-base >> text:probe-sel-pressed-base").color).toBe(
    LIGHT.onSurface,
  );
  expect(app.spanStyle("id:probe-sel-pressed-ripple >> text:probe-sel-pressed-ripple").color).toBe(
    layer(LIGHT.onSurface, STATE_LAYER_OPACITY.pressed),
  );
  // Unselected glyph = on-surface-variant resting, darkening to
  // on-surface under hover/focus; its pressed layer is PRIMARY.
  expect(app.spanStyle("id:probe-unsel-icon >> text:probe-unsel-icon").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:probe-unsel-interacted-icon >> text:probe-unsel-interacted-icon").color).toBe(
    LIGHT.onSurface,
  );
  expect(app.spanStyle("id:probe-unsel-hover-layer >> text:probe-unsel-hover-layer").color).toBe(
    layer(LIGHT.onSurface, STATE_LAYER_OPACITY.hover),
  );
  expect(app.spanStyle("id:probe-unsel-focus-layer >> text:probe-unsel-focus-layer").color).toBe(
    layer(LIGHT.onSurface, STATE_LAYER_OPACITY.focus),
  );
  expect(app.spanStyle("id:probe-unsel-pressed-base >> text:probe-unsel-pressed-base").color).toBe(
    LIGHT.primary,
  );
  expect(app.spanStyle("id:probe-unsel-pressed-ripple >> text:probe-unsel-pressed-ripple").color).toBe(
    layer(LIGHT.primary, STATE_LAYER_OPACITY.pressed),
  );
  // Disabled glyph = on-surface @0.38 (selected or not; hub = androidx).
  expect(app.spanStyle("id:probe-disabled-sel-icon >> text:probe-disabled-sel-icon").color).toBe(
    DISABLED_GLYPH,
  );
  expect(app.spanStyle("id:probe-disabled-unsel-icon >> text:probe-disabled-unsel-icon").color).toBe(
    DISABLED_GLYPH,
  );
  // The label resolves on-surface in every state (never dims).
  expect(app.spanStyle("id:probe-label >> text:probe-label").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:probe-disabled-label >> text:probe-disabled-label").color).toBe(
    LIGHT.onSurface,
  );
});

test("a scoped override of a state row reaches the resolver (the scope chain, not just defaults)", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  // Base scope: the unselected pressed ripple = primary at the sys pressed
  // opacity.
  expect(app.spanStyle("id:probe-base-pressed >> text:probe-base-pressed").color).toBe(
    layer(LIGHT.primary, STATE_LAYER_OPACITY.pressed),
  );
  // Nested provider override of
  // `comp.radioButton.unselected.pressed.stateLayer.color` resolves through
  // the same `useCompTokens` read the component performs.
  expect(app.spanStyle("id:probe-ov-pressed >> text:probe-ov-pressed").color).toBe(
    withAlpha("#00ff00", STATE_LAYER_OPACITY.pressed),
  );
});

test("theme switching: the resolvers (and the real label spans) are reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/radio.tsx");
  expect(app.spanStyle("id:probe-unsel-icon >> text:probe-unsel-icon").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () => app.spanStyle("id:probe-unsel-icon >> text:probe-unsel-icon").color === DARK.onSurfaceVariant,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-sel-icon >> text:probe-sel-icon").color === DARK.primary,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-hover-layer >> text:probe-sel-hover-layer").color ===
      layer(DARK.primary, STATE_LAYER_OPACITY.hover),
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-unsel-pressed-ripple >> text:probe-unsel-pressed-ripple").color ===
      layer(DARK.primary, STATE_LAYER_OPACITY.pressed),
  );
  // The real label spans follow the theme's on-surface too.
  await app.waitUntil(() => app.spanStyle("id:rg-main-home >> text:Home").color === DARK.onSurface);
  await app.setColorScheme("light");
  await app.waitUntil(
    () => app.spanStyle("id:probe-sel-icon >> text:probe-sel-icon").color === LIGHT.primary,
  );
});

test("platform branches: android (native ripple) and web (ink) press, select and hover without error", async () => {
  const android = await open("../../../playground/fixtures/radio.tsx", { platform: "android" });
  await android.press("id:rg-main-office");
  await android.waitFor("text:main value: office");
  await android.press("id:radio-plain");
  await android.waitFor("text:plain checked: true");

  const web = await open("../../../playground/fixtures/radio.tsx", { platform: "web" });
  await web.press("id:rg-main-office");
  await web.waitFor("text:main value: office");
  // The hover paths (row state layer + glyph interacted color, bare
  // radio's native hoverStyle + signals) must not throw.
  await web.hover("id:rg-main-home");
  await web.hover("id:radio-plain");
});

test("data pins: geometry (20dp glyph / 40dp state layer / 48dp target / 2dp stroke / 12→10dp dot) is transcribed field-wise", () => {
  const size = data.size as unknown as {
    icon: number;
    stateLayer: number;
    target: number;
    strokeWidth: number;
    dotSize: number;
    dotRendered: number;
  };
  // md.comp.radio-button.icon.size / state-layer.size (hub = androidx
  // RadioButtonTokens.IconSize/StateLayerSize).
  expect(size.icon).toBe(20);
  expect(size.stateLayer).toBe(40);
  expect(size.target).toBe(48);
  // androidx RadioButton.kt private constants (implementation evidence;
  // no hub rows exist).
  expect(size.strokeWidth).toBe(2);
  expect(size.dotSize).toBe(12);
  // The androidx canvas math: nominal dot − half the stroke = rendered.
  expect(size.dotRendered).toBe(size.dotSize - size.strokeWidth);
  expect(size.dotRendered).toBe(10);
  // Shape resolutions: the 40dp circle host, the 20dp ring, the 10dp
  // dot, and the group row's medium corner.
  expect(cornerRadius("full", size.stateLayer)).toBe(20);
  expect(cornerRadius("full", size.icon)).toBe(10);
  expect(cornerRadius("full", size.dotRendered)).toBe(5);
  // Touch targets: the 40dp host lifts +4 to the 48dp minimum; a 48dp
  // row needs nothing.
  expect(hitSlopForTarget(size.stateLayer, size.stateLayer)).toBe(4);
  expect(hitSlopForTarget(size.target, size.target)).toBe(undefined);
});

test("token definitions: the color table is component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). The RESOLVED values are probed in
  // the fixture above; here the tree's SHAPE is pinned.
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
  walk(RADIO_TOKENS as Record<string, unknown>, ["comp", "radioButton"]);
  // The hub's geometry rows are addressable tokens now.
  expect(paths).toContain("comp.radioButton.icon.size");
  expect(paths).toContain("comp.radioButton.stateLayer.size");
  // Each side carries its rest icon plus the three per-state rows, each of
  // which prints an icon color AND a state layer (color + sys opacity).
  for (const side of ["selected", "unselected"]) {
    expect(paths).toContain(`comp.radioButton.${side}.icon.color`);
    for (const state of ["hover", "focus", "pressed"]) {
      expect(paths).toContain(`comp.radioButton.${side}.${state}.icon.color`);
      expect(paths).toContain(`comp.radioButton.${side}.${state}.stateLayer.color`);
      expect(paths).toContain(`comp.radioButton.${side}.${state}.stateLayer.opacity`);
    }
  }
  // The disabled rows split into the hub's two columns; the label is the
  // documented extension (hub Color rule, no token row).
  for (const side of ["selected", "unselected"]) {
    expect(paths).toContain(`comp.radioButton.disabled.${side}.icon.color`);
    expect(paths).toContain(`comp.radioButton.disabled.${side}.icon.opacity`);
  }
  expect(paths).toContain("comp.radioButton.label");
  // 2 geometry + 2 sides × (1 + 3 × 3) + 2 disabled × 2 + 1 label.
  expect(paths.length).toBe(2 + 2 * (1 + 3 * 3) + 2 * 2 + 1);
  // Disabled rows are live role references too (color) plus a literal
  // opacity; the resolver composes them with `withAlpha` at read time.
  expect(leafKinds["comp.radioButton.disabled.selected.icon.opacity"]).toBe("literal");
  expect(leafKinds["comp.radioButton.disabled.unselected.icon.color"]).toBe("reference");
  expect(leafKinds["comp.radioButton.selected.icon.color"]).toBe("reference");
  expect(leafKinds["comp.radioButton.unselected.pressed.stateLayer.opacity"]).toBe("reference");
  expect(leafKinds["comp.radioButton.label"]).toBe("reference");
});

test("data pins: behavior + motion (row metrics as API values, the no-deselect rule, the dot springs, the androidx deltas) are recorded field-wise", () => {
  const behavior = data.behavior as unknown as {
    minTouchTarget: number;
    singleSelect: string;
    rowHeight: number;
    labelGap: number;
    rowPadding: number;
    rowShape: string;
    labelType: string;
  };
  const motion = data.motion as unknown as {
    dot: string;
    androidxDelta: string;
    ringColor: string;
    disabledSnap: string;
  };
  // Row metrics: 48dp target-height rows, the legacy gaps as recorded
  // API values, the medium corner, body-large labels.
  expect(behavior.minTouchTarget).toBe(48);
  expect(behavior.rowHeight).toBe(48);
  expect(behavior.labelGap).toBe(12);
  expect(behavior.rowPadding).toBe(8);
  expect(behavior.rowShape).toBe("medium");
  expect(cornerRadius(behavior.rowShape as "medium", behavior.rowHeight)).toBe(12);
  expect(behavior.labelType).toBe("bodyLarge");
  const ts = typeStyle(behavior.labelType as "bodyLarge");
  expect(ts.fontSize).toBe(16);
  expect(ts.lineHeight).toBe(24);
  expect(ts.fontWeight).toBe(400);
  // The single-select no-deselect rule is recorded, not implied.
  expect(behavior.singleSelect).toContain("can't be deselected");
  // Motion: the dot springs (selection pops) with the §338 exit, the
  // glyph color transitions on the default-effects approximation, the
  // androidx deltas (FastSpatial radius, DefaultEffects color, disabled
  // snap) are recorded — the springs themselves are Animated values the
  // headless API cannot read (stated evidence boundary).
  expect(motion.dot).toContain("scoped fastEffects spring");
  expect(motion.dot).toContain("EXIT_OVERLAY");
  expect(motion.androidxDelta).toContain("FastSpatial");
  expect(motion.ringColor).toContain("defaultEffects");
  expect(motion.disabledSnap).toContain("SNAPS");
  // The recorded ring-color transition projects spring('defaultEffects')
  // onto a CSS transition (theme.ts approximation).
  const t = springTransition(spring("defaultEffects"));
  expect(t.transitionDuration).toBeGreaterThan(0);
});
