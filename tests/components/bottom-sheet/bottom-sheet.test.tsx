/**
 * Targeted validation for the token-stack bottom-sheet rebuild: the
 * md.comp.sheet.bottom rows (surface-container-low container, 28dp top
 * corners, level1 elevation on BOTH variants, the 32×4 drag handle at
 * FULL alpha — the 0.4 opacity row is deprecated — and the androidx-applied
 * scrim @ 32%), the two variants (modal overlay / standard inline dock),
 * the dismissal paths (scrim, Escape, drag-to-dismiss, default handle
 * press), the drag settle-back, the dragHandle={false} anatomy, the
 * probe Texts bound to the sheet's token nodes and the dark scheme. Theme
 * values asserted here come from src/foundation/tokens/color.json — the test fails if either
 * the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import {
  BOTTOM_SHEET_TOKENS,
  sheetFocusIndicator,
} from "../../../src/components/bottom-sheet/tokens";
import sheetData from "../../../src/components/bottom-sheet/tokens.json";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { cornerRadius, type CornerToken } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes; the
 * scrim @ 0.32 alpha byte = round(0.32 × 255) = 82 = 0x52). */
const LIGHT = {
  surfaceContainerLow: "#f7f2faff",
  onSurfaceVariant: "#49454fff",
  scrim32: "#00000052",
};
const DARK = {
  surfaceContainerLow: "#1d1b20ff",
  onSurfaceVariant: "#cac4d0ff",
  scrim32: "#00000052",
};

test("presses: the enabled modal sheet reports its content actions before anything else is asserted", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  // Positive control first (checkbox false-pass precedent): an enabled
  // content action reports through its own handler (the counter bumps).
  await app.press("id:mx-act-share");
  expect(app.texts()).toContain("1");
  // Content presses never close the sheet (the caller owns open — JSON
  // behavior.dismissal): the scrim is still shown and nothing dismissed.
  expect(app.shows("id:mx-scrim")).toBe(true);
  expect(app.texts()).not.toContain("open|dismiss");
});

test("dismissal: the scrim tap and Escape both take the onDismiss path", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  // Scrim tap:
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  await app.press("id:mx-scrim");
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
  // Escape (modal + open only — the keymap when:"always" binding):
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  await app.keyboard.press("escape");
  expect(app.texts()).toContain("open|dismiss|open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
});

test("handle: the labeled button dismisses the modal (hub: cycle presets or close)", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  // Press via the accessibility LABEL — proves the handle is the labeled
  // button the hub a11y table requires (default label "Drag handle",
  // androidx's contentDescription string).
  await app.press("label:Drag handle");
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
});

test("drag: a downward drag dismisses; an upward drag settles back", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  // Downward drag: the synthetic drag releases at ~10pt/frame (≈600pt/s),
  // which alone passes SWIPE_DISMISS_VELOCITY (500), and 100pt also
  // passes the distance criterion on the demo card's height (both
  // ./motion engineering constants — the spec sets no numbers).
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  await app.drag("id:mx", { y: 100 });
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
  // Upward drag: neither criterion can fire — the panEnd settles the
  // card back on the default spatial spring and nothing dismisses.
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  await app.drag("id:mx", { y: -80 });
  expect(app.shows("id:mx-scrim")).toBe(true);
  expect(app.texts()).toContain("open|dismiss|open");
  expect(app.texts()).not.toContain("open|dismiss|open|dismiss");
});

test("variants: the standard dock ignores open and has no dismissal machinery; dragHandle={false} drops the handle", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  // Standard dock: rendered inline with open={false} (the drawer's
  // standard ruling), no scrim, and its content reports presses.
  expect(app.shows("id:sd")).toBe(true);
  expect(app.shows("id:sd-scrim")).toBe(false);
  await app.press("id:sd-act");
  expect(app.texts()).toContain("1");
  // Its handle has NO default dismissal (an inline dock has nothing to
  // dismiss) — only the onHandlePress override speaks; the dock stays.
  await app.press("id:sd-handle");
  expect(app.texts()).toContain("std-handle");
  expect(app.shows("id:sd")).toBe(true);
  // No-handle modal: the handle row is gone (the hub marks it optional);
  // the scrim/Escape paths still dismiss.
  await app.press("id:dx-open-nohandle");
  await app.waitFor("id:mn-scrim");
  expect(app.shows("id:mn")).toBe(true);
  expect(app.shows("id:mn-handle")).toBe(false);
  await app.press("id:mn-scrim");
  // The demo joins the event log into ONE text row — match the joined row.
  expect(app.texts().join("|")).toContain("open-nohandle|dismiss-nohandle");
  await app.waitFor("id:mn-scrim", { state: "gone" });
});

test("colors: the resolver rows — full-alpha handle (deprecated 0.4 NOT applied), scrim @ 0.32, no standard scrim", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  // Resolver probes (card/handle/scrim are Views — span-unreadable).
  expect(app.spanStyle("id:p-m-container >> text:p-m-container").color).toBe(
    LIGHT.surfaceContainerLow,
  );
  expect(app.spanStyle("id:p-m-handle >> text:p-m-handle").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-m-scrim >> text:p-m-scrim").color).toBe(LIGHT.scrim32);
  // The standard dock: same container + handle rows, no scrim (null slot
  // → the fixture renders a fully transparent probe).
  expect(app.spanStyle("id:p-s-container >> text:p-s-container").color).toBe(
    LIGHT.surfaceContainerLow,
  );
  expect(app.spanStyle("id:p-s-handle >> text:p-s-handle").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-s-scrim >> text:p-s-scrim").color).toBe("#00000000");
});

test("appearance: dark scheme re-resolves the reactive probes (the scrim stays black)", async () => {
  const app = await open("../../../playground/fixtures/bottom-sheet.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:p-m-container >> text:p-m-container").color).toBe(
    DARK.surfaceContainerLow,
  );
  expect(app.spanStyle("id:p-m-handle >> text:p-m-handle").color).toBe(
    DARK.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-m-scrim >> text:p-m-scrim").color).toBe(DARK.scrim32);
  expect(app.spanStyle("id:p-s-container >> text:p-s-container").color).toBe(
    DARK.surfaceContainerLow,
  );
});

test("geometry: the migrated rows live as tokens; the JSON keeps only the rows the hub does not publish", () => {
  const container = sheetData.container as unknown as {
    maxWidth: number;
    maxHeight: string;
    contentPaddingHorizontal: number;
  };
  // The container color/shape and both elevation rows are component TOKENS
  // now (comp.sheet.bottom.docked.*); the JSON keeps only the engineering
  // rows with no hub row.
  const rawContainer = container as unknown as Record<string, unknown>;
  expect(rawContainer.color).toBe(undefined);
  expect(rawContainer.shapeTop).toBe(undefined);
  expect(rawContainer.modalElevation).toBe(undefined);
  expect(rawContainer.standardElevation).toBe(undefined);
  expect(container.maxWidth).toBe(640);
  expect(container.maxHeight).toBe("80%");
  expect(container.contentPaddingHorizontal).toBe(16);
  // The 28dp top corner is the token's corner row (extra-large = 28).
  const def = BOTTOM_SHEET_TOKENS as unknown as {
    docked: {
      container: { shape: string };
      modal: { container: { elevation: (md: never) => unknown } };
      standard: { container: { elevation: (md: never) => unknown } };
      dragHandle: { width: number; height: number; color: unknown };
    };
  };
  expect(def.docked.container.shape).toBe("extraLarge");
  expect(cornerRadius(def.docked.container.shape as CornerToken, container.maxWidth)).toBe(28);
  // BOTH variants rest at level1 (the set's modal AND standard rows).
  expect(typeof def.docked.modal.container.elevation).toBe("function");
  expect(typeof def.docked.standard.container.elevation).toBe("function");
  const handle = sheetData.dragHandle as unknown as {
    verticalPadding: number;
    shapeRadius: number;
  };
  const rawHandle = handle as unknown as Record<string, unknown>;
  // width/height/color are token rows; the JSON keeps the 22dp padding and
  // the androidx-clamped pill radius (no hub row).
  expect(rawHandle.width).toBe(undefined);
  expect(rawHandle.height).toBe(undefined);
  expect(rawHandle.color).toBe(undefined);
  expect(def.docked.dragHandle.width).toBe(32);
  expect(def.docked.dragHandle.height).toBe(4);
  expect(typeof def.docked.dragHandle.color).toBe("function");
  expect(handle.verticalPadding).toBe(22);
  expect(handle.shapeRadius).toBe(2);
  expect(cornerRadius("full", def.docked.dragHandle.height)).toBe(2);
});

test("token definitions: the hub rows are component tokens under the spec namespace and every leaf is consumed", () => {
  // The definition is pure data — walkable without a mounted app. Role leaves
  // are only resolvable inside a mounted app (fixture probes); the scrim
  // opacity is a literal and pinned directly.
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
  walk(BOTTOM_SHEET_TOKENS as Record<string, unknown>, ["comp", "sheet", "bottom"]);
  // The hub's non-deprecated rows (13 minus the 2 deprecated) plus the
  // androidx-only scrim extension.
  expect(paths).toEqual([
    "comp.sheet.bottom.docked.container.color",
    "comp.sheet.bottom.docked.container.shape",
    "comp.sheet.bottom.docked.modal.container.elevation",
    "comp.sheet.bottom.docked.standard.container.elevation",
    "comp.sheet.bottom.docked.dragHandle.color",
    "comp.sheet.bottom.docked.dragHandle.width",
    "comp.sheet.bottom.docked.dragHandle.height",
    "comp.sheet.bottom.focus.indicator.color",
    "comp.sheet.bottom.focus.indicator.thickness",
    "comp.sheet.bottom.focus.indicator.offset",
    "comp.sheet.bottom.scrim.color",
    "comp.sheet.bottom.scrim.opacity",
  ]);
  expect(leafKinds["comp.sheet.bottom.docked.container.color"]).toBe("reference");
  expect(leafKinds["comp.sheet.bottom.docked.modal.container.elevation"]).toBe("reference");
  expect(leafKinds["comp.sheet.bottom.docked.dragHandle.color"]).toBe("reference");
  expect(leafKinds["comp.sheet.bottom.docked.container.shape"]).toBe("literal");
  expect(leafKinds["comp.sheet.bottom.scrim.color"]).toBe("reference");
  expect(leafKinds["comp.sheet.bottom.scrim.opacity"]).toBe("literal");
  // androidx ScrimTokens.ContainerOpacity = 0.32f — the literal kept beside
  // the scrim role so a theme can retune either independently.
  const def = BOTTOM_SHEET_TOKENS as unknown as {
    scrim: { opacity: number };
  };
  expect(def.scrim.opacity).toBe(0.32);
  // The old JSON color/geometry columns are gone.
  const raw = sheetData as unknown as Record<string, unknown>;
  expect(raw.colors).toBe(undefined);
});

test("data: the deprecated rows are transcribed-not-applied and the detents gap is recorded", () => {
  const deprecated = sheetData.deprecated as unknown as Record<string, string>;
  // The 0.4 handle opacity is deprecated (b/278783477) — recorded, never
  // applied; the colors test pins the full-alpha handle above.
  expect(deprecated.dragHandleOpacity).toContain("0.4");
  expect(deprecated.surfaceTintLayer).toContain("surface-tint-layer");
  const notExposed = sheetData.notExposed as unknown as {
    detents: { whyNotExposed: string };
    focusIndicator: { whyNotExposed: string };
    minimizedShape: { whyNotExposed: string };
  };
  // The detents recording (what nsh CAN express vs androidx's nested
  // scroll physics) is the wave brief's honest-approximation ruling.
  expect(notExposed.detents.whyNotExposed).toContain("framework limits");
  expect(notExposed.detents.whyNotExposed).toContain("nested-scroll");
  expect(notExposed.focusIndicator.whyNotExposed).toContain("UNPUBLISHED");
  expect(notExposed.minimizedShape.whyNotExposed).toContain("AnimatedValue");
});

test("focus indicator: the unpublished sys values draw no ring; an assigned thickness/offset is consumed by the outline channel", () => {
  const defaults = componentTokenTree(BOTTOM_SHEET_TOKENS, null, "sheet.bottom");
  expect(sheetFocusIndicator(defaults)).toEqual({});
  const stub = {
    focus: { indicator: { thickness: () => 3, offset: () => 2, color: () => "#6750a4" } },
  };
  expect(sheetFocusIndicator(stub as Parameters<typeof sheetFocusIndicator>[0])).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: "#6750a4",
    outlineStyle: "solid",
  });
});
