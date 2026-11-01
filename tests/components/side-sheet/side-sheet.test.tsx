/**
 * Targeted validation for the token-stack side-sheet rebuild:
 * - the standard dock is open-gated and close-dismissible;
 * - the modal overlay opens above a 32% scrim and dismisses through the
 *   scrim, Escape and the always-present close affordance;
 * - the header anatomy (headline, leading icon, close) and bottom actions
 *   render, with disabled actions inert and enabled actions echoing state;
 * - the token pins (container colors/elevation/shape/width cap/paddings)
 *   and the standard vs modal variant differences.
 * Theme values asserted here come from src/foundation/tokens/color.json through the component
 * token tree (src/side-sheet/tokens.ts) — the test fails if either the data
 * pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { sideSheetWidth } from "../../../src/components/side-sheet/index";
import { SIDE_SHEET_TOKENS } from "../../../src/components/side-sheet/tokens";
import sheetData from "../../../src/components/side-sheet/tokens.json";
import { cornerRadius } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  surface: "#fef7ffff",
  surfaceContainerLow: "#f7f2faff",
  onSurfaceVariant: "#49454fff",
  primary: "#6750a4ff",
  scrim32: "#00000052",
};

test("standard: the inline dock is gated by open and the close affordance dismisses it", async () => {
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  // Positive control FIRST: a real press on the enabled Apply action updates
  // the content echo, proving the dock is mounted and interactive.
  expect(app.shows("id:ss-std-body")).toBe(true);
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

test("tokens: both variant probes, the 400dp cap and the 16dp leading shape", async () => {
  // The resolver draws the actual docks/scrim (Views, span-unreadable), so
  // the fixture binds probe Texts to the same resolver. Standard container
  // = surface, modal = surface-container-low, shared headline/icon/action
  // roles, and only the modal carries the 32% scrim.
  const app = await open("../../../playground/fixtures/side-sheet.tsx", { width: 900, height: 1400 });
  expect(app.spanStyle("id:p-std-container >> text:p-std-container").color).toBe(LIGHT.surface);
  expect(app.spanStyle("id:p-modal-container >> text:p-modal-container").color).toBe(
    LIGHT.surfaceContainerLow,
  );
  expect(app.spanStyle("id:p-std-headline >> text:p-std-headline").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-std-icon >> text:p-std-icon").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-std-action >> text:p-std-action").color).toBe(LIGHT.primary);
  expect(app.spanStyle("id:p-std-scrim >> text:p-std-scrim").color).toBe("#00000000");
  expect(app.spanStyle("id:p-modal-scrim >> text:p-modal-scrim").color).toBe(LIGHT.scrim32);

  // Width: 256 default, caller override, capped at 400.
  expect(sideSheetWidth()).toBe(256);
  expect(sideSheetWidth(320)).toBe(320);
  expect(sideSheetWidth(1000)).toBe(400);

  // Data pins: the standard vs modal rows differ exactly as the hub says.
  // The container colors/scrim are component tokens now (md.comp.side-sheet.*).
  const data = sheetData as unknown as {
    container: {
      standardElevation: string;
      modalElevation: string;
      standardShape: string;
      modalShape: string;
      width: number;
      maxWidth: number;
    };
    headline: { typeRole: string };
    padding: {
      horizontal: number;
      horizontalWithIconStart: number;
      actionsTop: number;
      actionsBottom: number;
    };
  };
  expect(data.container.standardElevation).toBe("level0");
  expect(data.container.modalElevation).toBe("level1");
  expect(data.container.standardShape).toBe("none");
  expect(data.container.modalShape).toBe("large");
  expect(data.container.width).toBe(256);
  expect(data.container.maxWidth).toBe(400);
  expect(data.headline.typeRole).toBe("titleLarge");
  expect(data.padding.horizontal).toBe(24);
  expect(data.padding.horizontalWithIconStart).toBe(16);
  expect(data.padding.actionsTop).toBe(16);
  expect(data.padding.actionsBottom).toBe(24);
  expect(cornerRadius("large", data.container.width)).toBe(16);
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
  // Pure definition data — walkable without a mounted app. Role references
  // only resolve inside a mounted scope, so their VALUES are probed through
  // the fixture; here the tree and default kinds are pinned.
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
  walk(SIDE_SHEET_TOKENS as Record<string, unknown>, ["comp", "side-sheet"]);
  expect(paths).toContain("comp.side-sheet.container.standard");
  expect(paths).toContain("comp.side-sheet.container.modal");
  expect(paths).toContain("comp.side-sheet.container.scrim");
  expect(paths).toContain("comp.side-sheet.headline");
  expect(paths).toContain("comp.side-sheet.icon");
  expect(paths).toContain("comp.side-sheet.action");
  expect(paths).toContain("comp.side-sheet.divider");
  expect(paths.length).toBe(7);
  // The scrim is the only derivation (scrim @0.32); the rest are role
  // references, and the JSON keeps no color literals.
  expect(leafKinds["comp.side-sheet.container.scrim"]).toBe("derive");
  expect(leafKinds["comp.side-sheet.container.standard"]).toBe("reference");
  expect(leafKinds["comp.side-sheet.headline"]).toBe("reference");
  expect(Object.values(leafKinds).filter((value) => value === "literal")).toEqual([]);
});
