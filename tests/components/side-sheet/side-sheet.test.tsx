/**
 * Targeted validation for the token-stack side-sheet rebuild:
 * - the standard dock is open-gated and close-dismissible;
 * - the modal overlay opens above a 32% scrim and dismisses through the
 *   scrim, Escape and the always-present close affordance;
 * - the header anatomy (headline, leading icon, close) and bottom actions
 *   render, with disabled actions inert and enabled actions echoing state;
 * - the REAL headline spans carry the derived `docked.headline.type`
 *   aggregate (title-large over md.sys.typescale.titleLarge) and the
 *   `docked.headline.color` row;
 * - the md.comp.sheet.side tree (namespace `comp.sheet.side`, registration
 *   name "sheet.side") exposes every hub row — dimensions included — and the
 *   JSON keeps only the non-token measurements.
 *
 * Theme values asserted here come from src/foundation/tokens/color.json through
 * the component token tree (src/components/side-sheet/tokens.ts) — the test
 * fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import {
  SIDE_SHEET_DEFAULT_WIDTH,
  SIDE_SHEET_TOKENS,
  SIDE_SHEET_TOKEN_NAME,
} from "../../../src/components/side-sheet/tokens";
import { sideSheetWidth } from "../../../src/components/side-sheet/index";
import sheetData from "../../../src/components/side-sheet/tokens.json";
import { cornerRadius, typeStyle } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) values the assertions below
 * pin to (spanStyle reports `#rrggbbaa`; the baseline data stores 6-digit hex
 * the engine normalizes). */
const LIGHT = {
  surface: "#fef7ffff",
  surfaceContainerLow: "#f7f2faff",
  onSurfaceVariant: "#49454fff",
  primary: "#6750a4ff",
  secondary: "#625b71ff",
  outline: "#79747eff",
  scrim32: "#00000052",
};

test("standard: the inline dock is gated by open and the close affordance dismisses it", async () => {
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  // Positive control FIRST: a real press on the enabled Apply action updates
  // the content echo, proving the dock is mounted and interactive.
  expect(app.shows("id:ss-std-body")).toBe(true);
  // The opt-in divider slot above the actions consumes docked.divider.color.
  expect(app.shows("id:ss-std-divider")).toBe(true);
  expect(app.texts()).toContain("standard-open");
  await app.press("id:ss-std-action-0");
  await app.waitFor("text:Apply pressed 1");
  expect(app.shows("id:ss-std-body")).toBe(true);

  // The always-present close affordance walks onDismiss, which the caller
  // uses to gate the standard dock.
  await app.press("id:ss-std-close");
  await app.waitFor("text:standard-closed");
  expect(app.shows("id:ss-std-body")).toBe(false);

  // Re-open through the caller's toggle.
  await app.press("id:ss-std-toggle");
  await app.waitFor("text:standard-open");
  expect(app.shows("id:ss-std-body")).toBe(true);
});

test("modal: opens above the scrim and dismisses via scrim, Escape and close", async () => {
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  await app.press("id:ss-modal-open");
  await app.waitFor("id:ss-modal-scrim");
  expect(app.shows("id:ss-modal-body")).toBe(true);
  expect(app.texts()).toContain("open");

  // Scrim tap.
  await app.press("id:ss-modal-scrim");
  await app.waitFor("id:ss-modal-scrim", { state: "gone" });
  expect(app.texts()).toContain("open|dismiss");

  // Escape.
  await app.press("id:ss-modal-open");
  await app.waitFor("id:ss-modal-scrim");
  await app.keyboard.press("escape");
  await app.waitFor("id:ss-modal-scrim", { state: "gone" });
  expect(app.texts()).toContain("open|dismiss|open|dismiss");

  // Close icon button.
  await app.press("id:ss-modal-open");
  await app.waitFor("id:ss-modal-scrim");
  await app.press("id:ss-modal-close");
  await app.waitFor("id:ss-modal-scrim", { state: "gone" });
  expect(app.texts()).toContain("open|dismiss|open|dismiss|open|dismiss");
});

test("anatomy: headline, leading icon, close and bottom actions render; disabled actions are inert", async () => {
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  expect(app.shows("id:ss-std-headline")).toBe(true);
  expect(app.shows("id:ss-std-icon")).toBe(true);
  expect(app.shows("id:ss-std-close")).toBe(true);
  expect(app.shows("id:ss-std-action-0")).toBe(true);
  expect(app.shows("id:ss-std-action-1")).toBe(true);
  expect(app.shows("id:ss-std-action-2")).toBe(true);
  expect(app.texts()).toContain("Filters");
  expect(app.texts()).toContain("Apply");
  expect(app.texts()).toContain("Reset");
  expect(app.texts()).toContain("Unavailable");

  // Enabled press counts; the disabled action changes nothing (the echo
  // only counts std-apply).
  await app.press("id:ss-std-action-0");
  await app.waitFor("text:Apply pressed 1");
  await expect(() => app.press("id:ss-std-action-2")).rejects.toThrow("is disabled");
  expect(app.texts()).toContain("Apply pressed 1");
  expect(app.texts()).not.toContain("Apply pressed 2");

  // Modal anatomy: leading icon + actions + close are present too.
  await app.press("id:ss-modal-open");
  await app.waitFor("id:ss-modal-scrim");
  expect(app.shows("id:ss-modal-headline")).toBe(true);
  expect(app.shows("id:ss-modal-icon")).toBe(true);
  expect(app.shows("id:ss-modal-close")).toBe(true);
  await app.press("id:ss-modal-action-0");
  await app.waitFor("text:Save pressed 1");
  expect(app.shows("id:ss-modal-body")).toBe(true);
});

test("headline typography: the REAL spans carry docked.headline.type (title-large) and its color", async () => {
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  const title = typeStyle("titleLarge");
  // The standard dock reads the token tree (docked.headline.color and the
  // derived docked.headline.type aggregate) on its real Text span.
  const std = app.spanStyle("id:ss-std-headline >> text:Filters");
  expect(std.color).toBe(LIGHT.onSurfaceVariant);
  expect(std.fontSize).toBe(title.fontSize);
  expect(std.fontSize).toBe(22);
  expect(std.fontWeight).toBe(title.fontWeight);
  expect(std.fontWeight).toBe(400);

  // Same rows on the modal dock's headline.
  await app.press("id:ss-modal-open");
  await app.waitFor("id:ss-modal-headline");
  const modal = app.spanStyle("id:ss-modal-headline >> text:Photo details");
  expect(modal.color).toBe(LIGHT.onSurfaceVariant);
  expect(modal.fontSize).toBe(22);
  expect(modal.fontWeight).toBe(400);

  // The five COLUMN rows behind the aggregate are addressable and resolve to
  // md.sys.typescale.titleLarge (font null = no published family).
  expect(app.texts()).toContain(
    `null/${title.fontSize}/${title.lineHeight}/${title.letterSpacing}/${title.fontWeight}`,
  );
  // The derived aggregate composes exactly those columns.
  expect(app.texts()).toContain(
    `${title.fontSize}/${title.lineHeight}/${title.fontWeight}/${title.letterSpacing}`,
  );
});

test("reactive leadingIcon: one mounted sheet gains/loses the icon and re-resolves the 16/24 header start", async () => {
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  // Same mounted instance throughout: the runtime sheet is always open and
  // never remounted; only its leadingIcon prop signal changes.
  expect(app.shows("id:ss-rt-body")).toBe(true);
  expect(app.shows("id:ss-rt-icon")).toBe(false);
  await app.waitUntil(() =>
    app.texts().some((text) => text.startsWith("header:24x")),
  );

  // Insert an icon at runtime: the slot appears and the header content row
  // starts at the 16dp with-icon padding.
  await app.press("id:ss-rt-add");
  await app.waitUntil(() => app.shows("id:ss-rt-icon"));
  await app.waitUntil(() =>
    app.texts().some((text) => text.startsWith("header:16x")),
  );
  expect(app.shows("id:ss-rt-body")).toBe(true);

  // Remove it: the slot disappears and the start padding returns to 24dp.
  await app.press("id:ss-rt-remove");
  await app.waitUntil(() => !app.shows("id:ss-rt-icon"));
  await app.waitUntil(() =>
    app.texts().some((text) => text.startsWith("header:24x")),
  );
  expect(app.shows("id:ss-rt-body")).toBe(true);
});

test("tokens: every md.comp.sheet.side row resolves (consumed and unconsumed), the 400dp cap and the 16dp leading shape", async () => {
  // The resolver draws the actual docks/scrim (Views, span-unreadable), so the
  // fixture binds probe Texts to the SAME resolver tree. The standard container
  // = surface, modal = surface-container-low; the headline (also the header
  // icon color) = on-surface-variant; the action rows and the divider keep
  // their override addresses even without a render channel; the modal scrim is
  // the androidx extension (scrim @ 32%).
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  const at = (id: string) => app.spanStyle(`id:p-${id} >> text:p-${id}`).color;
  expect(at("std-container")).toBe(LIGHT.surface);
  expect(at("modal-container")).toBe(LIGHT.surfaceContainerLow);
  expect(at("headline")).toBe(LIGHT.onSurfaceVariant);
  expect(at("divider")).toBe(LIGHT.outline);
  // docked.action.<state>.{label-text,state-layer}.color = primary
  for (const state of ["hover", "focus", "pressed"]) {
    expect(at(`action-${state}-label`)).toBe(LIGHT.primary);
    expect(at(`action-${state}-layer`)).toBe(LIGHT.primary);
  }
  expect(at("focus-color")).toBe(LIGHT.secondary);
  expect(at("scrim")).toBe(LIGHT.scrim32);

  // Non-color rows through the same tree: docked.container.{width,height},
  // the shared/modal/detached shape rows, both container elevation rows,
  // the action state-layer opacities and the focus indicator's sys nulls.
  const texts = app.texts();
  expect(texts).toContain("256x100%");
  expect(texts).toContain("none/large/large");
  expect(texts).toContain("0/1");
  expect(texts).toContain("0.08/0.1/0.1");
  expect(texts).toContain("0.32");
  expect(texts).toContain("null:null");

  // Width: the docked.container.width token (256) default, caller override,
  // capped at the non-token 400dp max.
  expect(SIDE_SHEET_DEFAULT_WIDTH).toBe(256);
  expect(sideSheetWidth()).toBe(256);
  expect(sideSheetWidth(320)).toBe(320);
  expect(sideSheetWidth(1000)).toBe(400);
  // An overridden token default reaches the helper through the dock's read.
  expect(sideSheetWidth(undefined, 300)).toBe(300);

  // Data pins: only the NON-token measurements stay in the JSON.
  const data = sheetData as unknown as {
    container: { maxWidth: number };
    headline: { spaceBelow: number };
    padding: {
      horizontal: number;
      horizontalWithIconStart: number;
      actionsTop: number;
      actionsBottom: number;
    };
    icon: { size: number };
    divider: { height: number };
  };
  expect(data.container.maxWidth).toBe(400);
  expect(data.headline.spaceBelow).toBe(12);
  expect(data.padding.horizontal).toBe(24);
  expect(data.padding.horizontalWithIconStart).toBe(16);
  expect(data.padding.actionsTop).toBe(16);
  expect(data.padding.actionsBottom).toBe(24);
  expect(data.icon.size).toBe(24);
  expect(data.divider.height).toBe(1);
  // No duplicated token values remain in the JSON.
  for (const key of ["width", "standardElevation", "modalElevation", "standardShape", "modalShape"]) {
    expect(key in data.container).toBe(false);
  }
  expect("typeRole" in data.headline).toBe(false);
  expect(cornerRadius("large", 256)).toBe(16);
});

test("token definitions: the hub namespace comp.sheet.side with every published row", () => {
  // Pure definition data — walkable without a mounted app. Role references
  // only resolve inside a mounted scope, so their VALUES are probed through
  // the fixture; here the tree, the row names and the default kinds are pinned.
  expect(SIDE_SHEET_TOKEN_NAME).toBe("sheet.side");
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
  walk(SIDE_SHEET_TOKENS as Record<string, unknown>, ["comp", ...SIDE_SHEET_TOKEN_NAME.split(".")]);

  // 29 hub rows in the tree (31 published − the 2 deprecated container rows,
  // recorded in tokens.json) + the 2-leaf androidx scrim extension.
  expect(paths.sort()).toEqual(
    [
      "comp.sheet.side.docked.standard.container.color",
      "comp.sheet.side.docked.standard.container.elevation",
      "comp.sheet.side.docked.modal.container.color",
      "comp.sheet.side.docked.modal.container.elevation",
      "comp.sheet.side.docked.modal.container.shape",
      "comp.sheet.side.docked.modal.scrim.color",
      "comp.sheet.side.docked.modal.scrim.opacity",
      "comp.sheet.side.docked.container.shape",
      "comp.sheet.side.docked.container.width",
      "comp.sheet.side.docked.container.height",
      "comp.sheet.side.docked.headline.color",
      "comp.sheet.side.docked.headline.font",
      "comp.sheet.side.docked.headline.size",
      "comp.sheet.side.docked.headline.lineHeight",
      "comp.sheet.side.docked.headline.tracking",
      "comp.sheet.side.docked.headline.weight",
      "comp.sheet.side.docked.headline.type",
      "comp.sheet.side.docked.divider.color",
      "comp.sheet.side.docked.action.hover.labelText.color",
      "comp.sheet.side.docked.action.hover.stateLayer.color",
      "comp.sheet.side.docked.action.hover.stateLayer.opacity",
      "comp.sheet.side.docked.action.focus.labelText.color",
      "comp.sheet.side.docked.action.focus.stateLayer.color",
      "comp.sheet.side.docked.action.focus.stateLayer.opacity",
      "comp.sheet.side.docked.action.pressed.labelText.color",
      "comp.sheet.side.docked.action.pressed.stateLayer.color",
      "comp.sheet.side.docked.action.pressed.stateLayer.opacity",
      "comp.sheet.side.docked.focus.indicator.color",
      "comp.sheet.side.docked.focus.indicator.thickness",
      "comp.sheet.side.docked.focus.indicator.outline.offset",
      "comp.sheet.side.detached.container.shape",
    ].sort(),
  );
  // No legacy flat namespace or row segments survive.
  for (const path of paths) {
    expect(path).not.toContain("comp.side-sheet");
    expect(path).not.toContain(".container.scrim");
  }

  // The scrim is the recorded androidx extension (a literal opacity); the
  // headline aggregate is a derivation over its five columns; everything else
  // is a literal (the LENGTH/SHAPE/OPACITY rows) or a sys reference.
  expect(leafKinds["comp.sheet.side.docked.modal.scrim.opacity"]).toBe("literal");
  expect(leafKinds["comp.sheet.side.docked.headline.type"]).toBe("derive");
  expect(leafKinds["comp.sheet.side.docked.headline.color"]).toBe("reference");
  expect(leafKinds["comp.sheet.side.docked.standard.container.color"]).toBe("reference");
  expect(leafKinds["comp.sheet.side.docked.modal.container.elevation"]).toBe("reference");
  expect(leafKinds["comp.sheet.side.docked.container.width"]).toBe("literal");
  expect(leafKinds["comp.sheet.side.docked.focus.indicator.thickness"]).toBe("reference");
});

/* ─── the docked action rows are CONSUMED (not just transcribed) ─── */

/* The sheet's actions are the library's text Button (one renderer); the docked
 * set's own `action.<state>.*` rows now feed it through ONE nested theme scope
 * around the action row (src/components/button/action-theme.ts). The hub's
 * docked set publishes NO rest label row, so the rest color stays the Button's
 * text-variant primary and only the interaction rows are the sheet's. The
 * fixture overrides those host rows: a missing projection keeps primary on
 * hover. */
test("the docked action rows repaint the REAL text Button per state (rest stays the Button's)", async () => {
  const app = await open("../../../playground/fixtures/action-theme.tsx", { platform: "macos", clock: {} });
  await app.press("id:at-sheet-open");
  await app.waitFor("id:at-sheet");
  const label = () => app.spanStyle("id:at-sheet-action-0 >> text:Reset");
  // No rest row in this set → the Button's own text-variant color (primary).
  expect(label().color).toBe("#6750a4ff");
  // HOVER takes docked.action.hover.labelText.color.
  await app.hover("id:at-sheet-action-0");
  await app.wait(100);
  expect(label().color).toBe("#ff0000ff");
  // The projection is LIVE (the host row is read in a JSX expression).
  await app.hover("id:at-sheet-action-1");
  await app.press("id:at-flip");
  await app.wait(100);
  await app.hover("id:at-sheet-action-0");
  await app.wait(100);
  expect(label().color).toBe("#ff00ffff");
});
