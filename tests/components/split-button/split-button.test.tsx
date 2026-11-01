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
 * (`useCompTokens<ButtonTokenContract>("button", BUTTON_TOKENS)` —
 * md.comp.button.*, read one-way because the hub reuses the Button sets), and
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
import { BUTTON_TOKENS } from "../../../src/components/button/tokens";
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
  // The divider approximation rows (no official token — see the
  // splitButtonColors note): content color @20%, outlined outline @100%.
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

test("geometry: the token definitions pin the hub size sets (heights, trailing toggle, corners)", () => {
  const sets = SPLIT_BUTTON_TOKENS as unknown as Record<
    string,
    {
      container: { height: number; shape: CornerToken | "full" };
      betweenSpace: number;
      innerCorner: {
        cornerSize: CornerToken;
        hovered: { cornerSize: CornerToken };
        pressed: { cornerSize: CornerToken };
      };
      outerCorner?: { cornerSize: number };
      leadingButton: { leadingSpace: number; trailingSpace: number };
      trailingButton: {
        icon: { size: number };
        leadingSpace: number;
        trailingSpace: number;
        innerCorner: { selected: { cornerSize: number } };
      };
    }
  >;
  // Heights 32/40/56/96/136; the 2dp between-space of the hub layout
  // (not rendered in the joined-pill treatment — see apiMapping.layout).
  expect(sets.xsmall.container.height).toBe(32);
  expect(sets.small.container.height).toBe(40);
  expect(sets.medium.container.height).toBe(56);
  expect(sets.large.container.height).toBe(96);
  expect(sets.xlarge.container.height).toBe(136);
  for (const key of Object.keys(sets)) expect(sets[key].betweenSpace).toBe(2);
  // Trailing toggle width = leading space + icon + trailing space:
  // 48/48/56/96/136 (equals the height for md and above).
  const trailingWidth = (key: string) =>
    sets[key].trailingButton.leadingSpace +
    sets[key].trailingButton.icon.size +
    sets[key].trailingButton.trailingSpace;
  expect(trailingWidth("xsmall")).toBe(48);
  expect(trailingWidth("small")).toBe(48);
  expect(trailingWidth("medium")).toBe(56);
  expect(trailingWidth("large")).toBe(96);
  expect(trailingWidth("xlarge")).toBe(136);
  // Inner-corner tokens (hub Measurements: 4dp rest at XS/S/M, 8dp L,
  // 12dp XL) resolve through the shape scale; the selected trailing
  // corner goes full (half the height) on every size.
  expect(cornerRadius(sets.medium.innerCorner.cornerSize, 56)).toBe(4);
  expect(cornerRadius(sets.medium.innerCorner.pressed.cornerSize, 56)).toBe(12);
  expect(cornerRadius(sets.small.innerCorner.hovered.cornerSize, 40)).toBe(12);
  expect(cornerRadius(sets.large.innerCorner.cornerSize, 96)).toBe(8);
  expect(cornerRadius(sets.xlarge.innerCorner.cornerSize, 136)).toBe(12);
  expect(cornerRadius(sets.large.innerCorner.pressed.cornerSize, 96)).toBe(20);
  for (const key of Object.keys(sets)) {
    expect(sets[key].trailingButton.innerCorner.selected.cornerSize).toBe(
      sets[key].container.height / 2,
    );
  }
  // Outer corners stay the full pill in every state (50 percent): the four
  // sets without an explicit outer-corner row use container.shape
  // (md.sys.shape.corner.full), xsmall consumes its own 50-percent row.
  for (const key of Object.keys(sets)) {
    const shape = sets[key].outerCorner?.cornerSize ?? cornerRadius(sets[key].container.shape, sets[key].container.height);
    expect(shape).toBe(sets[key].container.height / 2);
  }
  expect(sets.xsmall.outerCorner?.cornerSize).toBe(16);
  for (const key of ["small", "medium", "large", "xlarge"]) {
    expect("outerCorner" in sets[key]).toBe(false);
  }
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

test("motion + measurement provenance: the androidx morph spring, the rotation scheme and the menu-icon offsets", () => {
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
  // The menu icon's optical offset while collapsed (0 when open —
  // applied through the chevron motion's translateX; the Animated value
  // itself is not headlessly readable — inspection + this data pin). It is
  // a hub Measurement, not a token row.
  const measurements = splitButtonData.measurements as unknown as {
    menuIconOffset: Record<string, number>;
  };
  expect(measurements.menuIconOffset.xs).toBe(1);
  expect(measurements.menuIconOffset.md).toBe(2);
  expect(measurements.menuIconOffset.xl).toBe(6);
  // The color, state-layer AND elevation rows are the Button family's: the
  // hub's split-button Color section reuses md.comp.button.* verbatim.
  const buttonDefaults = BUTTON_TOKENS as unknown as Record<string, any>;
  expect(typeof buttonDefaults.elevated.container.elevation).toBe("function");
  expect(buttonDefaults.outlined.container.color).toBeNull();
  expect("size" in (splitButtonData as unknown as Record<string, unknown>)).toBe(false);
  expect("variant" in (splitButtonData as unknown as Record<string, unknown>)).toBe(false);
});

test("token definitions: the five size sets are component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern).
  const paths: string[] = [];
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const leafKinds: Record<string, string> = {};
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
  walk(SPLIT_BUTTON_TOKENS as unknown as Record<string, unknown>, ["comp", "splitButton"]);
  for (const size of ["xsmall", "small", "medium", "large", "xlarge"]) {
    for (const leaf of [
      "container.height",
      "container.shape",
      "betweenSpace",
      "innerCorner.cornerSize",
      "innerCorner.hovered.cornerSize",
      "innerCorner.pressed.cornerSize",
      "leadingButton.leadingSpace",
      "leadingButton.trailingSpace",
      "trailingButton.icon.size",
      "trailingButton.leadingSpace",
      "trailingButton.trailingSpace",
      "trailingButton.innerCorner.selected.cornerSize",
    ]) {
      expect(paths).toContain(`comp.splitButton.${size}.${leaf}`);
    }
  }
  // xsmall's extra hub row only (no invented row for the other four).
  expect(paths).toContain("comp.splitButton.xsmall.outerCorner.cornerSize");
  for (const size of ["small", "medium", "large", "xlarge"]) {
    expect(paths.some((path) => path.startsWith(`comp.splitButton.${size}.outerCorner`))).toBe(false);
  }
  // 12 leaves per set + the xsmall-only outer corner.
  expect(paths.length).toBe(5 * 12 + 1);
  // Every hub geometry leaf is a literal value, never a reference/derive.
  for (const path of paths) expect(leafKinds[path]).toBe("literal");
  const def = SPLIT_BUTTON_TOKENS as unknown as Record<string, any>;
  expect(def.xsmall.container).toEqual({ height: 32, shape: "full" });
  expect(def.xlarge.trailingButton.icon.size).toBe(50);
  expect(def.medium.innerCorner.cornerSize).toBe("extraSmall");
  expect(def.large.innerCorner.hovered.cornerSize).toBe("largeIncreased");
});

test("override: splitButton geometry and the reused button label row reach REAL consumers", async () => {
  const app = await open("../../../playground/fixtures/split-button-override.tsx", { clock: {} });
  await app.clock.runFor(300);
  // The wrapper's onLayout frame: medium.container.height 56 → 72 on the
  // REAL action/chevron row.
  const frame = (prefix: string) =>
    app
      .texts()
      .find((t) => t.startsWith(prefix))!
      .split(" ")[1]
      .split("x")
      .map(Number);
  const [, defaultHeight] = frame("default ");
  const [, overrideHeight] = frame("override ");
  expect(defaultHeight).toBe(56);
  expect(overrideHeight).toBe(72);
  // The action label span is the REAL component's Text: the reused
  // `button.filled.labelText.color` row (the split-button's one-way second
  // binding) reaches it (on-primary default → the distinctive override).
  expect(app.spanStyle("id:sbo-default-action >> text:Save").color).toBe(LIGHT.onPrimary);
  expect(app.spanStyle("id:sbo-override-action >> text:Save").color).toBe("#00ff00ff");
  // Both probes read the trees in the overriding scope under the same keys
  // (`comp.splitButton` / `comp.button`).
  expect(app.texts()).toContain("72");
  expect(app.texts()).toContain("#00ff00ff");
});
