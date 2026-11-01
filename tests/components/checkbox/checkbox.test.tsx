/**
 * Targeted validation for the token-stack Checkbox rebuild (R4a): the
 * tri-state press semantics (boolean flips, mixed → select all), disabled
 * gating on all three selection states, the error set, the resolver's
 * per-state colors INCLUDING the interaction-dependent outline swap and
 * the hub's swapped pressed rows, theme-switch reactivity, geometry data
 * pins and the platform press-feedback branches (android ripple vs ink).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only and a Checkbox renders NO text of its own (the mark is a
 * Canvas icon; the box and host are Views) — so ALL color assertions run
 * through fixture probes bound to the component's own `checkboxColors`
 * RESOLVER. They verify the resolver's values and reactivity, NOT that
 * the real nodes visually render those colors. Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry every resolved value as the
 * probe text's COLOR — this engine build does not surface
 * spanStyle().backgroundColor (coordinator-verified dead mechanism).
 * Structure and null-ness are pinned FIELD-WISE on the JSON data (pure,
 * no theme read); behavior runs on the real components.
 */

import { expect, open, test } from "nsh/test";

import {
  CHECKBOX_ROUNDED_STROKES,
  checkboxColors,
  checkmarkPath,
} from "../../../src/components/checkbox/index";
import { CHECKBOX_TOKENS } from "../../../src/components/checkbox/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { tokenPath } from "../../../src/foundation/material-theme";
import { STATE_LAYER_OPACITY, hitSlopForTarget } from "../../../src/foundation/theme";
import data from "../../../src/components/checkbox/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  error: "#b3261eff",
  onError: "#ffffffff",
  surface: "#fef7ffff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
};
const DARK = {
  primary: "#d0bcffff",
  error: "#f2b8b5ff",
  surface: "#141218ff",
  onSurfaceVariant: "#cac4d0ff",
};

/** on-surface at the 0.38 disabled opacity (withAlpha rounds the alpha
 * byte): md.comp.checkbox.*.disabled rows. */
const DISABLED = `${LIGHT.onSurface.slice(0, 7)}61`;

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

test("toggle cycle: presses flip the boolean state and report through onChange", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  expect(app.texts()).toContain("sync: false");
  await app.press("id:cb-basic");
  await app.waitFor("text:sync: true");
  await app.press("id:cb-basic");
  await app.waitFor("text:sync: false");
});

test("mixed: pressing the indeterminate parent selects all (onChange(true))", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  expect(app.texts()).toContain("parent: mixed");
  await app.press("id:cb-parent");
  await app.waitFor("text:parent: true");
  // From there it behaves like a boolean checkbox (flip back).
  await app.press("id:cb-parent");
  await app.waitFor("text:parent: false");
});

test("error rows are visual only: they still toggle", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  expect(app.texts()).toContain("error-unchecked: false");
  await app.press("id:cb-error-unchecked");
  await app.waitFor("text:error-unchecked: true");
});

test("disabled: presses are rejected in all three selection states", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  for (const id of ["disabled-unchecked", "disabled-checked", "disabled-mixed"]) {
    await expect(() => app.press(`id:cb-${id}`)).rejects.toThrow();
    expect(app.enabled(`id:cb-${id}`)).toBe(false);
  }
  // The captions never moved.
  expect(app.texts()).toContain("disabled-unchecked: false");
  expect(app.texts()).toContain("disabled-checked: true");
  expect(app.texts()).toContain("disabled-mixed: mixed");
});

test("resolver probes: the unselected set — rest outline, the hover/focus/pressed swap and the swapped pressed row (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  // md.comp.checkbox.unselected.outline.color = on-surface-variant at rest…
  expect(probe(app, "probe-unselected-outline-rest")).toBe(LIGHT.onSurfaceVariant);
  // …swapping to on-surface in hover, focus AND pressed (the per-state rows).
  expect(probe(app, "probe-unselected-outline-hover")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-unselected-outline-focus")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-unselected-outline-pressed")).toBe(LIGHT.onSurface);
  // Hover/focus state layer = on-surface (unselected.(hover|focus).state-layer.color)…
  expect(probe(app, "probe-unselected-state-layer")).toBe(LIGHT.onSurface);
  // …but the PRESSED row is primary — the hub's swapped pressed data.
  expect(probe(app, "probe-unselected-pressed-layer")).toBe(LIGHT.primary);
  // The deprecated unselected mark row (never drawn — resolver completeness).
  expect(probe(app, "probe-unselected-mark")).toBe(LIGHT.onSurface);
});

test("resolver probes: selected + mixed + error + disabled follow the hub rows", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  // Selected: primary box, on-primary mark; layers swap (pressed = on-surface).
  expect(probe(app, "probe-selected-box")).toBe(LIGHT.primary);
  expect(probe(app, "probe-selected-mark")).toBe(LIGHT.onPrimary);
  expect(probe(app, "probe-selected-state-layer")).toBe(LIGHT.primary);
  expect(probe(app, "probe-selected-pressed-layer")).toBe(LIGHT.onSurface);
  // Mixed resolves through the SELECTED rows (androidx boxColor/borderColor/
  // checkmarkColor share the checked rows for Indeterminate).
  expect(probe(app, "probe-mixed-box")).toBe(LIGHT.primary);
  expect(probe(app, "probe-mixed-mark")).toBe(LIGHT.onPrimary);
  // Error set: error outline unchecked; error container + on-error mark checked;
  // error layers on both sides.
  expect(probe(app, "probe-error-unselected-outline")).toBe(LIGHT.error);
  expect(probe(app, "probe-error-unselected-state-layer")).toBe(LIGHT.error);
  expect(probe(app, "probe-error-unselected-pressed-layer")).toBe(LIGHT.error);
  expect(probe(app, "probe-error-selected-box")).toBe(LIGHT.error);
  expect(probe(app, "probe-error-selected-mark")).toBe(LIGHT.onError);
  // Disabled: on-surface @0.38 outline (unchecked) / box (checked)…
  expect(probe(app, "probe-disabled-unchecked-outline")).toBe(DISABLED);
  expect(probe(app, "probe-disabled-checked-box")).toBe(DISABLED);
  // …with a SURFACE mark on the checked box (hub + androidx agree).
  expect(probe(app, "probe-disabled-checked-mark")).toBe(LIGHT.surface);
  // The completeness pressed layer reports the enabled row (on-surface).
  expect(probe(app, "probe-disabled-pressed-layer")).toBe(LIGHT.onSurface);
});

test("checkbox: a scoped override of a state row reaches the resolver", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  // Base scope: unselected pressed layer = primary.
  expect(probe(app, "probe-base-pressed-layer")).toBe(LIGHT.primary);
  // Nested provider override of
  // `comp.checkbox.unselected.pressed.stateLayer.color` resolves to the
  // same `useCompTokens` read the component performs.
  expect(probe(app, "probe-ov-pressed-layer")).toBe("#00ff00ff");
});

test("theme switching: the resolver (and its probes) are reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/checkbox.tsx");
  expect(probe(app, "probe-unselected-outline-rest")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-selected-box")).toBe(LIGHT.primary);
  expect(probe(app, "probe-error-selected-box")).toBe(LIGHT.error);
  await app.setColorScheme("dark");
  await app.waitUntil(
    () => probe(app, "probe-unselected-outline-rest") === DARK.onSurfaceVariant,
  );
  await app.waitUntil(() => probe(app, "probe-selected-box") === DARK.primary);
  await app.waitUntil(() => probe(app, "probe-error-selected-box") === DARK.error);
  await app.waitUntil(() => probe(app, "probe-disabled-checked-mark") === DARK.surface);
  await app.setColorScheme("light");
});

test("platform branches: android (native ripple) and web (ink) press and hover without error", async () => {
  const android = await open("../../../playground/fixtures/checkbox.tsx", { platform: "android" });
  await android.press("id:cb-basic");
  await android.waitFor("text:sync: true");

  const web = await open("../../../playground/fixtures/checkbox.tsx", { platform: "web" });
  await web.press("id:cb-parent");
  await web.waitFor("text:parent: true");
  // The hover + interaction-signal paths (state layer + outline swap)
  // must not throw.
  await web.hover("id:cb-basic");
  await web.hover("id:cb-error-unchecked");
});

test("data pins: the geometry rows are transcribed field-wise AND published as tokens", () => {
  const geometry = data.geometry as unknown as {
    container: { size: number; corner: number };
    icon: { size: number };
    stateLayer: { size: number; shape: string };
  };
  const mixed = data.mixed as unknown as {
    dashWidth: number; dashHeight: number; dashCap: string;
  };
  // md.comp.checkbox.container.* — 18dp at corner 2dp (androidx ContainerSize/Shape).
  expect(geometry.container.size).toBe(18);
  expect(geometry.container.corner).toBe(2);
  // md.comp.checkbox.icon.size = 18dp (androidx IconSize).
  expect(geometry.icon.size).toBe(18);
  // md.comp.checkbox.state-layer.size/shape — 40dp corner-full.
  expect(geometry.stateLayer.size).toBe(40);
  expect(geometry.stateLayer.shape).toBe("full");
  // The androidx-derived indeterminate mark (drawCheck gravitation).
  expect(mixed.dashWidth).toBe(9);
  expect(mixed.dashHeight).toBe(2);
  expect(mixed.dashCap).toBe("square");
  // The 40dp host lifts to the 48dp target with a symmetric 4pt hitSlop.
  expect(hitSlopForTarget(geometry.stateLayer.size, geometry.stateLayer.size)).toBe(4);
  expect((data.behavior as unknown as { minTouchTarget: number }).minTouchTarget).toBe(48);

  // The same values are ADDRESSABLE tokens (the renderer reads these nodes,
  // the JSON stays the single numeric source).
  const tokens = componentTokenTree(CHECKBOX_TOKENS, null, "checkbox");
  expect(tokenPath(tokens.container.size)).toBe("comp.checkbox.container.size");
  expect(tokenPath(tokens.container.shape)).toBe("comp.checkbox.container.shape");
  expect(tokenPath(tokens.icon.size)).toBe("comp.checkbox.icon.size");
  expect(tokenPath(tokens.stateLayer.shape)).toBe("comp.checkbox.stateLayer.shape");
  expect(tokens.container.width()).toBe(geometry.container.size);
  expect(tokens.container.height()).toBe(geometry.container.size);
  expect(tokens.container.size()).toBe(geometry.container.size);
  expect(tokens.container.shape()).toBe(geometry.container.corner);
  expect(tokens.icon.size()).toBe(geometry.icon.size);
  expect(tokens.stateLayer.size()).toBe(geometry.stateLayer.size);
  // corner-full on the 40dp layer = a 20pt radius.
  expect(tokens.stateLayer.shape()).toBe(geometry.stateLayer.size / 2);
});

test("token definitions: the color tables follow the hub's row names", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern).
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
  walk(CHECKBOX_TOKENS as Record<string, unknown>, ["comp", "checkbox"]);
  // Enabled rows: the rest leaves are DIRECT (the hub's `outline.color` /
  // `outline.width`), interactions are nested hover/focus/pressed groups.
  expect(paths).toContain("comp.checkbox.unselected.outline.color");
  expect(paths).toContain("comp.checkbox.unselected.outline.width");
  expect(paths).toContain("comp.checkbox.unselected.hover.outline.color");
  expect(paths).toContain("comp.checkbox.unselected.focus.outline.width");
  expect(paths).toContain("comp.checkbox.unselected.pressed.stateLayer.color");
  expect(paths).toContain("comp.checkbox.unselected.pressed.stateLayer.opacity");
  expect(paths).toContain("comp.checkbox.selected.hover.container.color");
  expect(paths).toContain("comp.checkbox.selected.icon.color");
  // Error rows are a sub-namespace of the selection sets, and the shared
  // error layer rows stay at the error level.
  expect(paths).toContain("comp.checkbox.error.unselected.outline.color");
  expect(paths).toContain("comp.checkbox.error.selected.container.color");
  expect(paths).toContain("comp.checkbox.error.hover.stateLayer.opacity");
  // Disabled rows follow the hub's `unselected.disabled.*` /
  // `selected.disabled.*` nesting; the deprecated icon rows keep the hub's
  // top-level `disabled.{unselected,selected}.icon.*` address.
  expect(paths).toContain("comp.checkbox.unselected.disabled.outline.color");
  expect(paths).toContain("comp.checkbox.selected.disabled.container.color");
  expect(paths).toContain("comp.checkbox.selected.disabled.container.opacity");
  expect(paths).toContain("comp.checkbox.disabled.selected.icon.color");
  // No legacy names survive.
  for (const legacy of [
    "comp.checkbox.errorUnselected",
    "comp.checkbox.errorSelected",
    "comp.checkbox.unselected.content",
    "comp.checkbox.unselected.stateLayer",
    "comp.checkbox.unselected.pressedLayer",
    "comp.checkbox.unselected.outlineWidth",
    "comp.checkbox.disabled.checked",
  ]) {
    expect(paths.includes(legacy)).toBe(false);
  }
  // Null containers/outlines stay literals; the composed disabled rows are
  // derivations; colors are role references; opacities are references to
  // md.sys.state.*.stateLayerOpacity (never copied numbers).
  expect(leafKinds["comp.checkbox.unselected.container.color"]).toBe("literal");
  expect(leafKinds["comp.checkbox.selected.outline.color"]).toBe("literal");
  expect(leafKinds["comp.checkbox.selected.container.color"]).toBe("reference");
  expect(leafKinds["comp.checkbox.selected.disabled.container.color"]).toBe("reference");
  expect(leafKinds["comp.checkbox.unselected.disabled.outline.color"]).toBe("derive");
  expect(leafKinds["comp.checkbox.selected.hover.stateLayer.opacity"]).toBe("reference");
  // Widths: 2dp while an outline is drawn, 0 when it is not.
  const def = CHECKBOX_TOKENS as unknown as {
    unselected: { outline: { width: number } };
    selected: { outline: { width: number } };
    unselected_disabled?: unknown;
  };
  expect(def.unselected.outline.width).toBe(2);
  expect(def.selected.outline.width).toBe(0);
  // The hub's disabled selected outline width is 0.
  expect(
    (CHECKBOX_TOKENS as unknown as { selected: { disabled: { outline: { width: number } } } })
      .selected.disabled.outline.width,
  ).toBe(0);
});

test("token shapes: no mixed group, error sets carry no disabled rows, disabled rows no layers", () => {
  // Mixed renders through the SELECTED rows (androidx boxColor/borderColor/
  // checkmarkColor share the checked rows for Indeterminate), so the tree
  // has no `mixed` group to drift from them.
  const def = CHECKBOX_TOKENS as unknown as Record<string, any>;
  expect(def.mixed).toBe(undefined);
  // Disabled wins over error and its rows color no layers (the engine skips
  // hover/focus/active while disabled) — they live on the selection sets.
  expect(Object.keys(def.error)).toEqual([
    "unselected",
    "selected",
    "hover",
    "focus",
    "pressed",
  ]);
  expect(def.error.unselected.disabled).toBe(undefined);
  expect(def.error.selected.disabled).toBe(undefined);
  for (const row of [def.unselected.disabled, def.selected.disabled]) {
    expect(row.stateLayer).toBe(undefined);
    expect(Object.keys(row).sort()).toEqual(["container", "icon", "outline"]);
  }
});

test("token shapes: every set is structurally complete (pure data, no theme context)", () => {
  const isLeaf = (value: unknown): boolean =>
    typeof value === "function" ||
    (value !== null && typeof value === "object" && "derive" in value);
  const def = CHECKBOX_TOKENS as unknown as Record<string, any>;
  const sets = [
    def.unselected,
    def.selected,
    def.error.unselected,
    def.error.selected,
  ];
  for (const set of sets) {
    // Rest row.
    expect(set.container.color === null || isLeaf(set.container.color)).toBe(true);
    expect(set.outline.color === null || isLeaf(set.outline.color)).toBe(true);
    expect([0, 2]).toContain(set.outline.width);
    expect(isLeaf(set.icon.color)).toBe(true);
    // Interaction rows: all four slots each.
    for (const state of ["hover", "focus", "pressed"]) {
      const row = set[state];
      expect(isLeaf(row.stateLayer.color)).toBe(true);
      expect(isLeaf(row.stateLayer.opacity)).toBe(true);
      expect(row.container.color === null || isLeaf(row.container.color)).toBe(true);
      expect(row.outline.color === null || isLeaf(row.outline.color)).toBe(true);
      expect([0, 2]).toContain(row.outline.width);
      expect(isLeaf(row.icon.color)).toBe(true);
    }
  }
  for (const row of [def.unselected.disabled, def.selected.disabled]) {
    expect(row.container.color === null || isLeaf(row.container.color)).toBe(true);
    expect(row.container.opacity).toBe(0.38);
    expect(row.outline.color === null || isLeaf(row.outline.color)).toBe(true);
    expect([0, 2]).toContain(row.outline.width);
    expect(isLeaf(row.icon.color)).toBe(true);
    expect(typeof row.icon.opacity).toBe("number");
  }
  // The deprecated top-level rows stay addressable.
  for (const row of [def.disabled.unselected, def.disabled.selected]) {
    expect(isLeaf(row.icon.color)).toBe(true);
    expect(typeof row.icon.opacity).toBe("number");
  }
});

test("resolver: the state-layer opacities are the sys tokens, not constants", () => {
  const tokens = componentTokenTree(CHECKBOX_TOKENS, null, "checkbox");
  const hover = checkboxColors({ interaction: "hover" }, tokens);
  const focus = checkboxColors({ interaction: "focus" }, tokens);
  const pressed = checkboxColors({ interaction: "pressed" }, tokens);
  expect(hover.stateLayerOpacity).toBe(STATE_LAYER_OPACITY.hover);
  expect(focus.stateLayerOpacity).toBe(STATE_LAYER_OPACITY.focus);
  expect(pressed.pressedLayerOpacity).toBe(STATE_LAYER_OPACITY.pressed);
  // A theme override of a state row changes the resolver output (the same
  // read the component's `computed` performs).
  expect(pressed.pressedLayer).toBe(LIGHT.primary.slice(0, 7));
  expect(checkboxColors({ checked: true, interaction: "pressed" }, tokens).pressedLayer).toBe(
    LIGHT.onSurface.slice(0, 7),
  );
});

test("rounded strokes: the Expressive treatment constants are pinned field-wise (androidx Checkbox.kt)", () => {
  // The hub snapshot ships no stroke rows (only the 2dp container corner),
  // so the treatment cites the androidx source: CheckboxDefaults.StrokeWidth
  // = 2dp; the rounded-strokes samples stroke with StrokeCap.Round +
  // StrokeJoin.Round; the path is drawCheck's styling-fix fractions.
  expect(CHECKBOX_ROUNDED_STROKES.strokeWidth).toBe(2);
  expect(CHECKBOX_ROUNDED_STROKES.cap).toBe("round");
  expect(CHECKBOX_ROUNDED_STROKES.join).toBe("round");
  expect(CHECKBOX_ROUNDED_STROKES.path.leftX).toBe(0.25);
  expect(CHECKBOX_ROUNDED_STROKES.path.leftY).toBe(0.5);
  expect(CHECKBOX_ROUNDED_STROKES.path.crossX).toBe(0.4);
  expect(CHECKBOX_ROUNDED_STROKES.path.crossY).toBe(0.65);
  expect(CHECKBOX_ROUNDED_STROKES.path.rightX).toBe(0.75);
  expect(CHECKBOX_ROUNDED_STROKES.path.rightY).toBe(0.3);
  // The DEFAULT dash keeps its square JSON row (the View bar); only the
  // rounded branch draws the dash through the round-cap stroke.
  const mixed = data.mixed as unknown as { dashCap: string };
  expect(mixed.dashCap).toBe("square");
});

test("rounded strokes: checkmarkPath draws the check and the gravitated dash (drawCheck geometry)", () => {
  // The check at icon size 18 — fractions × 18 (the doubles are the IEEE
  // products, asserted literally).
  expect(checkmarkPath(18, 0)).toEqual([
    { x: 4.5, y: 9 },
    { x: 7.2, y: 11.700000000000001 },
    { x: 13.5, y: 5.3999999999999995 },
  ]);
  // Gravitation 1 (mixed): the cross point lerps to the exact center and
  // both end Ys to the vertical center while the end Xs stay pinned
  // ("gravitate only Y for end") — a centered 9dp dash, i.e. the JSON's
  // 25%..75% row, drawn round-ended through the stroke.
  expect(checkmarkPath(18, 1)).toEqual([
    { x: 4.5, y: 9 },
    { x: 9, y: 9 },
    { x: 13.5, y: 9 },
  ]);
});

test("rounded strokes: the Canvas mark mounts only on the rounded branch and the box still toggles", async () => {
  // Driven through the catalog app (the fixtures sit outside this task's
  // file budget; playground/selection.test.tsx is the pattern): the entry
  // page renders every example panel at once. The mark branches carry
  // `-mark-icon` / `-mark-canvas` testIDs — Canvas marks render no text,
  // so structural presence IS the branch evidence here.
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-checkbox");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:demo-checkbox-basic-mark-icon")).toBe(true);
  expect(app.shows("id:demo-checkbox-basic-mark-canvas")).toBe(false);
  expect(app.shows("id:demo-checkbox-rounded-sync-mark-canvas")).toBe(true);
  expect(app.shows("id:demo-checkbox-rounded-sync-mark-icon")).toBe(false);
  // The treatment is visual only: the rounded box toggles like any other…
  // (the two ids share no prefix relation — the id: selector prefix-matches,
  // so "rounded" would press BOTH rows at once).
  await app.press("id:demo-checkbox-rounded-sync");
  await app.waitFor("text:Sync: checked · Select all: mixed — 2dp rounded strokes.");
  // …and the tri-state row follows the hub press rule: mixed selects all
  // (onChange(true)), then the box is a plain boolean flip — it never
  // returns to mixed without a remount (the parent derives nothing here).
  await app.press("id:demo-checkbox-rounded-parent");
  await app.waitFor("text:Sync: checked · Select all: on — 2dp rounded strokes.");
  await app.press("id:demo-checkbox-rounded-parent");
  await app.waitFor("text:Sync: checked · Select all: off — 2dp rounded strokes.");
  await app.press("id:demo-checkbox-rounded-parent");
  await app.waitFor("text:Sync: checked · Select all: on — 2dp rounded strokes.");
  // The mark Canvas stays resident across the whole cycle — at mount the
  // parent was MIXED, so the round-ended dash drew through this same node.
  expect(app.shows("id:demo-checkbox-rounded-sync-mark-canvas")).toBe(true);
});
