/**
 * Catalog app tests — the rebuilt m3-shaped information architecture
 * (`docs/catalog-rebuild.md` §8.2), driven by the registry so the tests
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

import { computeStatus, coverageLabel, demoCount, sectionCoverageLabel } from "./src/catalog/model";
import { entriesOf, entryById, SECTIONS } from "./src/catalog/registry";

/** The Components entries (39 once the inventory is complete). */
const COMPONENTS = entriesOf("components");

/** The first entry of a section whose status matches, or undefined. */
const firstWith = (section: (typeof SECTIONS)[number]["id"], status: "missing" | "partial" | "ready") =>
  entriesOf(section).find((entry) => computeStatus(entry) === status);

test("launch lands on the Components index with its groups", async () => {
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
    expect(texts).toContain(entry.description);
    expect(texts).toContain(coverageLabel(entry));
  }
  expect(texts).toContain(sectionCoverageLabel(COMPONENTS));
});

test("a fully unimplemented entry shows the page placeholder and one per example", async () => {
  const entry = firstWith("components", "missing") ?? entriesOf("components")[0];
  const app = await open("./App.tsx");

  await app.press(`id:entry-${entry.id}`);
  await app.waitFor("id:detail-page");
  expect(app.shows("id:index-page")).toBe(false);
  // The whole entry is missing: exactly one page-level placeholder …
  expect(app.count("id:not-implemented-page")).toBe(1);
  // … and the COMPLETE checklist, one placeholder per example.
  for (const example of entry.examples) {
    expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
    expect(app.shows(`id:not-implemented-${entry.id}-${example.id}`)).toBe(true);
  }
  expect(app.texts()).toContain("Not implemented");
  expect(app.texts()).toContain(coverageLabel(entry));

  // Back returns to the index (the entry is no longer pushed).
  await app.press("id:back");
  await app.waitFor("id:index-page");
  expect(app.shows("id:detail-page")).toBe(false);
});

test("a migrated entry shows placeholders only where a demo is missing", async () => {
  const entry = firstWith("components", "partial") ?? firstWith("components", "ready");
  if (!entry) return; // no demos landed yet in this phase
  const app = await open("./App.tsx");

  await app.press(`id:entry-${entry.id}`);
  await app.waitFor("id:detail-page");
  // A partly demoed entry carries no page-level placeholder.
  if (computeStatus(entry) !== "missing") {
    expect(app.shows("id:not-implemented-page")).toBe(false);
  }
  let placeholders = 0;
  for (const example of entry.examples) {
    expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
    const missing = app.shows(`id:not-implemented-${entry.id}-${example.id}`);
    expect(missing).toBe(example.Demo === undefined);
    if (missing) placeholders += 1;
  }
  expect(placeholders).toBe(entry.examples.length - demoCount(entry));
  // The spec reference and the derived coverage line stay on the header.
  expect(app.texts()).toContain(coverageLabel(entry));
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

test("rapid index selections converge on the last requested entry", async () => {
  // Expanded: the index column stays mounted, so both selections can fire
  // while the first fade through is still running.
  const app = await open("./App.tsx", { width: 1200, height: 900 });
  const first = COMPONENTS[0];
  const second = COMPONENTS.find((entry) => entry.id !== first.id) ?? first;

  const selectFirst = app.press(`id:entry-${first.id}`);
  const selectSecond = app.press(`id:entry-${second.id}`);
  await Promise.all([selectFirst, selectSecond]);

  await app.waitFor("id:detail-page");
  // Latest wins: the detail pane shows the second entry, exactly once.
  await app.waitFor(`text:m3.material.io/${second.spec}`);
  expect(app.count("id:detail-page")).toBe(1);
  expect(app.shows("id:section-overview")).toBe(false);
});

test("every catalog entry of every section opens from its index", async () => {
  const app = await open("./App.tsx", { width: 1200, height: 900 });
  for (const section of SECTIONS) {
    await app.press(`id:rail-${section.id}`);
    await app.waitFor("id:index-page");
    for (const entry of entriesOf(section.id)) {
      await app.press(`id:entry-${entry.id}`);
      await app.waitFor("id:detail-page");
      expect(app.texts()).toContain(entry.title);
    }
  }
});
