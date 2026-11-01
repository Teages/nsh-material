/**
 * Catalog app tests — the rebuilt m3-shaped information architecture
 *, driven by the registry so the tests
 * assert the same data the app renders.
 *
 * Nothing here hardcodes one entry's status: an entry that is fully
 * unimplemented is picked from the registry (whatever it is at this phase),
 * and an entry with demos is picked the same way. That keeps the app tests
 * honest as coverage grows instead of breaking each time demos land.
 *
 * The default headless viewport is 390×844, i.e. the compact window size
 * class (< 600): the bottom `NavigationBar` is the destination switcher and
 * an entry pushes over the index. Expanded cases open at 1024 (≥ 840).
 *
 * Every test opens its own app instance; the shell resets its navigation
 * state on mount, so each starts on the Components index.
 */

import { expect, open, test } from "nsh/test";

import { computeStatus, coverageLabel, demoCount, sectionCoverageLabel } from "./model";
import { entriesOf, entryById, SECTIONS } from "./registry";

/** The Components entries (39 once the inventory is complete). */
const COMPONENTS = entriesOf("components");

/** The first entry of a section whose status matches, or undefined. */
const firstWith = (section: (typeof SECTIONS)[number]["id"], status: "missing" | "partial" | "ready") =>
  entriesOf(section).find((entry) => computeStatus(entry) === status);

test("expanded shows the list-detail columns and restores the last entry", async () => {
  const app = await open("./App.tsx", { width: 1024, height: 800 });
  // Expanded chrome: rail destinations, no bottom bar, two columns.
  expect(app.shows("id:rail-components")).toBe(true);
  expect(app.shows("id:nav-components")).toBe(false);
  expect(app.shows("id:index-column")).toBe(true);
  expect(app.shows("id:detail-column")).toBe(true);
  // No entry selected: the detail column is the section overview.
  expect(app.shows("id:section-overview")).toBe(true);
  expect(app.shows("id:detail-page")).toBe(false);

  // Selecting an entry does not push: the index column stays.
  await app.press("id:entry-buttons");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:index-page")).toBe(true);
  expect(app.shows("id:entry-buttons")).toBe(true);
  expect(app.shows("id:section-overview")).toBe(false);

  // Switching to Styles rebuilds the index column and its overview.
  await app.press("id:rail-styles");
  await app.waitFor("id:section-overview");
  expect(app.shows("id:group-actions")).toBe(false);
  expect(app.shows("id:index-page")).toBe(true);

  // Coming back restores the entry that was open in Components.
  await app.press("id:rail-components");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:section-overview")).toBe(false);
});

test("the medium layout uses the rail and still pushes and pops", async () => {
  const app = await open("./App.tsx", { width: 700, height: 900 });
  expect(app.shows("id:rail-components")).toBe(true);
  expect(app.shows("id:nav-components")).toBe(false);
  expect(app.shows("id:index-column")).toBe(false);
  // No entry yet: no back button.
  expect(app.shows("id:back")).toBe(false);

  await app.press("id:entry-buttons");
  await app.waitFor("id:back");
  expect(app.shows("id:detail-page")).toBe(true);
  await app.press("id:back");
  await app.waitFor("id:index-page");
  expect(app.shows("id:detail-page")).toBe(false);
});

test("fade through swaps one pane: detail and index appear exactly once", async () => {
  const app = await open("./App.tsx");
  const entry = COMPONENTS[0];

  await app.press(`id:entry-${entry.id}`);
  await app.waitFor("id:detail-page");
  // The exit finished before the swap: one detail pane, no lingering index.
  expect(app.count("id:detail-page")).toBe(1);
  expect(app.count("id:index-page")).toBe(0);
  expect(app.texts()).toContain(`m3.material.io/${entry.spec}`);

  await app.press("id:back");
  await app.waitFor("id:index-page");
  // The pane returned to the index exactly once; the detail is gone.
  expect(app.count("id:index-page")).toBe(1);
  expect(app.count("id:detail-page")).toBe(0);

  // Entry → back → entry settles on the entry again.
  await app.press(`id:entry-${entry.id}`);
  await app.waitFor("id:detail-page");
  expect(app.count("id:detail-page")).toBe(1);
  expect(app.texts()).toContain(`m3.material.io/${entry.spec}`);
});
