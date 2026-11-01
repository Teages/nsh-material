/**
 * Targeted validation for the token-stack SplitButton rebuild: variant
 * content colors read on the real label spans and through the component's
 * own `splitButtonColors` resolver over the component token tree (fixture
 * probes), the token definitions' shape, the per-size typescale, the hub
 * size-set geometry (heights, trailing toggle width, inner-corner tokens,
 * menu-icon offsets), the menu cycle (open → select closes + reports →
 * toggle closes), disabled gating, theme-switch reactivity, the
 * leading-icon contract, the icon-only leading action (label omitted) and
 * the platform press-feedback branches. Theme values asserted here come
 * from src/foundation/tokens/color.json — the test fails if either the data pipeline or
 * the baseline color data drifts.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only. The action-label span IS the real component's Text (content
 * color; queried on the real `<testID>-action` segment), but
 * container/divider/outline colors are NOT carried by any span of the
 * real nodes — those assertions run through fixture probes bound to
 * `splitButtonColors` over the tree the fixture binds
 * (`useCompTokens<SplitButtonTokenContract>("split-button", SPLIT_BUTTON_TOKENS)` —
 * md.comp.split-button.*), and
 * therefore verify the RESOLVER's values and
 * reactivity, NOT the rendered visuals. Probes carry every resolved
 * value as the probe text's COLOR — the headless engine does not populate
 * span backgroundColor (coordinator-verified dead mechanism), and a null
 * resolver row (outlined container) is asserted via the fixture's marker
 * caption. Geometry and behavior (menu, presses, gating) run against the
 * real component. The chevron's rotation and the per-corner morphs are
 * Animated/transition values the headless API cannot read — pinned
 * through the token DATA (JSON + token-definition assertions) +
 * inspection, stated per test.
 */

import { expect, open, test } from "nsh/test";

import { SPLIT_BUTTON_TOKENS } from "../../../src/components/split-button/tokens";
import { cornerRadius, hitSlopForTarget, spring, springTransition, type CornerToken } from "../../../src/foundation/theme";
import splitButtonData from "../../../src/components/split-button/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  surfaceContainerLow: "#f7f2faff",
  onSurfaceVariant: "#49454fff",
  outline: "#79747eff",
  outlineVariant: "#cac4d0ff",
  onSurface: "#1d1b20",
};
const DARK = { onPrimary: "#381e72ff" };

/** on-surface at the disabled/divider opacities (withAlpha rounds the
 * alpha byte): 0.38 → …61, 0.12 → …1f, 0.10 → …1a. */
const DISABLED = {
  content: `${LIGHT.onSurface}61`,
  divider: `${LIGHT.onSurface}1f`,
  container: `${LIGHT.onSurface}1a`,
};

test("variants: the action label carries the variant content token and presses count", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  const cases: Array<[id: string, label: string, color: string]> = [
    ["filled", "Save", LIGHT.onPrimary],
    ["tonal", "Share", LIGHT.onSecondaryContainer],
    ["elevated", "Create", LIGHT.primary],
    ["outlined", "Open", LIGHT.onSurfaceVariant],
  ];
  for (const [id, label, color] of cases) {
    // The label span IS the real component's Text — queried on the real
    // leading-segment testID (`<testID>-action`).
    expect(app.spanStyle(`id:sb-${id}-action >> text:${label}`).color).toBe(color);
    await app.press(`id:sb-${id}-action`);
    await app.waitFor(`text:${id}:1`);
  }
});

test("resolver probes: container/content/divider/outline follow md.comp.button.* (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  // Every resolved value rides the probe text's COLOR (the headless
  // engine does not populate span backgroundColor — see the fixture
  // header). Containers (opaque rows):
  expect(app.spanStyle("id:probe-filled-container >> text:probe-filled-container").color).toBe(LIGHT.primary);
  expect(app.spanStyle("id:probe-tonal-container >> text:probe-tonal-container").color).toBe(LIGHT.secondaryContainer);
  expect(app.spanStyle("id:probe-elevated-container >> text:probe-elevated-container").color).toBe(LIGHT.surfaceContainerLow);
  // Outlined rests transparent (container null — hub: no container
  // token); a null color is not headlessly readable, so the same resolver
  // call drives the fixture's marker caption.
  expect(app.texts()).toContain("outlined container: null");
  // Content colors (redundant with the label spans, kept for the matrix).
  expect(app.spanStyle("id:probe-filled-content >> text:probe-filled-content").color).toBe(LIGHT.onPrimary);
  expect(app.spanStyle("id:probe-outlined-content >> text:probe-outlined-content").color).toBe(LIGHT.onSurfaceVariant);
  // The divider approximation rows (no official token — see
  // ./split-button/tokens.ts's divider note): content color @20%,
  // outlined outline @100%.
  expect(app.spanStyle("id:probe-filled-divider >> text:probe-filled-divider").color).toBe("#ffffff33");
  expect(app.spanStyle("id:probe-tonal-divider >> text:probe-tonal-divider").color).toBe("#1d192b33");
  expect(app.spanStyle("id:probe-elevated-divider >> text:probe-elevated-divider").color).toBe("#6750a433");
  expect(app.spanStyle("id:probe-outlined-divider >> text:probe-outlined-divider").color).toBe(LIGHT.outline);
  // The outlined border resolves to outline-variant (the hub token; the
  // pre-rebuild build used outline — the rebuild corrects).
  expect(app.spanStyle("id:probe-outlined-outline >> text:probe-outlined-outline").color).toBe(LIGHT.outlineVariant);
});

test("sizes: label typescale follows the cross-referenced button type tokens", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  // [label, expected fontSize, expected weight] — cross-ref from
  // md.comp.button.(size) (button.json), see the JSON's behavior.crossRef.
  const rows: Array<[string, number, number]> = [
    ["SXS", 14, 500], // label-large
    ["SSM", 14, 500], // label-large
    ["SMD", 16, 500], // title-medium
    ["SLG", 24, 400], // headline-small
    ["SXL", 32, 400], // headline-large
  ];
  for (const [label, size, weight] of rows) {
    const style = app.spanStyle(`text:${label}`);
    expect(style.fontSize).toBe(size);
    expect(style.fontWeight).toBe(weight);
  }
});

test("geometry: the JSON pins the hub size sets (heights, trailing toggle, corners, offsets)", () => {
  const size = splitButtonData.size as unknown as Record<
    string,
    {
      height: number;
      betweenSpace: number;
      innerCornerRest: CornerToken;
      innerCornerHovered: CornerToken;
      innerCornerPressed: CornerToken;
      innerCornerSelected: CornerToken;
      trailingIconSize: number;
      trailingLeadingSpace: number;
      trailingTrailingSpace: number;
      menuIconOffset: number;
      outerCorner: CornerToken;
    }
  >;
  // Heights 32/40/56/96/136; the 2dp between-space of the hub layout
  // (not rendered in the joined-pill treatment — see apiMapping.layout).
  expect(size.xs.height).toBe(32);
  expect(size.sm.height).toBe(40);
  expect(size.md.height).toBe(56);
  expect(size.lg.height).toBe(96);
  expect(size.xl.height).toBe(136);
  for (const key of Object.keys(size)) expect(size[key].betweenSpace).toBe(2);
  // Trailing toggle width = leading space + icon + trailing space:
  // 48/48/56/96/136 (equals the height for md and above).
  expect(size.xs.trailingIconSize + size.xs.trailingLeadingSpace + size.xs.trailingTrailingSpace).toBe(48);
  expect(size.sm.trailingIconSize + size.sm.trailingLeadingSpace + size.sm.trailingTrailingSpace).toBe(48);
  expect(size.md.trailingIconSize + size.md.trailingLeadingSpace + size.md.trailingTrailingSpace).toBe(56);
  expect(size.lg.trailingIconSize + size.lg.trailingLeadingSpace + size.lg.trailingTrailingSpace).toBe(96);
  expect(size.xl.trailingIconSize + size.xl.trailingLeadingSpace + size.xl.trailingTrailingSpace).toBe(136);
  // Inner-corner tokens (hub Measurements: 4dp rest at XS/S/M, 8dp L,
  // 12dp XL) resolve through the shape scale; the selected trailing
  // corner goes full (half the height) on every size.
  expect(cornerRadius(size.md.innerCornerRest, size.md.height)).toBe(4);
  expect(cornerRadius(size.md.innerCornerPressed, size.md.height)).toBe(12);
  expect(cornerRadius(size.sm.innerCornerHovered, size.sm.height)).toBe(12);
  expect(cornerRadius(size.lg.innerCornerRest, size.lg.height)).toBe(8);
  expect(cornerRadius(size.xl.innerCornerRest, size.xl.height)).toBe(12);
  expect(cornerRadius(size.lg.innerCornerPressed, size.lg.height)).toBe(20);
  for (const key of Object.keys(size)) {
    expect(size[key].innerCornerSelected).toBe("full");
    expect(cornerRadius(size[key].innerCornerSelected, size[key].height)).toBe(size[key].height / 2);
  }
  // Outer corners stay the full pill in every state (50 percent).
  for (const key of Object.keys(size)) expect(cornerRadius(size[key].outerCorner, size[key].height)).toBe(size[key].height / 2);
  // The menu icon's optical offset while collapsed (0 when open —
  // applied through the chevron motion's translateX; the Animated value
  // itself is not headlessly readable — inspection + this data pin).
  expect(size.xs.menuIconOffset).toBe(1);
  expect(size.md.menuIconOffset).toBe(2);
  expect(size.xl.menuIconOffset).toBe(6);
});

test("touch targets: hitSlop lifts the sub-48dp segments to the 48dp minimum", () => {
  expect(hitSlopForTarget(32, 32)).toBe(8); // xs leading, by height
  expect(hitSlopForTarget(40, 40)).toBe(4); // sm leading
  expect(hitSlopForTarget(48, 40)).toBe(4); // sm trailing toggle (48x40)
  expect(hitSlopForTarget(56, 56)).toBe(undefined); // md+
});

test("menu: action press, open, select closes + reports, toggle closes", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  // The trailing toggle's fixed accessibility label (hub a11y: label the
  // button to clearly indicate that there are more options).
  expect(app.shows("label:More options")).toBe(true);
  await app.press("id:sb-filled-action");
  await app.waitFor("text:filled:1");
  // The trailing toggle opens the attached menu.
  await app.press("id:sb-filled-menu");
  await app.waitFor("id:sb-filled-panel");
  await app.waitFor("text:Save as draft");
  // Selecting an item closes the menu and reports the pick.
  await app.press("id:sb-filled-item-offline");
  await app.waitFor("text:Pick: offline");
  await app.waitFor("id:sb-filled-panel", { state: "gone" });
  // The toggle opens and closes it again cleanly.
  await app.press("id:sb-filled-menu");
  await app.waitFor("id:sb-filled-panel");
  await app.press("id:sb-filled-menu");
  await app.waitFor("id:sb-filled-panel", { state: "gone" });
  expect(app.texts()).toContain("filled:1");
  expect(app.texts()).toContain("Pick: offline");
});

test("disabled: both segments reject presses and the disabled tokens show", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  await expect(() => app.press("id:sb-disabled-action")).rejects.toThrow();
  await expect(() => app.press("id:sb-disabled-menu")).rejects.toThrow();
  expect(app.texts()).toContain("disabled:0");
  expect(app.texts()).toContain("Pick: none");
  // Content on-surface @38% (the label span — the real component's Text,
  // on the real leading-segment testID).
  expect(app.spanStyle("id:sb-disabled-action >> text:Disabled").color).toBe(DISABLED.content);
  // Container on-surface @10%, divider on-surface @12% (resolver probes
  // as COLORS — evidence boundary in the header).
  expect(app.spanStyle("id:probe-filled-disabled-container >> text:probe-filled-disabled-container").color).toBe(DISABLED.container);
  expect(app.spanStyle("id:probe-filled-disabled-divider >> text:probe-filled-disabled-divider").color).toBe(DISABLED.divider);
  // The outlined border stays outline-variant while disabled (hub token;
  // full alpha — androidx dims it, recorded as a delta in the token file).
  expect(app.spanStyle("id:probe-outlined-disabled-outline >> text:probe-outlined-disabled-outline").color).toBe(LIGHT.outlineVariant);
});

test("theme switching: the tokens are reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  expect(app.spanStyle("id:sb-filled-action >> text:Save").color).toBe(LIGHT.onPrimary);
  await app.setColorScheme("dark");
  await app.waitUntil(() => app.spanStyle("id:sb-filled-action >> text:Save").color === DARK.onPrimary);
  await app.setColorScheme("light");
  await app.waitUntil(() => app.spanStyle("id:sb-filled-action >> text:Save").color === LIGHT.onPrimary);
});

test("icon contract: a named leading icon renders and the action stays pressable", async () => {
  const app = await open("../../../playground/fixtures/split-button.tsx");
  await app.press("id:sb-icon-action");
  await app.waitFor("text:1");
});

test("icon-only: the label-less leading action reports presses and keeps the menu arm", async () => {
  // The icon-only branch has no fixture probe (fixtures are frozen for
  // this change) — the catalog's icon-only demo drives the REAL
  // component: label omitted, icon kept (hub anatomy: the leading button
  // is "icon, label text, or both"). NOTE: accessibilityLabel surfaces
  // through `label:` queries on fixture pages (button.test.tsx "Add to
  // favorites") but NOT on catalog detail pages — the same component's
  // literal "More options" label fails shows()/waitFor() there too
  // (observed engine limitation, recorded; the icon-only action's name
  // rides actionAccessibilityLabel = "Save document").
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-split-button");
  await app.waitFor("id:detail-page");
  // The component renders only suffixed ids (`<testID>-action` etc. —
  // the wrapper View takes no testID), so probe the leading segment.
  expect(app.shows("id:demo-splitbutton-icon-action")).toBe(true);
  // The icon-only action reports like any leading action.
  await app.press("id:demo-splitbutton-icon-action");
  await app.waitFor("text:Action pressed: 1");
  // The trailing chevron arm opens the attached menu unchanged.
  await app.press("id:demo-splitbutton-icon-menu");
  await app.waitFor("id:demo-splitbutton-icon-panel");
  await app.press("id:demo-splitbutton-icon-item-draft");
  await app.waitFor("id:demo-splitbutton-icon-panel", { state: "gone" });
});

test("platform branches: android (native ripple) and web (ink) render, press and open the menu", async () => {
  const android = await open("../../../playground/fixtures/split-button.tsx", { platform: "android" });
  await android.press("id:sb-filled-action");
  await android.waitFor("text:filled:1");
  await android.press("id:sb-filled-menu");
  await android.waitFor("id:sb-filled-panel");

  const web = await open("../../../playground/fixtures/split-button.tsx", { platform: "web" });
  await web.press("id:sb-filled-action");
  await web.waitFor("text:filled:1");
  await web.hover("id:sb-filled-action"); // hover state layer path must not throw
});

test("motion + divider data: the morph spring, rotation scheme and divider opacities are transcribed", () => {
  const motion = splitButtonData.motion as unknown as {
    pressMorph: { spring: string };
    chevronRotation: { scheme: string; token: string };
  };
  // androidx evidence (hub silent): the morph rides DefaultEffects — its
  // CSS approximation via springTransition is critically damped (~150ms,
  // no overshoot control point).
  const morph = springTransition(spring(motion.pressMorph.spring as "defaultEffects"));
  expect(morph.transitionDuration).toBeGreaterThanOrEqual(100);
  expect(morph.transitionDuration).toBeLessThanOrEqual(200);
  expect(morph.transitionTimingFunction).not.toContain("1."); // ζ ≥ 1: no overshoot fold
  // The chevron rotation is pinned to the hub's STANDARD scheme.
  expect(motion.chevronRotation.scheme).toBe("standard");
  expect(motion.chevronRotation.token).toBe("fastSpatial");
  // State-layer opacities resolve through sys.json, never duplicated. The
  // divider rows (content @20%, outline @100%, disabled on-surface @0.12)
  // are token DERIVATIONS now — their resolved alpha is pinned by the
  // resolver probes above (…#33 / …#1f) and their shape by the token-
  // definition test below; the variant rows here carry elevation only.
  const variants = splitButtonData.variant as unknown as Record<
    string,
    { elevation: { rest: string; disabled?: string } }
  >;
  expect("divider" in variants.filled).toBe(false);
  expect("disabledDivider" in variants.filled).toBe(false);
  expect("container" in variants.filled).toBe(false);
  // Only elevated carries a rest shadow; it drops when disabled.
  expect(variants.filled.elevation.rest).toBe("level0");
  expect(variants.elevated.elevation.rest).toBe("level1");
  expect(variants.elevated.elevation.disabled).toBe("level0");
});

test("token definitions: the four variant rows are component tokens whose paths are the override keys", () => {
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
  walk(SPLIT_BUTTON_TOKENS as Record<string, unknown>, ["comp", "split-button"]);
  for (const variant of ["filled", "tonal", "elevated", "outlined"]) {
    for (const leaf of [
      "container",
      "content",
      "stateLayer",
      "outline",
      "divider",
      "disabled.container",
      "disabled.content",
      "disabled.outline",
      "disabled.divider",
    ]) {
      expect(paths).toContain(`comp.split-button.${variant}.${leaf}`);
    }
  }
  // 5 enabled leaves + 4 disabled ones per variant; the disabled rows color
  // no state layer (the engine skips hover/focus/active while disabled).
  expect(paths.length).toBe(4 * (5 + 4));
  // Leaf kinds: variant 2/3/4 rest on role references, outlined's container
  // and every non-outlined border are null literals, the disabled rows and
  // the divider approximations are derivations.
  expect(leafKinds["comp.split-button.filled.container"]).toBe("reference");
  expect(leafKinds["comp.split-button.elevated.container"]).toBe("reference");
  expect(leafKinds["comp.split-button.outlined.container"]).toBe("literal");
  expect(leafKinds["comp.split-button.filled.outline"]).toBe("literal");
  expect(leafKinds["comp.split-button.outlined.outline"]).toBe("reference");
  expect(leafKinds["comp.split-button.filled.divider"]).toBe("derive");
  expect(leafKinds["comp.split-button.outlined.divider"]).toBe("reference");
  expect(leafKinds["comp.split-button.filled.disabled.container"]).toBe("derive");
  expect(leafKinds["comp.split-button.filled.disabled.content"]).toBe("derive");
  expect(leafKinds["comp.split-button.filled.disabled.divider"]).toBe("derive");
  expect(leafKinds["comp.split-button.outlined.disabled.outline"]).toBe("reference");
  expect(leafKinds["comp.split-button.filled.disabled.stateLayer"]).toBe(undefined);
  // Values (field-wise): the disabled pair and the outlined rows.
  const def = SPLIT_BUTTON_TOKENS as unknown as Record<string, any>;
  expect(def.outlined.container).toBeNull();
  expect(def.filled.disabled.outline).toBeNull();
  expect(def.outlined.disabled.container).toBeNull();
});
