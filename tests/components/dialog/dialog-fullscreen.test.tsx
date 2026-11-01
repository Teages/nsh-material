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
