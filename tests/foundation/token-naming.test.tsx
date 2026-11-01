/**
 * Progressive spec-naming guard for component tokens.
 *
 * A family is added to MIGRATED only AFTER its `md.comp.*` paths follow the
 * M3 hub's row names and its non-color columns (size / shape / elevation /
 * state / font) exist as addressable tokens. The guard then fails if the family
 * drifts back to a legacy shape, so the migration cannot silently regress while
 * the remaining families are converted one at a time.
 *
 * Rules encoded here (all read from the DEFINITION trees, so the resolver and
 * the theme override surface cannot disagree):
 * 1. every leaf path of a migrated namespace starts with the spec prefix
 *    (Button: `comp.button.<variant|size>.…`, Card: `comp.<variant>Card.…`);
 * 2. legacy row segments (`content`, a row-level `stateLayer`, `toggle.*`)
 *    never come back;
 * 3. the rows that make a dimension "done" are present (a color row alone is
 *    not a migrated dimension).
 *
 * NOT in MIGRATED yet (the backlog): badge, bottom-sheet, button-group,
 * carousel, checkbox, chip, date-picker, date-range-picker, dialog, divider,
 * docked-toolbar, fab, fab-menu, floating-toolbar, list, loading-indicator,
 * menu, navigation-bar, navigation-drawer, navigation-rail, navigation-suite,
 * progress, pull-to-refresh, radio, rich-tooltip, scroll-field, scrollbar,
 * search-bar, search-view, segmented-button, side-sheet, slider, snackbar,
 * split-button, switch, tabs, text-field, time-picker, tooltip, top-app-bar,
 * icon-button (the one family inside the Button pilot's folder that still
 * uses the old shape).
 */

import { expect, test } from "nsh/test";

import { BUTTON_TOKENS } from "../../src/components/button/tokens";
import { CARD_TOKENS, CARD_TOKEN_NAMES } from "../../src/components/card/tokens";

/** Every leaf path of a definition object, prefixed with its namespace. */
function leafPaths(defaults: Record<string, unknown>, namespace: string[]): string[] {
  const paths: string[] = [];
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        paths.push(prefix.concat(key).join("."));
      }
    }
  };
  walk(defaults, namespace);
  return paths;
}

/** The migrated families and the namespace tokens each one owns. */
const MIGRATED: Array<{ family: string; namespaces: Array<[string, Record<string, unknown>]> }> = [
  {
    family: "button",
    namespaces: [["comp.button", BUTTON_TOKENS as unknown as Record<string, unknown>]],
  },
  {
    family: "card",
    namespaces: [
      [`comp.${CARD_TOKEN_NAMES.filled}`, CARD_TOKENS.filled as unknown as Record<string, unknown>],
      [`comp.${CARD_TOKEN_NAMES.elevated}`, CARD_TOKENS.elevated as unknown as Record<string, unknown>],
      [`comp.${CARD_TOKEN_NAMES.outlined}`, CARD_TOKENS.outlined as unknown as Record<string, unknown>],
    ],
  },
];

/** The variant/size segment the spec puts directly under the namespace. */
const SPEC_PREFIX: Record<string, RegExp> = {
  button: /^comp\.button\.(filled|tonal|elevated|outlined|text|xsmall|small|medium|large|xlarge)\./,
  card: /^comp\.(filledCard|elevatedCard|outlinedCard)\./,
};

/** Row segments the legacy shape used; a migrated family must not use them. */
const LEGACY = [
  /\.content$/,
  /\.content\./,
  /^comp\.button\.[a-z]+\.stateLayer$/,
  /^comp\.button\.[a-z]+\.toggle\.(selected|unselected)/,
  /^comp\.card\./,
];

for (const { family, namespaces } of MIGRATED) {
  test(`migrated family ${family}: paths follow the spec row names`, () => {
    const prefix = SPEC_PREFIX[family];
    expect(prefix !== undefined).toBe(true);
    for (const [namespace, defaults] of namespaces) {
      const paths = leafPaths(defaults, namespace.split("."));
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) {
        expect(path).toMatch(prefix as RegExp);
        for (const legacy of LEGACY) expect(path).not.toMatch(legacy);
      }
    }
  });
}

test("migrated families expose the dimension rows a theme can override", () => {
  const button = leafPaths(
    BUTTON_TOKENS as unknown as Record<string, unknown>,
    ["comp", "button"],
  );
  // Color rows: label and icon are separate leaves; interactions carry the
  // state-layer opacity as a token.
  expect(button).toContain("comp.button.filled.labelText.color");
  expect(button).toContain("comp.button.filled.icon.color");
  expect(button).toContain("comp.button.filled.hovered.stateLayer.opacity");
  expect(button).toContain("comp.button.filled.disabled.labelText.opacity");
  // Size rows: height, both resting corners, the pressed corner + spring, the
  // padding/icon spaces and the label TextStyle.
  expect(button).toContain("comp.button.medium.container.height");
  expect(button).toContain("comp.button.medium.container.shape.round");
  expect(button).toContain("comp.button.medium.container.shape.square");
  expect(button).toContain("comp.button.medium.pressed.container.shape");
  expect(button).toContain(
    "comp.button.medium.pressed.container.cornerSize.motion.spring.stiffness",
  );
  expect(button).toContain("comp.button.medium.leadingSpace");
  expect(button).toContain("comp.button.medium.labelText");

  for (const name of [CARD_TOKEN_NAMES.filled, CARD_TOKEN_NAMES.elevated, CARD_TOKEN_NAMES.outlined]) {
    const card = leafPaths(
      CARD_TOKENS[
        (name.replace("Card", "") as "filled" | "elevated" | "outlined")
      ] as unknown as Record<string, unknown>,
      ["comp", name],
    );
    // Container dimensions + the three interaction rows + the disabled rows.
    expect(card).toContain(`comp.${name}.container.color`);
    expect(card).toContain(`comp.${name}.container.elevation`);
    expect(card).toContain(`comp.${name}.container.shape`);
    expect(card).toContain(`comp.${name}.hover.stateLayer.opacity`);
    expect(card).toContain(`comp.${name}.focus.stateLayer.opacity`);
    expect(card).toContain(`comp.${name}.pressed.stateLayer.opacity`);
    expect(card).toContain(`comp.${name}.disabled.container.opacity`);
    expect(card).toContain(`comp.${name}.outline.width`);
  }
});
