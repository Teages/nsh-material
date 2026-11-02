/**
 * The Dialog family suite: BOTH hub token sets on the spec row names
 * (`md.comp.dialog` → `comp.dialog.*`, `md.comp.full-screen-dialog` →
 * `comp.fullScreenDialog.*`), the token definitions' shape/leaf kinds, the
 * five-column typography rows with their derived `type` aggregate, the
 * renderer's real Text spans (typography + the content colors), the resolver
 * probes for the View/Canvas channels (card, scrim, divider, icon, full-screen
 * header), the JSON §Measurements data pins and the dark scheme.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): `spanStyle` reads TEXT spans only
 * (and carries their `color`, not their `backgroundColor`), so every View or
 * Canvas channel — the card, scrim, divider bar, header bar, Icon paint — is
 * verified through COLOR-ENCODED probe Texts bound to the component token
 * trees the renderers read, and real-layout pixels remain pending the CDP
 * runtime verification wave. The real component's own spans (headline,
 * supporting text, action labels, the full-screen title) ARE asserted below.
 * Theme values asserted here come from src/foundation/tokens/color.json — the
 * test fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import {
  type ComponentTokenTree,
  componentTokenTree,
} from "../../../src/foundation/component-tokens";
import {
  DIALOG_TOKENS,
  DIALOG_TOKEN_NAME,
  FULL_SCREEN_DIALOG_TOKENS,
  FULL_SCREEN_DIALOG_TOKEN_NAME,
  type DialogTokenContract,
  type FullScreenDialogTokenContract,
} from "../../../src/components/dialog/tokens";
import dialogData from "../../../src/components/dialog/tokens.json";
import { cornerRadius, typeStyle } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) values the assertions
 * below pin to (`spanStyle` reports `#rrggbbaa`; the baseline data stores
 * 6-digit hex the engine normalizes; the 32% scrim alpha byte =
 * round(0.32 × 255) = 82 = 0x52). */
const LIGHT = {
  container: "#ece6f0ff",
  scrim: "#00000052",
  icon: "#625b71ff",
  headline: "#1d1b20ff",
  supporting: "#49454fff",
  action: "#6750a4ff",
  divider: "#cac4d0ff",
  surface: "#fef7ffff",
  surfaceContainer: "#f3edf7ff",
};
const DARK = {
  container: "#2b2930ff",
  scrim: "#00000052",
  icon: "#ccc2dcff",
  headline: "#e6e0e9ff",
  supporting: "#cac4d0ff",
  action: "#d0bcffff",
  divider: "#49454fff",
  surface: "#141218ff",
  surfaceContainer: "#211f26ff",
};

const BODY = "This will reset all settings to their defaults. This cannot be undone.";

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

/** The leaf KIND of every path of a definition (for the reference / derive /
 * literal classification assertions). */
function leafKinds(defaults: Record<string, unknown>, namespace: string[]): Record<string, string> {
  const kinds: Record<string, string> = {};
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        kinds[prefix.concat(key).join(".")] =
          typeof value === "function"
            ? "reference"
            : value !== null && typeof value === "object" && "derive" in value
              ? "derive"
              : "literal";
      }
    }
  };
  walk(defaults, namespace);
  return kinds;
}

/** The hub's basic set: 45 table rows = 37 defined here + the 7 deprecated
 * `subhead.*` rows + the deprecated container surface-tint row (both recorded
 * in ./tokens.json `deprecated`). The two deprecated `with-divider` rows ARE
 * defined (the redirect is applied) — so 37 leaves + the 2-leaf androidx scrim
 * extension. */
const BASIC_ROWS = [
  "comp.dialog.container.color",
  "comp.dialog.container.elevation",
  "comp.dialog.container.shape",
  "comp.dialog.withIcon.icon.size",
  "comp.dialog.withIcon.icon.color",
  "comp.dialog.headline.color",
  "comp.dialog.headline.font",
  "comp.dialog.headline.lineHeight",
  "comp.dialog.headline.size",
  "comp.dialog.headline.tracking",
  "comp.dialog.headline.weight",
  "comp.dialog.headline.type",
  "comp.dialog.supportingText.color",
  "comp.dialog.supportingText.font",
  "comp.dialog.supportingText.lineHeight",
  "comp.dialog.supportingText.size",
  "comp.dialog.supportingText.tracking",
  "comp.dialog.supportingText.weight",
  "comp.dialog.supportingText.type",
  "comp.dialog.action.labelText.color",
  "comp.dialog.action.labelText.font",
  "comp.dialog.action.labelText.lineHeight",
  "comp.dialog.action.labelText.size",
  "comp.dialog.action.labelText.tracking",
  "comp.dialog.action.labelText.weight",
  "comp.dialog.action.labelText.type",
  "comp.dialog.action.hover.labelText.color",
  "comp.dialog.action.hover.stateLayer.color",
  "comp.dialog.action.hover.stateLayer.opacity",
  "comp.dialog.action.focus.labelText.color",
  "comp.dialog.action.focus.stateLayer.color",
  "comp.dialog.action.focus.stateLayer.opacity",
  "comp.dialog.action.pressed.labelText.color",
  "comp.dialog.action.pressed.stateLayer.color",
  "comp.dialog.action.pressed.stateLayer.opacity",
  "comp.dialog.withDivider.divider.color",
  "comp.dialog.withDivider.divider.height",
  // androidx extension: neither hub set publishes a scrim row.
  "comp.dialog.scrim.color",
  "comp.dialog.scrim.opacity",
];

/** The hub's full-screen set: 56 table rows = 35 defined here + the 20
 * `action-bar.*` rows the hub itself annotates as a bug (recorded) + the
 * deprecated header container surface-tint row (recorded). The two deprecated
 * `with-divider` rows are defined through the redirect, like the basic set. */
const FULL_SCREEN_ROWS = [
  "comp.fullScreenDialog.container.color",
  "comp.fullScreenDialog.container.elevation",
  "comp.fullScreenDialog.container.shape",
  "comp.fullScreenDialog.header.container.height",
  "comp.fullScreenDialog.header.container.color",
  "comp.fullScreenDialog.header.container.elevation",
  "comp.fullScreenDialog.header.onScroll.container.color",
  "comp.fullScreenDialog.header.onScroll.container.elevation",
  "comp.fullScreenDialog.header.icon.color",
  "comp.fullScreenDialog.header.icon.size",
  "comp.fullScreenDialog.header.headline.color",
  "comp.fullScreenDialog.header.headline.font",
  "comp.fullScreenDialog.header.headline.lineHeight",
  "comp.fullScreenDialog.header.headline.size",
  "comp.fullScreenDialog.header.headline.tracking",
  "comp.fullScreenDialog.header.headline.weight",
  "comp.fullScreenDialog.header.headline.type",
  "comp.fullScreenDialog.header.action.labelText.color",
  "comp.fullScreenDialog.header.action.labelText.font",
  "comp.fullScreenDialog.header.action.labelText.lineHeight",
  "comp.fullScreenDialog.header.action.labelText.size",
  "comp.fullScreenDialog.header.action.labelText.tracking",
  "comp.fullScreenDialog.header.action.labelText.weight",
  "comp.fullScreenDialog.header.action.labelText.type",
  "comp.fullScreenDialog.header.action.hover.labelText.color",
  "comp.fullScreenDialog.header.action.hover.stateLayer.color",
  "comp.fullScreenDialog.header.action.hover.stateLayer.opacity",
  "comp.fullScreenDialog.header.action.focus.labelText.color",
  "comp.fullScreenDialog.header.action.focus.stateLayer.color",
  "comp.fullScreenDialog.header.action.focus.stateLayer.opacity",
  "comp.fullScreenDialog.header.action.pressed.labelText.color",
  "comp.fullScreenDialog.header.action.pressed.stateLayer.color",
  "comp.fullScreenDialog.header.action.pressed.stateLayer.opacity",
  "comp.fullScreenDialog.withDivider.divider.color",
  "comp.fullScreenDialog.withDivider.divider.height",
];

test("token definitions: the basic set is the hub's md.comp.dialog rows + the scrim extension", () => {
  // The namespaces are TWO registration names (the hub ships two sets — the
  // Tabs precedent), and the legacy nested comp.dialog.fullScreen.* block is
  // gone.
  expect(DIALOG_TOKEN_NAME).toBe("dialog");
  expect(FULL_SCREEN_DIALOG_TOKEN_NAME).toBe("fullScreenDialog");
  const paths = leafPaths(DIALOG_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    "dialog",
  ]);
  expect(paths.sort()).toEqual([...BASIC_ROWS].sort());
  // The legacy flat rows are GONE (not merged into the new tree): no bare
  // container/headline/icon/divider/action rows and no nested fullScreen group.
  for (const legacy of [
    "comp.dialog.container",
    "comp.dialog.headline",
    "comp.dialog.icon",
    "comp.dialog.divider",
    "comp.dialog.scrim",
    "comp.dialog.action.label",
    "comp.dialog.action.stateLayer.hover",
  ]) {
    expect(paths).not.toContain(legacy);
  }
  expect(paths.some((path) => path.startsWith("comp.dialog.fullScreen."))).toBe(false);
  // The hub's multi-word segments are camelCased — no hyphenated or kebab
  // segments survive in an override key.
  for (const path of paths) expect(path).not.toContain("-");
});

test("token definitions: the full-screen set is exactly the hub's md.comp.full-screen-dialog rows", () => {
  const paths = leafPaths(FULL_SCREEN_DIALOG_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    "fullScreenDialog",
  ]);
  expect(paths.sort()).toEqual([...FULL_SCREEN_ROWS].sort());
  for (const path of paths) expect(path).not.toContain("-");
  // The legacy nested dialog block never receives the full-screen rows.
  expect(paths.every((path) => path.startsWith("comp.fullScreenDialog."))).toBe(true);
  // The hub's own bug rows are never tokenized, and the deprecated rows are
  // recorded, not defined.
  for (const path of FULL_SCREEN_ROWS) {
    expect(path).not.toContain("actionBar");
    expect(path).not.toContain("surfaceTint");
  }
});

test("token definitions: leaf kinds and the hub values (no invented numbers)", () => {
  const kinds = leafKinds(DIALOG_TOKENS as unknown as Record<string, unknown>, ["comp", "dialog"]);
  // Colors are system-role references; the typography aggregates are
  // derivations over their columns; lengths/opacities are literals.
  expect(kinds["comp.dialog.container.color"]).toBe("reference");
  expect(kinds["comp.dialog.container.elevation"]).toBe("reference");
  expect(kinds["comp.dialog.container.shape"]).toBe("literal");
  expect(kinds["comp.dialog.headline.color"]).toBe("reference");
  expect(kinds["comp.dialog.headline.size"]).toBe("reference");
  expect(kinds["comp.dialog.headline.type"]).toBe("derive");
  expect(kinds["comp.dialog.supportingText.type"]).toBe("derive");
  expect(kinds["comp.dialog.action.labelText.type"]).toBe("derive");
  expect(kinds["comp.dialog.action.pressed.stateLayer.opacity"]).toBe("reference");
  expect(kinds["comp.dialog.withIcon.icon.size"]).toBe("literal");
  expect(kinds["comp.dialog.withDivider.divider.color"]).toBe("reference");
  expect(kinds["comp.dialog.withDivider.divider.height"]).toBe("literal");
  expect(kinds["comp.dialog.scrim.color"]).toBe("reference");
  expect(kinds["comp.dialog.scrim.opacity"]).toBe("literal");

  const fullKinds = leafKinds(FULL_SCREEN_DIALOG_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    "fullScreenDialog",
  ]);
  expect(fullKinds["comp.fullScreenDialog.container.color"]).toBe("reference");
  expect(fullKinds["comp.fullScreenDialog.container.elevation"]).toBe("reference");
  expect(fullKinds["comp.fullScreenDialog.container.shape"]).toBe("literal");
  expect(fullKinds["comp.fullScreenDialog.header.container.height"]).toBe("literal");
  expect(fullKinds["comp.fullScreenDialog.header.onScroll.container.elevation"]).toBe("reference");
  expect(fullKinds["comp.fullScreenDialog.header.headline.type"]).toBe("derive");
  expect(fullKinds["comp.fullScreenDialog.header.action.focus.stateLayer.opacity"]).toBe(
    "reference",
  );

  // Values: the hub's rows, field-wise, read over a theme-less tree (the
  // baseline data is the root scope).
  const basic: ComponentTokenTree<DialogTokenContract> = componentTokenTree(
    DIALOG_TOKENS,
    null,
    DIALOG_TOKEN_NAME,
  );
  expect(basic.container.shape()).toBe("extraLarge");
  // The elevation ROW is md.sys.elevation.level3 (6dp).
  expect(basic.container.elevation().dp).toBe(6);
  expect(basic.withIcon.icon.size()).toBe(24);
  expect(basic.withDivider.divider.height()).toBe(1);
  expect(basic.headline.size()).toBe(24);
  expect(basic.supportingText.size()).toBe(14);
  expect(basic.action.labelText.size()).toBe(14);
  // The state-layer OPACITIES are the sys rows (0.08 / 0.1 / 0.1).
  expect(basic.action.hover.stateLayer.opacity()).toBe(0.08);
  expect(basic.action.focus.stateLayer.opacity()).toBe(0.1);
  expect(basic.action.pressed.stateLayer.opacity()).toBe(0.1);
  // The scrim extension (androidx ScrimTokens.ContainerOpacity = 0.32).
  expect(basic.scrim.opacity()).toBe(0.32);

  const full: ComponentTokenTree<FullScreenDialogTokenContract> = componentTokenTree(
    FULL_SCREEN_DIALOG_TOKENS,
    null,
    FULL_SCREEN_DIALOG_TOKEN_NAME,
  );
  expect(full.container.shape()).toBe("none");
  expect(full.container.elevation().dp).toBe(0);
  expect(full.header.container.height()).toBe(56);
  expect(full.header.container.elevation().dp).toBe(0);
  // md.sys.elevation.level2 (3dp) is the on-scroll row.
  expect(full.header.onScroll.container.elevation().dp).toBe(3);
  expect(full.header.icon.size()).toBe(24);
  expect(full.header.headline.size()).toBe(22);
  expect(full.header.action.labelText.size()).toBe(14);
  expect(full.withDivider.divider.height()).toBe(1);
});

test("typography: each type aggregate is composed of exactly its five columns", () => {
  const basic: ComponentTokenTree<DialogTokenContract> = componentTokenTree(
    DIALOG_TOKENS,
    null,
    DIALOG_TOKEN_NAME,
  );
  for (const [row, role] of [
    [basic.headline, "headlineSmall"],
    [basic.supportingText, "bodyMedium"],
    [basic.action.labelText, "labelLarge"],
  ] as const) {
    const style = row.type();
    // The aggregate reads the COLUMN leaves (not an independent sys read), so a
    // column override reaches it.
    expect(style.fontSize).toBe(row.size());
    expect(style.lineHeight).toBe(row.lineHeight());
    expect(style.fontWeight).toBe(row.weight());
    expect(style.letterSpacing).toBe(row.tracking());
    // …and the columns are the hub's typescale row.
    expect(style).toEqual(typeStyle(role));
  }
  const full: ComponentTokenTree<FullScreenDialogTokenContract> = componentTokenTree(
    FULL_SCREEN_DIALOG_TOKENS,
    null,
    FULL_SCREEN_DIALOG_TOKEN_NAME,
  );
  expect(full.header.headline.type()).toEqual(typeStyle("titleLarge"));
  expect(full.header.action.labelText.type()).toEqual(typeStyle("labelLarge"));
});

test("real spans: headline-small, body-medium, the full-screen title-large", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  const headline = app.spanStyle("id:mx-headline >> text:Reset settings?");
  expect(headline.fontSize).toBe(24);
  expect(headline.fontWeight).toBe(400);
  const supporting = app.spanStyle(`id:mx >> text:${BODY}`);
  expect(supporting.fontSize).toBe(14);
  expect(supporting.fontWeight).toBe(400);
  // The action labels ride the text button's label-large (Button sm) — the
  // dialog's action.labelText rows are transcribed, the Button paints them.
  const confirm = app.spanStyle("id:mx-confirm >> text:Reset");
  expect(confirm.fontSize).toBe(14);
  expect(confirm.fontWeight).toBe(500);
  await app.press("id:mx-scrim");
  await app.waitFor("id:mx", { state: "gone" });
  // The full-screen header headline is the set's title-large row.
  await app.press("id:dx-full-open");
  await app.waitFor("id:fx");
  const fullHeadline = app.spanStyle("id:fx-headline >> text:Edit profile");
  expect(fullHeadline.fontSize).toBe(22);
  expect(fullHeadline.fontWeight).toBe(400);
});

test("colors: resolver probes (evidence boundary) and the real spans agree", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  // The basic card's rows via the bound token nodes — the card and scrim draw
  // on Views, unreadable by spanStyle.
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(LIGHT.container);
  expect(app.spanStyle("id:p-scrim >> text:p-scrim").color).toBe(LIGHT.scrim);
  expect(app.spanStyle("id:p-icon >> text:p-icon").color).toBe(LIGHT.icon);
  expect(app.spanStyle("id:p-headline >> text:p-headline").color).toBe(LIGHT.headline);
  expect(app.spanStyle("id:p-supporting >> text:p-supporting").color).toBe(LIGHT.supporting);
  expect(app.spanStyle("id:p-action >> text:p-action").color).toBe(LIGHT.action);
  expect(app.spanStyle("id:p-divider >> text:p-divider").color).toBe(LIGHT.divider);
  // The full-screen set's rows.
  expect(app.spanStyle("id:p-fs-container >> text:p-fs-container").color).toBe(LIGHT.surface);
  expect(app.spanStyle("id:p-fs-header >> text:p-fs-header").color).toBe(LIGHT.surface);
  expect(app.spanStyle("id:p-fs-icon >> text:p-fs-icon").color).toBe(LIGHT.headline);
  expect(app.spanStyle("id:p-fs-headline >> text:p-fs-headline").color).toBe(LIGHT.headline);
  expect(app.spanStyle("id:p-fs-action >> text:p-fs-action").color).toBe(LIGHT.action);
  expect(app.spanStyle("id:p-fs-divider >> text:p-fs-divider").color).toBe(LIGHT.divider);
  // The transcribed-not-applied on-scroll header row still resolves.
  expect(app.spanStyle("id:p-fs-on-scroll >> text:p-fs-on-scroll").color).toBe(
    LIGHT.surfaceContainer,
  );
  // Real spans agree with the resolver (headline + supporting + actions).
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  expect(app.spanStyle("id:mx-headline >> text:Reset settings?").color).toBe(LIGHT.headline);
  expect(app.spanStyle(`id:mx >> text:${BODY}`).color).toBe(LIGHT.supporting);
  expect(app.spanStyle("id:mx-confirm >> text:Reset").color).toBe(LIGHT.action);
  await app.press("id:mx-scrim");
  await app.waitFor("id:mx", { state: "gone" });
  await app.press("id:dx-full-open");
  await app.waitFor("id:fx");
  expect(app.spanStyle("id:fx-headline >> text:Edit profile").color).toBe(LIGHT.headline);
});

test("appearance: the dark scheme re-resolves both sets", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(DARK.container);
  expect(app.spanStyle("id:p-scrim >> text:p-scrim").color).toBe(DARK.scrim);
  expect(app.spanStyle("id:p-icon >> text:p-icon").color).toBe(DARK.icon);
  expect(app.spanStyle("id:p-headline >> text:p-headline").color).toBe(DARK.headline);
  expect(app.spanStyle("id:p-supporting >> text:p-supporting").color).toBe(DARK.supporting);
  expect(app.spanStyle("id:p-action >> text:p-action").color).toBe(DARK.action);
  expect(app.spanStyle("id:p-divider >> text:p-divider").color).toBe(DARK.divider);
  expect(app.spanStyle("id:p-fs-container >> text:p-fs-container").color).toBe(DARK.surface);
  expect(app.spanStyle("id:p-fs-header >> text:p-fs-header").color).toBe(DARK.surface);
  expect(app.spanStyle("id:p-fs-icon >> text:p-fs-icon").color).toBe(DARK.headline);
  expect(app.spanStyle("id:p-fs-headline >> text:p-fs-headline").color).toBe(DARK.headline);
  expect(app.spanStyle("id:p-fs-action >> text:p-fs-action").color).toBe(DARK.action);
  expect(app.spanStyle("id:p-fs-divider >> text:p-fs-divider").color).toBe(DARK.divider);
  expect(app.spanStyle("id:p-fs-on-scroll >> text:p-fs-on-scroll").color).toBe(
    DARK.surfaceContainer,
  );
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  expect(app.spanStyle("id:mx-headline >> text:Reset settings?").color).toBe(DARK.headline);
  expect(app.spanStyle(`id:mx >> text:${BODY}`).color).toBe(DARK.supporting);
  expect(app.spanStyle("id:mx-confirm >> text:Reset").color).toBe(DARK.action);
});

test("geometry/data pins: the JSON keeps only the Measurements rows + the records", () => {
  const m = dialogData.measurement;
  expect(m.container.minWidth).toBe(280);
  expect(m.container.maxWidth).toBe(560);
  expect(m.container.padding).toBe(24);
  expect(m.container.sideInset).toBe(24);
  expect(m.container.rowGap).toBe(16);
  expect(m.headline.alignWithIcon).toBe("center");
  expect(m.headline.alignWithoutIcon).toBe("start");
  expect(m.action.spaceBetween).toBe(8);
  expect(m.action.bodyToActions).toBe(24);
  // Derived: body→actions (24) = the card's row gap (16) + this extra (8).
  expect(m.action.extraSpaceAbove).toBe(m.action.bodyToActions - m.container.rowGap);
  expect(m.fullScreen.headerInset).toBe(16);
  expect(m.fullScreen.contentPadding).toBe(24);
  // The corner row is the token (extra-large → 28), not JSON geometry.
  const basic: ComponentTokenTree<DialogTokenContract> = componentTokenTree(
    DIALOG_TOKENS,
    null,
    DIALOG_TOKEN_NAME,
  );
  expect(cornerRadius(basic.container.shape(), m.container.minWidth)).toBe(28);

  // The COLOR / TYPE / GEOMETRY token rows are NOT duplicated in the JSON.
  for (const key of ["container", "headline", "icon", "supportingText", "action", "divider", "scrim"]) {
    expect(key in dialogData).toBe(false);
  }
  const fs = dialogData.fullScreen as unknown as Record<string, unknown>;
  for (const key of ["container", "header"]) expect(key in fs).toBe(false);
  expect(fs.applied).toBe(true);
  expect(String(fs.actionBarBugRows)).toContain("Bug: should not have been created");

  const dep = dialogData.deprecated as unknown as Record<string, string>;
  expect(dep.surfaceTint).toContain("Deprecated as part of the update");
  expect(dep.fullScreenSurfaceTint).toContain("Deprecated as part of the update");
  expect(dep.subhead).toContain("Please use md.comp.dialog.headline");
  expect(dep.divider).toContain("Deprecating all divider tokens");
  // The redirect's raw (deprecated) values are transcribed, not applied.
  expect(dep.divider).toContain("md.sys.color.outline");
  expect(dep.divider).toContain("surface-variant");
  // The focus-indicator gap is recorded, not invented: neither set publishes a
  // focus.indicator row.
  const notExposed = dialogData.notExposed as unknown as Record<string, { source: string }>;
  expect(notExposed.focusIndicator.source).toContain("NEITHER dialog set publishes");
  expect(dialogData.source.hub).toContain("dialogs/specs.md");
});

test("full-screen behavior: close icon, divider, save action and Escape", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.press("id:dx-full-open");
  await app.waitFor("id:fx");
  // The header chrome exists (the close icon, the divider rule).
  expect(app.shows("id:fx-header")).toBe(true);
  expect(app.shows("label:Close")).toBe(true);
  expect(app.shows("id:fx-divider")).toBe(true);
  // The header action commits and closes.
  await app.press("id:fx-confirm");
  await app.waitFor("id:fx", { state: "gone" });
  expect(app.texts()).toContain("full-open|full-save");
  // The close icon dismisses.
  await app.press("id:dx-full-open");
  await app.waitFor("id:fx");
  await app.press("id:fx-close");
  await app.waitFor("id:fx", { state: "gone" });
  // Escape dismisses too (when:"always").
  await app.press("id:dx-full-open");
  await app.waitFor("id:fx");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx", { state: "gone" });
  expect(app.texts()).toContain("full-open|full-save|full-open|full-dismiss|full-open|full-dismiss");
});

/* ─── the host action rows are CONSUMED (not just transcribed) ─── */

/* The actions are the library's text Button — one renderer, no new prop — but
 * the dialog's own `action.*` set now feeds it: the action row wraps the hosted
 * Buttons in ONE nested theme scope whose `comp.button.*` rows ARE the dialog's
 * resolved rows (src/components/button/action-theme.ts). The fixture
 * (`playground/fixtures/action-theme.tsx`) overrides those host rows with
 * unmistakable values, so a missing projection shows the Button's own primary
 * instead. */
test("the dialog's action rows repaint the REAL text Button (rest + typography + hover/focus)", async () => {
  const app = await open("../../../playground/fixtures/action-theme.tsx", { platform: "macos", clock: {} });
  await app.press("id:at-open");
  await app.waitFor("id:at");
  const label = () => app.spanStyle("id:at-confirm >> text:Save");
  // REST label color + the TYPOGRAPHY aggregate: the dialog publishes both, and
  // the hosted Button paints its label from its own size row, so the projection
  // has to carry the dialog's `action.labelText.*` there (21/700 in the
  // fixture, against the button's label-large 14/500).
  expect(label().color).toBe("#102030ff");
  expect(label().fontSize).toBe(21);
  expect(label().fontWeight).toBe(700);
  // HOVER takes `action.hover.labelText.color` through the Button's own hover
  // machinery (the row moved, the state machine did not).
  await app.hover("id:at-confirm");
  await app.wait(100);
  expect(label().color).toBe("#ff0000ff");
  // FOCUS takes `action.focus.labelText.color`. Tab order: the three page
  // buttons, then the dialog's dismiss, then the confirm.
  await app.hover("id:at-open");
  let focused = false;
  for (let i = 0; i < 8 && !focused; i++) {
    await app.keyboard.press("tab");
    await app.wait(80);
    focused = label().color === "#00ff00ff";
  }
  expect(focused).toBe(true);
  // PRESSED has no stable headless span moment (down+up is atomic): the
  // projection OBJECT it would paint is pinned field-wise in the Button
  // suite's helper test (the button-state suite's precedent).
  await app.press("id:at-dismiss");
});

test("the host action override is LIVE: a host-token flip reaches the mounted Button", async () => {
  const app = await open("../../../playground/fixtures/action-theme.tsx", { platform: "macos", clock: {} });
  await app.press("id:at-open");
  await app.waitFor("id:at");
  const label = () => app.spanStyle("id:at-confirm >> text:Save");
  expect(label().color).toBe("#102030ff");
  // Flip the app's override while the dialog is mounted: the host row is read
  // in a JSX expression and mirrored into the nested scope, so the SAME Button
  // re-resolves (a body-level capture would keep the first set).
  await app.press("id:at-flip");
  await app.wait(100);
  expect(label().color).toBe("#304050ff");
  await app.hover("id:at-confirm");
  await app.wait(100);
  expect(label().color).toBe("#ff00ffff");
});

test("the full-screen header action projects its own header.action rows", async () => {
  const app = await open("../../../playground/fixtures/action-theme.tsx", { platform: "macos", clock: {} });
  await app.press("id:at-full-open");
  await app.waitFor("id:at-full");
  const label = () => app.spanStyle("id:at-full-confirm >> text:Done");
  // md.comp.full-screen-dialog.header.action.* (its OWN set — the basic card's
  // override is a different address and must not leak here).
  expect(label().color).toBe("#556677ff");
  await app.hover("id:at-full-confirm");
  await app.wait(100);
  expect(label().color).toBe("#ff8800ff");
});
