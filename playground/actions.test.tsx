/**
 * Actions batch demo tests (`docs/catalog-rebuild.md` B.12 honesty check).
 *
 * Driven by the REAL entry modules: for every example of the eight Actions
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Then each entry gets one real interaction
 * against its demo.
 */

import { describe, expect, open, test } from "nsh/test";

import { entry as buttonGroups } from "./entries/components/button-groups";
import { entry as buttons } from "./entries/components/buttons";
import { entry as extendedFab } from "./entries/components/extended-fab";
import { entry as fab } from "./entries/components/fab";
import { entry as fabMenu } from "./entries/components/fab-menu";
import { entry as iconButtons } from "./entries/components/icon-buttons";
import { entry as segmentedButtons } from "./entries/components/segmented-buttons";
import { entry as splitButton } from "./entries/components/split-button";
import type { Entry } from "./model";

const ENTRIES: Entry[] = [
  buttons,
  buttonGroups,
  extendedFab,
  fab,
  fabMenu,
  iconButtons,
  segmentedButtons,
  splitButton,
];

/** Opens an Actions entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open("./App.tsx");
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
  return app;
}

describe("actions demos", () => {
  for (const entry of ENTRIES) {
    test(`${entry.id}: every example panel matches its Demo honestly`, async () => {
      const app = await openEntry(entry.id);
      // Every Actions entry has at least one demo, so no page placeholder.
      expect(app.shows("id:not-implemented-page")).toBe(false);
      for (const example of entry.examples) {
        expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
        const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`);
        expect(placeholder).toBe(example.Demo === undefined);
      }
    });
  }

  test("buttons: pressing the filled demo counts", async () => {
    const app = await openEntry("buttons");
    await app.press("id:demo-buttons-filled");
    await app.waitFor("text:Pressed: 1");
  });

  test("buttons: the filled toggle flips state and follows the toggle color rows", async () => {
    const app = await openEntry("buttons");
    const label = "id:demo-buttons-toggle-filled >> text:Filled";
    // A toggle-filled button rests surface-container content (on-surface-variant) —
    // NOT the default filled label color (on-primary) — hub color table.
    expect(app.spanStyle(label).color).toBe("#49454fff");
    // The resting-selected twin already shows the selected fill's content.
    expect(app.spanStyle("id:demo-buttons-toggle-filled-selected >> text:Filled selected").color).toBe(
      "#ffffffff",
    );
    await app.press("id:demo-buttons-toggle-filled");
    await app.waitFor("text:Filled toggle: selected — selecting swaps the toggle colors and squares the resting corners.");
    expect(app.spanStyle(label).color).toBe("#ffffffff"); // on-primary
    await app.press("id:demo-buttons-toggle-filled");
    await app.waitFor("text:Filled toggle: unselected — selecting swaps the toggle colors and squares the resting corners.");
    expect(app.spanStyle(label).color).toBe("#49454fff");
  });

  test("buttons: the toggle reports checkbox semantics, plain buttons stay buttons", async () => {
    const app = await openEntry("buttons");
    // An engaged toggle is a checkbox to assistive technology (role +
    // accessibilityState.checked) — never button+checked, which the web
    // mapping renders as the invalid role="button" aria-checked combo
    // (ARIA's button role has no checked state; the W3C APG button
    // pattern's aria-pressed does not exist in nsh v0.3.0, so the valid
    // combination is the androidx ToggleButton one, Role.Checkbox).
    expect(app.shows("role:checkbox[Filled]")).toBe(true);
    expect(app.shows("role:checkbox[Filled selected]")).toBe(true);
    // Plain buttons keep BUTTON semantics: exactly one role=button is
    // named "Filled" (the toggle no longer matches it).
    expect(app.count("role:button[Filled]")).toBe(1);
    // The role is stable across the toggle — flipping the state re-colors
    // the label but never demotes the control to a plain button, and it
    // still takes presses in both roles.
    await app.press("id:demo-buttons-toggle-filled");
    await app.waitFor("text:Filled toggle: selected — selecting swaps the toggle colors and squares the resting corners.");
    expect(app.shows("role:checkbox[Filled]")).toBe(true);
    expect(app.count("role:button[Filled]")).toBe(1);
    await app.press("id:demo-buttons-toggle-filled");
    await app.waitFor("text:Filled toggle: unselected — selecting swaps the toggle colors and squares the resting corners.");
  });

  test("buttons: the outlined toggle selected state fills inverse-surface content", async () => {
    const app = await openEntry("buttons");
    expect(app.spanStyle("id:demo-buttons-toggle-outlined >> text:Outlined").color).toBe("#49454fff");
    // The selected outlined toggle fills inverse-surface (its content is
    // inverse-on-surface and the border is replaced by the fill).
    expect(app.spanStyle("id:demo-buttons-toggle-outlined-selected >> text:Outlined selected").color).toBe(
      "#f5eff7ff",
    );
    await app.press("id:demo-buttons-toggle-outlined");
    await app.waitFor("text:Outlined toggle: selected — selecting swaps the toggle colors and squares the resting corners.");
    expect(app.spanStyle("id:demo-buttons-toggle-outlined >> text:Outlined").color).toBe("#f5eff7ff");
  });

  test("buttons: the icon toggles share one state across styles", async () => {
    const app = await openEntry("buttons");
    await app.press("id:demo-buttons-toggle-icon-outlined");
    await app.waitFor("text:One shared state across the styles: selected.");
    await app.press("id:demo-buttons-toggle-icon-tonal");
    await app.waitFor("text:One shared state across the styles: unselected.");
  });

  test("buttons: the size toggles share one state across all five sizes", async () => {
    const app = await openEntry("buttons");
    await app.press("id:demo-buttons-toggle-size-lg");
    await app.waitFor("text:All five sizes share one state: selected — each morphs to its own selected corner.");
    await app.press("id:demo-buttons-toggle-size-xs");
    await app.waitFor("text:All five sizes share one state: unselected — each morphs to its own selected corner.");
  });

  test("button groups: selecting a connected segment reports it", async () => {
    const app = await openEntry("button-groups");
    await app.press("id:demo-buttongroup-single-Starred");
    await app.waitFor("text:Selected: Starred");
  });

  test("extended fab: pressing the small form counts", async () => {
    const app = await openEntry("extended-fab");
    await app.press("id:demo-extended-fab-small");
    await app.waitFor("text:Pressed: 1");
  });

  test("fab: pressing the small form counts", async () => {
    const app = await openEntry("fab");
    await app.press("id:demo-fab-small");
    await app.waitFor("text:Pressed: 1");
  });

  test("fab menu: the anchor opens the menu and an item reports", async () => {
    const app = await openEntry("fab-menu");
    await app.press("id:demo-fabmenu-fab");
    await app.waitFor("id:demo-fabmenu-menu");
    await app.press("id:demo-fabmenu-item-post");
    await app.waitFor("text:Last action: post");
    await app.waitFor("id:demo-fabmenu-menu", { state: "gone" });
  });

  test("icon buttons: the four toggle versions share one state", async () => {
    const app = await openEntry("icon-buttons");
    await app.press("id:demo-iconbutton-toggle-standard");
    await app.waitFor("text:Shared state: selected — one toggle per style.");
  });

  test("segmented buttons: single-select changes the selected day", async () => {
    const app = await openEntry("segmented-buttons");
    await app.press("id:demo-segmented-single-Tue");
    await app.waitFor("text:Selected day: Tue");
  });

  test("split button: the leading action counts", async () => {
    const app = await openEntry("split-button");
    await app.press("id:demo-splitbutton-filled-action");
    await app.waitFor("text:Action pressed: 1");
  });
});
