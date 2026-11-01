/**
 * STRUCTURE pins for the fab-menu token migration (`md.comp.fab-menu.*` →
 * `comp.fabMenu.*`, registration key `fabMenu`, hub row names verbatim).
 *
 * The tree is walked as data (no mount needed): every leaf path is checked
 * against the hub's tables, the leaf KIND is pinned (geometry literals, whole
 * `md.sys.elevation.level*` references, sys state-layer opacity references, the
 * derived `label-text.type` aggregate and the two `derive(...)` disabled
 * leaves), and ./tokens.json is checked to carry provenance/motion/behavior
 * only — never a second copy of a tokenized value.
 *
 * WHAT IS NOT HERE: rendered colors/geometry (fab-menu-colors pins the spans,
 * fab-menu.test pins the theme override on the REAL component). The motion,
 * scrim/behavior records and the androidx-only min-width record stay JSON
 * evidence and are pinned as such.
 */

import { expect, test } from "nsh/test";

import { FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS } from "../../../src/components/fab-menu/tokens";
import menuData from "../../../src/components/fab-menu/tokens.json";
import { cornerRadius, hitSlopForTarget } from "../../../src/foundation/theme";

/** One leaf's default form: a literal value, a sys REFERENCE (a function
 * returning a token node) or a `derive(...)` wrapper. */
const kind = (value: unknown): string =>
  typeof value === "function"
    ? "reference"
    : value !== null && typeof value === "object" && "derive" in value
      ? "derive"
      : "literal";

/** Every leaf path of a definition, prefixed with the hub namespace. */
function leafPaths(
  defaults: Record<string, unknown>,
  namespace: string[],
): { paths: string[]; kinds: Record<string, string> } {
  const paths: string[] = [];
  const kinds: Record<string, string> = {};
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        kinds[path] = kind(value);
      }
    }
  };
  walk(defaults, namespace);
  return { paths, kinds };
}

const TREE = leafPaths(FAB_MENU_TOKENS as unknown as Record<string, unknown>, [
  "comp",
  "fabMenu",
]);

const definition = FAB_MENU_TOKENS as unknown as Record<string, any>;

test("registration key + namespace: the hub's md.comp.fab-menu is comp.fabMenu.*", () => {
  expect(FAB_MENU_TOKEN_NAME).toBe("fabMenu");
  // Every leaf lives under the hub namespace — no legacy `comp.fab-menu`,
  // `close.*`, `item.*` or `disabled`-style row left behind.
  for (const path of TREE.paths) expect(path.startsWith("comp.fabMenu.")).toBe(true);
});

test("rows: the common set is the hub's closeButton/menuItem table (verbatim names)", () => {
  // md.comp.fab-menu.close-button.*
  for (const path of [
    "comp.fabMenu.closeButton.container.height",
    "comp.fabMenu.closeButton.container.width",
    "comp.fabMenu.closeButton.container.elevation",
    "comp.fabMenu.closeButton.container.shape",
    "comp.fabMenu.closeButton.icon.size",
    "comp.fabMenu.closeButton.betweenSpace",
    // md.comp.fab-menu.menu-item.*
    "comp.fabMenu.menuItem.container.height",
    "comp.fabMenu.menuItem.container.elevation",
    "comp.fabMenu.menuItem.container.shape",
    "comp.fabMenu.menuItem.icon.size",
    "comp.fabMenu.menuItem.leadingSpace",
    "comp.fabMenu.menuItem.iconLabelSpace",
    "comp.fabMenu.menuItem.trailingSpace",
    "comp.fabMenu.menuItem.betweenSpace",
  ])
    expect(TREE.paths).toContain(path);
  // The label TYPOGRAPHY row: the five hub columns plus the derived aggregate.
  for (const column of ["font", "size", "lineHeight", "tracking", "weight", "type"])
    expect(TREE.paths).toContain(`comp.fabMenu.menuItem.labelText.${column}`);
  // The derived aggregate is a derive leaf over its columns; the columns
  // themselves are sys references.
  expect(TREE.kinds["comp.fabMenu.menuItem.labelText.type"]).toBe("derive");
  expect(TREE.kinds["comp.fabMenu.menuItem.labelText.size"]).toBe("reference");
  // Geometry/paddings are plain literals; the elevations are the WHOLE
  // md.sys.elevation.level* rows (references), never level names.
  expect(definition.closeButton.container.height).toBe(56);
  expect(definition.closeButton.container.width).toBe(56);
  expect(definition.closeButton.container.shape).toBe("full");
  expect(definition.closeButton.icon.size).toBe(20);
  expect(definition.closeButton.betweenSpace).toBe(8);
  expect(definition.menuItem.container.height).toBe(56);
  expect(definition.menuItem.container.shape).toBe("full");
  expect(definition.menuItem.icon.size).toBe(24);
  expect(definition.menuItem.leadingSpace).toBe(24);
  expect(definition.menuItem.iconLabelSpace).toBe(8);
  expect(definition.menuItem.trailingSpace).toBe(24);
  expect(definition.menuItem.betweenSpace).toBe(4);
  expect(TREE.kinds["comp.fabMenu.closeButton.container.elevation"]).toBe("reference");
  expect(TREE.kinds["comp.fabMenu.menuItem.container.elevation"]).toBe("reference");
  // Corner-full resolves to half the 56dp container (md.sys.shape.corner.full).
  expect(cornerRadius("full", 56)).toBe(28);
  expect(cornerRadius("full", 80)).toBe(40);
});

test("rows: the three close-button sets and the three list-item sets", () => {
  for (const set of ["primary", "secondary", "tertiary"]) {
    const base = `comp.fabMenu.${set}.closeButton`;
    for (const leaf of ["container.color", "container.shadowColor", "icon.color"])
      expect(TREE.paths).toContain(`${base}.${leaf}`);
    for (const state of ["hovered", "focused", "pressed"]) {
      for (const leaf of ["container.elevation", "stateLayer.color", "stateLayer.opacity", "icon.color"])
        expect(TREE.paths).toContain(`${base}.${state}.${leaf}`);
      // The per-state elevation is a whole level row; the opacity is its sys
      // state row; the state layer color is the set's content reference.
      expect(TREE.kinds[`${base}.${state}.container.elevation`]).toBe("reference");
      expect(TREE.kinds[`${base}.${state}.stateLayer.opacity`]).toBe("reference");
      expect(TREE.kinds[`${base}.${state}.stateLayer.color`]).toBe("reference");
    }
  }
  for (const set of ["primaryContainer", "secondaryContainer", "tertiaryContainer"]) {
    const base = `comp.fabMenu.${set}.listItem`;
    for (const leaf of [
      "container.color",
      "container.shadowColor",
      "icon.color",
      "labelText.color",
    ])
      expect(TREE.paths).toContain(`${base}.${leaf}`);
    for (const state of ["hovered", "focused", "pressed"]) {
      for (const leaf of [
        "container.elevation",
        "stateLayer.color",
        "stateLayer.opacity",
        "icon.color",
        "labelText.color",
      ])
        expect(TREE.paths).toContain(`${base}.${state}.${leaf}`);
    }
  }
  // 3 close sets × 15 hub rows + 3 list-item sets × 19 hub rows (the common
  // `comp.fabMenu.closeButton.*` rows are pinned by the previous test).
  const closeLeaves = TREE.paths.filter((p) =>
    /\.(primary|secondary|tertiary)\.closeButton\./.test(p),
  ).length;
  const itemLeaves = TREE.paths.filter((p) => /\.listItem\./.test(p)).length;
  expect(closeLeaves).toBe(3 * 15);
  expect(itemLeaves).toBe(3 * 19);
});

test("the disabled pair is a derive leaf (no hub disabled rows exist)", () => {
  expect(TREE.paths).toContain("comp.fabMenu.disabled.containerColor");
  expect(TREE.paths).toContain("comp.fabMenu.disabled.contentColor");
  // Both are `derive(...)` leaves (on-surface @0.12 / @0.38 in the reading
  // scope) — not literals, not single role references.
  expect(TREE.kinds["comp.fabMenu.disabled.containerColor"]).toBe("derive");
  expect(TREE.kinds["comp.fabMenu.disabled.contentColor"]).toBe("derive");
  // The resolved values are the md.sys.state defaults (asserted on the real
  // disabled label span in fab-menu-colors.test.tsx).
});

test("tokens.json keeps provenance only — no duplicated value columns", () => {
  const data = menuData as unknown as Record<string, unknown>;
  // The former geometry/elevation tables are GONE (their values live once, in
  // the token tree) — a divergent duplicate can never come back unnoticed.
  expect(data.common).toBeNull();
  expect(data.closeButtonElevation).toBeNull();
  expect(data.itemElevation).toBeNull();
  // …while the provenance/behavior records stay.
  expect(typeof data.tokenTree).toBe("object");
  expect(typeof data.apiMapping).toBe("object");
  expect(typeof data.motion).toBe("object");
  expect(typeof data.behavior).toBe("object");
  expect(typeof data.legacy).toBe("object");
  expect(typeof data.stateLayers).toBe("object");
  const tree = data.tokenTree as {
    namespace: string;
    registrationKey: string;
    retiredDuplicates: string;
  };
  expect(tree.namespace).toBe("comp.fabMenu");
  expect(tree.registrationKey).toBe(FAB_MENU_TOKEN_NAME);
  expect(tree.retiredDuplicates).toContain("GONE");
  // androidx's min-width is deliberately NOT a token (the hub publishes none).
  const androidx = data.androidxDelta as {
    menuItemMinWidth: { value: number; source: string; applied: string };
  };
  expect(androidx.menuItemMinWidth.value).toBe(56);
  expect(androidx.menuItemMinWidth.source).toContain("FabMenuItemMinWidth");
  expect(androidx.menuItemMinWidth.applied).toContain("FAB_MENU_MIN_WIDTH");
});

test("data pins: the official stagger/toggle motion scheme + the scrim/behavior records are transcribed", () => {
  const motion = menuData.motion as unknown as {
    stagger: {
      countSpring: string;
      itemWidthSpring: string;
      itemAlphaSpring: string;
      applied: string;
      rootCause: string;
    };
    toggle: { progressSpring: string; applied: string };
  };
  // androidx evidence (hub motion-silent): SlowEffects count spring,
  // FastSpatial width + FastEffects alpha per item.
  expect(motion.stagger.countSpring).toBe("slowEffects");
  expect(motion.stagger.itemWidthSpring).toBe("fastSpatial");
  expect(motion.stagger.itemAlphaSpring).toBe("fastEffects");
  expect(motion.stagger.applied).toContain("40ms");
  // The official FastEffects ALPHA SPRING is applied (an interim timing
  // projection, adopted under a disproved "headless springs never resolve"
  // hypothesis, was reverted); the stagger stays cosmetic — never presence.
  expect(motion.stagger.applied).toContain("ALPHA SPRING");
  // The R3a item-text failures were fixture geometry (upward menus above
  // the first Scroll rows clip at the scroll content origin — real
  // platform clipping parity), not a motion or engine bug.
  expect(motion.stagger.rootCause).toContain("fixture geometry");
  expect(motion.stagger.rootCause).toContain("screen.rs");
  // The toggle rides FastSpatial (androidx ToggleFloatingActionButton).
  expect(motion.toggle.progressSpring).toBe("fastSpatial");
  // NO scrim (hub-silent, androidx draws none) — recorded, not guessed.
  const behavior = menuData.behavior as unknown as { scrim: string };
  expect(behavior.scrim.startsWith("NONE")).toBe(true);
  // The state-layer opacities resolve through sys.json, never duplicated (the
  // rows are token leaves now; the JSON records the sys values as provenance).
  const sl = menuData.stateLayers as unknown as {
    hover: string;
    focus: string;
    pressed: string;
    source: string;
  };
  expect(sl.hover).toContain("0.08");
  expect(sl.focus).toContain("0.1");
  expect(sl.pressed).toContain("0.1");
  expect(sl.source).toContain("token leaves");
});

test("touch targets: every fab-menu element is 56dp — no hitSlop needed", () => {
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
});
