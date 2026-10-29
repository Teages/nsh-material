/**
 * Selection batch demo tests (`docs/catalog-rebuild.md` B.12 honesty check).
 *
 * Driven by the REAL entry modules: for every example of the nine Selection
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Scroll field has no component at all, so
 * every one of its examples stays a placeholder. Then each entry that has
 * demos gets a real interaction.
 */

import { describe, expect, open, test } from "nsh/test";

import { entry as checkbox } from "./entries/components/checkbox";
import { entry as chips } from "./entries/components/chips";
import { entry as datePickers } from "./entries/components/date-pickers";
import { entry as menus } from "./entries/components/menus";
import { entry as radioButton } from "./entries/components/radio-button";
import { entry as scrollField } from "./entries/components/scroll-field";
import { entry as sliders } from "./entries/components/sliders";
import { entry as switchEntry } from "./entries/components/switch";
import { entry as timePickers } from "./entries/components/time-pickers";
import { computeStatus, type Entry } from "./model";

const ENTRIES: Entry[] = [
  checkbox,
  chips,
  datePickers,
  menus,
  radioButton,
  scrollField,
  sliders,
  switchEntry,
  timePickers,
];

/** Opens a Selection entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open("./App.tsx");
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
  return app;
}

describe("selection demos", () => {
  for (const entry of ENTRIES) {
    test(`${entry.id}: every example panel matches its Demo honestly`, async () => {
      const app = await openEntry(entry.id);
      expect(app.shows("id:not-implemented-page")).toBe(computeStatus(entry) === "missing");
      for (const example of entry.examples) {
        expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
        const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`);
        expect(placeholder).toBe(example.Demo === undefined);
      }
    });
  }

  test("checkbox: the basic box toggles", async () => {
    const app = await openEntry("checkbox");
    await app.press("id:demo-checkbox-basic");
    await app.waitFor("text:Sync: checked · Autoplay: checked");
  });

  test("chips: a filter chip toggles its selection", async () => {
    const app = await openEntry("chips");
    await app.press("id:demo-chip-filter-1");
    await app.waitFor("text:On sale: off · Free delivery: off");
  });

  test("date pickers: pressing a day commits it in the docked picker", async () => {
    const app = await openEntry("date-pickers");
    await app.press("id:demo-datepicker-day-2026-01-20");
    await app.waitFor("text:Selected: 2026-01-20");
  });

  test("menus: opening the menu and choosing a row reports it", async () => {
    const app = await openEntry("menus");
    await app.press("id:demo-menu-open");
    await app.waitFor("id:demo-menu");
    await app.press("id:demo-menu-grid");
    await app.waitFor("text:Selected: Grid view");
    await app.waitFor("id:demo-menu", { state: "gone" });
  });

  test("radio button: selecting a group option moves the selection", async () => {
    const app = await openEntry("radio-button");
    await app.press("id:demo-radio-group-b");
    await app.waitFor("text:Current: Beta");
  });

  test("sliders: dragging the continuous slider reaches the max", async () => {
    const app = await openEntry("sliders");
    await app.drag("id:demo-slider", { x: 400, y: 0 });
    await app.waitFor("text:Value: 100");
  });

  test("switch: the basic switch toggles on", async () => {
    const app = await openEntry("switch");
    await app.press("id:demo-switch-off");
    await app.waitFor("text:Airplane: on · Notifications: on");
  });

  test("time pickers: picking a quick time and confirming commits it", async () => {
    const app = await openEntry("time-pickers");
    await app.press("id:demo-timepicker-open");
    await app.waitFor("id:demo-timepicker");
    await app.press("id:demo-timepicker-0900");
    await app.press("id:demo-timepicker-confirm");
    await app.waitFor("text:Committed: 09:00");
  });
});
