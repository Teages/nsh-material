/**
 * Catalog app tests — the rebuilt m3-shaped information architecture
 * (`docs/catalog-rebuild.md` §8.2), driven by the registry so the tests
 * assert the same data the app renders.
 *
 * The default headless viewport is 390×844, i.e. the compact window size
 * class (< 600): the bottom `NavigationBar` is the destination switcher and
 * an entry pushes over the index. The expanded cases open at 1024 (≥ 840)
 * or resize to it.
 *
 * Every test opens its own app instance; the shell also resets its
 * navigation state on mount, so each starts on the Components index.
 */

import { expect, open, test } from "nsh/test";

import { computeStatus, coverageLabel, sectionCoverageLabel } from "./src/catalog/model";
import { entriesOf, entryById } from "./src/catalog/registry";

/** The Components entries, i.e. the Actions group until P2/P3 land. */
const COMPONENTS = entriesOf("components");

test("launch lands on the Components index with the Actions group", async () => {
  const app = await open("./App.tsx");
  const texts = app.texts();
  // The bottom bar's three destinations.
  expect(app.shows("id:nav-components")).toBe(true);
  expect(app.shows("id:nav-styles")).toBe(true);
  expect(app.shows("id:nav-foundations")).toBe(true);
  // The index page, its section header and the Actions group heading.
  expect(app.shows("id:index-page")).toBe(true);
  expect(app.shows("id:group-actions")).toBe(true);
  expect(texts).toContain("Actions");
  // Every registry entry of the section is listed, with the derived labels.
  for (const entry of COMPONENTS) {
    expect(app.shows(`id:entry-${entry.id}`)).toBe(true);
    expect(texts).toContain(entry.title);
    expect(texts).toContain(`${entry.description} ${coverageLabel(entry)}`);
  }
  expect(texts).toContain(sectionCoverageLabel(COMPONENTS));
});

test("opening Buttons shows the page placeholder and one per example", async () => {
  const app = await open("./App.tsx");
  const entry = entryById("buttons");
  expect(computeStatus(entry)).toBe("missing");

  await app.press("id:entry-buttons");
  await app.waitFor("id:not-implemented-page");
  expect(app.shows("id:detail-page")).toBe(true);
  expect(app.shows("id:index-page")).toBe(false);
  // The whole entry is missing: exactly one page-level placeholder …
  expect(app.count("id:not-implemented-page")).toBe(1);
  // … and the COMPLETE checklist, each example with its own placeholder.
  let placeholders = 0;
  for (const example of entry.examples) {
    expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
    if (app.shows(`id:not-implemented-${entry.id}-${example.id}`)) placeholders += 1;
  }
  expect(placeholders).toBe(entry.examples.length);
  expect(app.texts()).toContain("Not implemented");
  // The header carries the spec reference and the derived coverage line.
  expect(app.shows("id:spec-ref")).toBe(true);
  expect(app.texts()).toContain(`m3.material.io/${entry.spec}`);
  expect(app.texts()).toContain(coverageLabel(entry));

  // Back returns to the index (the entry is no longer pushed).
  await app.press("id:back");
  await app.waitFor("id:index-page");
  expect(app.shows("id:detail-page")).toBe(false);
  expect(app.shows("id:not-implemented-page")).toBe(false);
});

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
  await app.waitFor("id:not-implemented-page");
  expect(app.shows("id:index-page")).toBe(true);
  expect(app.shows("id:entry-buttons")).toBe(true);
  expect(app.shows("id:section-overview")).toBe(false);

  // Styles has no entries yet: its index and overview are both empty.
  await app.press("id:rail-styles");
  await app.waitFor("id:section-overview");
  expect(app.shows("id:not-implemented-page")).toBe(false);
  expect(app.shows("id:group-actions")).toBe(false);

  // Coming back restores the entry that was open in Components.
  await app.press("id:rail-components");
  await app.waitFor("id:not-implemented-page");
  expect(app.shows("id:section-overview")).toBe(false);
  expect(app.shows("id:detail-page")).toBe(true);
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

test("every Actions entry opens from the index", async () => {
  const app = await open("./App.tsx");
  for (const entry of COMPONENTS) {
    await app.press(`id:entry-${entry.id}`);
    await app.waitFor("id:detail-page");
    expect(app.shows("id:not-implemented-page")).toBe(true);
    expect(app.texts()).toContain(entry.title);
    await app.press("id:back");
    await app.waitFor("id:index-page");
  }
});
