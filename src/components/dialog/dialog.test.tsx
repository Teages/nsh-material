/**
 * Targeted validation for the token-stack dialog rebuild: the md.comp.dialog
 * rows (container surface-container-high @ level3 @ extra-large, headline-
 * small/on-surface headline, body-medium/on-surface-variant supporting text,
 * label-large/primary text-button actions, the androidx 32% scrim), the
 * dismissal paths (scrim tap, Escape — including while a form field holds
 * the keyboard focus — and the card's press-swallow), the action press
 * paths with counters, the anatomy dialog (icon NAME slot, divider, form
 * slot, a DISABLED confirming action), the color token definitions
 * (./dialog-tokens.ts) and the dark scheme. Theme values asserted here come
 * from /theme.json — the test fails if either the data pipeline or
 * theme.json drifts. The enabled paths are exercised BEFORE
 * the disabled ones (checkbox false-pass precedent).
 */

import { expect, open, test } from "nsh/test";

import { DIALOG_TOKENS } from "./tokens";
import dialogData from "../../tokens/dialog.json";
import { cornerRadius, type CornerToken } from "../../foundation/theme";

/** theme.json values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes). */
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

test("presses: the enabled actions report first (positive control), then close the dialog", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  // Positive control first (checkbox false-pass precedent): the confirm
  // action reports through its handler (counter + event) and closes.
  await app.press("id:mx-confirm");
  expect(app.texts()).toContain("1");
  expect(app.texts()).toContain("open|confirm");
  await app.waitFor("id:mx", { state: "gone" });
  // The dismiss action reports too (left of confirm, its own path).
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  await app.press("id:mx-dismiss");
  expect(app.texts()).toContain("open|confirm|open|dismiss-action");
  await app.waitFor("id:mx", { state: "gone" });
});

test("dismissal: the scrim tap and Escape walk onDismiss; the card swallows presses", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  // The card swallows presses (the no-op handler): nothing fires, the
  // dialog stays open.
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  await app.press("id:mx");
  expect(app.shows("id:mx")).toBe(true);
  expect(app.texts()).toContain("open");
  // Scrim tap (the overlay's own dismissal path):
  await app.press("id:mx-scrim");
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx", { state: "gone" });
  // Escape (the when:"always" keymap binding, open only):
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  await app.keyboard.press("escape");
  expect(app.texts()).toContain("open|dismiss|open|dismiss");
  await app.waitFor("id:mx", { state: "gone" });
  expect(app.shows("id:mx-scrim")).toBe(false);
});

test("a11y: the overlay reports the alert role labeled with the headline; Escape fires while a form field holds the focus", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  expect(app.shows("label:Reset settings?")).toBe(false);
  await app.press("id:dx-open");
  await app.waitFor("id:mx");
  // hub accessibility.md: 'On web, basic dialogs should have the alert
  // dialog role' + 'The accessibility label for a dialog is typically the
  // same as the dialog's title or headline'.
  expect(app.shows("label:Reset settings?")).toBe(true);
  await app.press("id:mx-scrim");
  await app.waitFor("id:mx", { state: "gone" });
  // Escape-while-editing (the whole point of when:"always"): the anatomy
  // dialog's form field takes the focus, and Escape STILL dismisses.
  await app.press("id:dx-anatomy-open");
  await app.waitFor("id:ax");
  await app.type("id:ax-field", "Road trip");
  await app.keyboard.press("escape");
  // The demo joins the event log into ONE text row — match the joined row.
  expect(app.texts().join("|")).toContain("anatomy-open|anatomy-dismiss");
  await app.waitFor("id:ax", { state: "gone" });
});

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
  // md.comp.dialog color rows via dialogColors() — the card and scrim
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

test("anatomy: icon NAME slot, divider, form slot — and the DISABLED confirming action refuses presses", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  await app.press("id:dx-anatomy-open");
  await app.waitFor("id:ax");
  // The icon name renders in the slot (Canvas — presence only); the
  // divider sits above the actions; the form TextField takes input.
  expect(app.shows("id:ax-icon")).toBe(true);
  expect(app.shows("id:ax-divider")).toBe(true);
  expect(app.spanStyle("id:ax-headline >> text:Delete project?").color).toBe(LIGHT.headline);
  await app.type("id:ax-field", "Road trip");
  expect(app.value("id:ax-field")).toBe("Road trip");
  // The hub guidelines disable CONFIRMING actions until a choice is made
  // (dismissive never): the confirm refuses presses — the press rejects
  // and no event/counter moves — while the dismiss action still works.
  expect(app.enabled("id:ax-confirm")).toBe(false);
  await expect(() => app.press("id:ax-confirm")).rejects.toThrow();
  expect(app.shows("id:ax")).toBe(true);
  expect(app.texts()).not.toContain("anatomy-open|anatomy-confirm");
  await app.press("id:ax-dismiss");
  expect(app.texts()).toContain("anatomy-open|anatomy-dismiss-action");
  await app.waitFor("id:ax", { state: "gone" });
});

test("cycle: close + reopen replays the entrance (the overlay remounts fresh per open)", async () => {
  const app = await open("../../../playground/fixtures/dialog.tsx");
  for (let i = 0; i < 2; i++) {
    await app.press("id:dx-open");
    await app.waitFor("id:mx");
    await app.press("id:mx-scrim");
    await app.waitFor("id:mx", { state: "gone" });
  }
  expect(app.texts()).toContain("open|dismiss|open|dismiss");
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
  // The color tables moved out of dialog.json into ./dialog-tokens.ts (the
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
  walk(DIALOG_TOKENS.def as Record<string, unknown>, ["comp", "dialog"]);
  expect(DIALOG_TOKENS.name).toBe("dialog");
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

test("full-screen: title-large header chrome, save commits through the header action", async () => {
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-dialogs");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-dialog-fullscreen-open");
  await app.waitFor("id:demo-dialog-fullscreen");
  // The 56dp header's chrome: start close icon (the only navigation), the
  // start-aligned title-large headline (22/400), the divider under the
  // header, the end-side text action.
  expect(app.shows("id:demo-dialog-fullscreen-header")).toBe(true);
  expect(app.shows("label:Close")).toBe(true);
  expect(app.shows("id:demo-dialog-fullscreen-divider")).toBe(true);
  const headline = app.spanStyle("id:demo-dialog-fullscreen-headline >> text:Edit profile");
  expect(headline.fontSize).toBe(22);
  expect(headline.fontWeight).toBe(400);
  // Content: the form field takes input; Save (the header action) commits
  // and closes.
  await app.type("id:demo-dialog-fullscreen-field", "Ada");
  await app.press("id:demo-dialog-fullscreen-confirm");
  await app.waitFor("text:Saved “Ada”");
  await app.waitFor("id:demo-dialog-fullscreen", { state: "gone" });
});

test("full-screen: the close icon and Escape both dismiss (no scrim to tap)", async () => {
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-dialogs");
  await app.waitFor("id:detail-page");
  // Close icon path.
  await app.press("id:demo-dialog-fullscreen-open");
  await app.waitFor("id:demo-dialog-fullscreen");
  await app.press("id:demo-dialog-fullscreen-close");
  await app.waitFor("id:demo-dialog-fullscreen", { state: "gone" });
  // Escape path (when:"always" — the content form field holds the focus;
  // Escape-while-editing is exactly when the dialog must close). Escape
  // never commits: the result text stays untouched.
  await app.press("id:demo-dialog-fullscreen-open");
  await app.waitFor("id:demo-dialog-fullscreen");
  await app.type("id:demo-dialog-fullscreen-field", "Bo");
  await app.keyboard.press("escape");
  await app.waitFor("id:demo-dialog-fullscreen", { state: "gone" });
  expect(app.texts()).toContain("No profile saved");
});
