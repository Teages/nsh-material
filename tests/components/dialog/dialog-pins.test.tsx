/**
 * Targeted validation for the token-stack dialog rebuild: the md.comp.dialog
 * rows (container surface-container-high @ level3 @ extra-large, headline-
 * small/on-surface headline, body-medium/on-surface-variant supporting text,
 * label-large/primary text-button actions, the androidx 32% scrim), the
 * dismissal paths (scrim tap, Escape — including while a form field holds
 * the keyboard focus — and the card's press-swallow), the action press
 * paths with counters, the anatomy dialog (icon NAME slot, divider, form
 * slot, a DISABLED confirming action), the color token definitions
 * (./tokens.ts) and the dark scheme. Theme values asserted here come
 * from src/foundation/tokens/color.json — the test fails if either the data pipeline or
 * the baseline color data drifts. The enabled paths are exercised BEFORE
 * the disabled ones (checkbox false-pass precedent).
 */

import { expect, open, test } from "nsh/test";

import { DIALOG_TOKENS } from "../../../src/components/dialog/tokens";
import dialogData from "../../../src/components/dialog/tokens.json";
import { cornerRadius, type CornerToken } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  container: "#ece6f0ff",
  scrim: "#00000052",
  icon: "#625b71ff",
  headline: "#1d1b20ff",
  supporting: "#49454fff",
  action: "#6750a4ff",
};
const DARK = {
  container: "#2b2930ff",
  scrim: "#00000052",
  icon: "#ccc2dcff",
  headline: "#e6e0e9ff",
  supporting: "#cac4d0ff",
  action: "#d0bcffff",
};

const BODY = "This will reset all settings to their defaults. This cannot be undone.";

test("typescale: headline-small headline, body-medium supporting text, label-large actions", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  const headline = app.spanStyle("id:mx-headline >> text:Reset settings?");
  expect(headline.fontSize).toBe(24);
  expect(headline.fontWeight).toBe(400);
  const supporting = app.spanStyle(`id:mx >> text:${BODY}`);
  expect(supporting.fontSize).toBe(14);
  expect(supporting.fontWeight).toBe(400);
  // The action labels ride the text button's label-large (Button sm).
  const confirm = app.spanStyle("id:mx-confirm >> text:Reset");
  expect(confirm.fontSize).toBe(14);
  expect(confirm.fontWeight).toBe(500);
});

test("colors: the resolver probes (evidence boundary) and the real spans agree", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  // md.comp.dialog color rows via the bound token nodes — the card and scrim
  // draw on Views, unreadable by spanStyle.
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(LIGHT.container);
  expect(app.spanStyle("id:p-scrim >> text:p-scrim").color).toBe(LIGHT.scrim);
  expect(app.spanStyle("id:p-icon >> text:p-icon").color).toBe(LIGHT.icon);
  expect(app.spanStyle("id:p-headline >> text:p-headline").color).toBe(LIGHT.headline);
  expect(app.spanStyle("id:p-supporting >> text:p-supporting").color).toBe(LIGHT.supporting);
  expect(app.spanStyle("id:p-action >> text:p-action").color).toBe(LIGHT.action);
  // Real spans agree with the resolver (headline + supporting + action).
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  expect(app.spanStyle("id:mx-headline >> text:Reset settings?").color).toBe(LIGHT.headline);
  expect(app.spanStyle(`id:mx >> text:${BODY}`).color).toBe(LIGHT.supporting);
  expect(app.spanStyle("id:mx-confirm >> text:Reset").color).toBe(LIGHT.action);
});

test("appearance: dark scheme re-resolves the probes and the real spans", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(DARK.container);
  expect(app.spanStyle("id:p-scrim >> text:p-scrim").color).toBe(DARK.scrim);
  expect(app.spanStyle("id:p-icon >> text:p-icon").color).toBe(DARK.icon);
  expect(app.spanStyle("id:p-headline >> text:p-headline").color).toBe(DARK.headline);
  expect(app.spanStyle("id:p-supporting >> text:p-supporting").color).toBe(DARK.supporting);
  expect(app.spanStyle("id:p-action >> text:p-action").color).toBe(DARK.action);
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  expect(app.spanStyle("id:mx-headline >> text:Reset settings?").color).toBe(DARK.headline);
  expect(app.spanStyle(`id:mx >> text:${BODY}`).color).toBe(DARK.supporting);
  expect(app.spanStyle("id:mx-confirm >> text:Reset").color).toBe(DARK.action);
});

test("geometry/data pins: dialog.json + the shape helper pin the hub rows the renderer resolves through", () => {
  const c = dialogData.container;
  expect(c.elevation).toBe("level3");
  expect(c.shape).toBe("extraLarge");
  // Corner extra-large = 28 regardless of the basis (numeric token).
  expect(cornerRadius(c.shape as CornerToken, c.minWidth)).toBe(28);
  expect(c.minWidth).toBe(280);
  expect(c.maxWidth).toBe(560);
  expect(c.padding).toBe(24);
  expect(c.sideInset).toBe(24);
  const h = dialogData.headline;
  expect(h.typeRole).toBe("headlineSmall");
  expect(h.spaceBelow).toBe(16);
  expect(h.alignWithIcon).toBe("center");
  expect(h.alignWithoutIcon).toBe("start");
  const icon = dialogData.icon;
  expect(icon.size).toBe(24);
  expect(icon.spaceBelow).toBe(16);
  const st = dialogData.supportingText;
  expect(st.typeRole).toBe("bodyMedium");
  expect(st.spaceBelow).toBe(24);
  const a = dialogData.action;
  expect(a.typeRole).toBe("labelLarge");
  expect(a.spaceBetween).toBe(8);
  // Derived: 24 = 16 (the column row) + 8 (this extra), the body→actions
  // measurement.
  expect(a.extraSpaceAbove).toBe(8);
  expect(st.spaceBelow).toBe(16 + a.extraSpaceAbove);
  const d = dialogData.divider;
  expect(d.height).toBe(1);
  const scrim = dialogData.scrim;
  expect(scrim.opacity).toBe(0.32);
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
  // The color tables moved out of dialog.json into ./tokens.ts (the
  // checkbox/menu migration pattern). The definition is pure data —
  // walkable without a mounted app; role values are probed in the fixture
  // (the evidence boundary above).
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
  walk(DIALOG_TOKENS as Record<string, unknown>, ["comp", "dialog"]);
  // The basic card's rows.
  expect(paths).toContain("comp.dialog.container");
  expect(paths).toContain("comp.dialog.headline");
  expect(paths).toContain("comp.dialog.icon");
  expect(paths).toContain("comp.dialog.supportingText");
  expect(paths).toContain("comp.dialog.action.label");
  expect(paths).toContain("comp.dialog.action.stateLayer.pressed");
  expect(paths).toContain("comp.dialog.divider");
  expect(paths).toContain("comp.dialog.scrim");
  // The full-screen set's rows (the action-bar bug rows stay untokenized).
  expect(paths).toContain("comp.dialog.fullScreen.container");
  expect(paths).toContain("comp.dialog.fullScreen.header.container");
  expect(paths).toContain("comp.dialog.fullScreen.header.onScroll");
  expect(paths).toContain("comp.dialog.fullScreen.header.headline");
  expect(paths).toContain("comp.dialog.fullScreen.header.icon");
  expect(paths).toContain("comp.dialog.fullScreen.action.label");
  expect(paths).toContain("comp.dialog.fullScreen.action.stateLayer.focus");
  // Every leaf is a system-role reference except the scrim derivation.
  expect(leafKinds["comp.dialog.container"]).toBe("reference");
  expect(leafKinds["comp.dialog.divider"]).toBe("reference");
  expect(leafKinds["comp.dialog.fullScreen.header.onScroll"]).toBe("reference");
  expect(leafKinds["comp.dialog.fullScreen.action.stateLayer.pressed"]).toBe("reference");
  expect(leafKinds["comp.dialog.scrim"]).toBe("derive");
});

test("data pins: the full-screen set (applied 2026-10-30 by FullScreenDialog) and the deprecated rows are recorded", () => {
  const fs = dialogData.fullScreen as unknown as {
    applied: boolean;
    container: { elevation: string; shape: string };
    header: { height: number; headlineTypeRole: string; onScrollElevation: string };
    actionBarBugRows: string;
  };
  // Applied 2026-10-30 — FullScreenDialog renders the set:
  expect(fs.applied).toBe(true);
  expect(fs.container.elevation).toBe("level0");
  expect(fs.container.shape).toBe("none");
  expect(fs.header.height).toBe(56);
  expect(fs.header.headlineTypeRole).toBe("titleLarge");
  expect(fs.header.onScrollElevation).toBe("level2");
  // The hub's own bug annotation, quoted verbatim:
  expect(fs.actionBarBugRows).toContain("Bug: should not have been created");
  const dep = dialogData.deprecated as unknown as {
    surfaceTint: string;
    subhead: string;
    divider: string;
  };
  expect(dep.surfaceTint).toContain("Deprecated as part of the update");
  expect(dep.subhead).toContain("Please use md.comp.dialog.headline");
  expect(dep.divider).toContain("Deprecating all divider tokens");
});

// ---------------------------------------------------------------------------
// FullScreenDialog (md.comp.full-screen-dialog applied) — driven through the
// catalog app (fixtures carry no full-screen host; the entry's demo IS the
// composition under test). The alert-role rule is the BASIC dialog's — the
// full-screen surface carries no role, so this suite drives behavior and
// the readable title-large span.
// ---------------------------------------------------------------------------
