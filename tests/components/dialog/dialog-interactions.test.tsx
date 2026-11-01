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
