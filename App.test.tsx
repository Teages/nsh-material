/**
 * Showcase smoke tests: the home grid, opening a category card and going
 * back, and reaching the theme page from the bottom navigation bar.
 *
 * The headless viewport is 390×844 (phone-sized, per the docs), which is
 * below the shell's `md:` (≥768) breakpoint, so the narrow chrome with the
 * bottom `NavigationBar` mounts and `nav-<id>` items are the destinations
 * to drive. Each test opens its own app instance, so the shell's
 * module-level `current` signal starts at home every time.
 */

import { expect, open, test } from "nsh/test";

test("home shows the gallery title and category cards", async () => {
  const app = await open("./App.tsx");
  const texts = app.texts();
  expect(texts).toContain("Material 3 Expressive");
  expect(texts).toContain("Buttons");
  expect(texts).toContain("Selection");
  expect(texts).toContain("Containers");
});

test("a category card opens its page and back returns home", async () => {
  const app = await open("./App.tsx");
  await app.press("id:category-buttons");
  await app.waitFor("text:Common buttons");
  await app.press("id:back");
  await app.waitFor("text:Material 3 Expressive");
});

test("the bottom bar opens the theme page and back returns home", async () => {
  const app = await open("./App.tsx");
  await app.press("id:nav-theme");
  await app.waitFor("text:Color roles");
  await app.press("id:back");
  await app.waitFor("text:Material 3 Expressive");
});

// One stable, page-unique heading per category (each page's first
// DemoSection title — none of these strings appears in the app chrome).
const PAGES: [string, string][] = [
  ["buttons", "Common buttons"],
  ["selection", "Radio group"],
  ["containers", "Badges"],
  ["inputs", "Text fields"],
  ["navigation", "Top app bars"],
  ["lists", "With dividers"],
  ["overlays", "Bottom sheet"],
  ["theme", "Color roles"],
  ["motion", "Springs"],
];

test("every category page opens from home and back returns home", async () => {
  const app = await open("./App.tsx");
  for (const [id, heading] of PAGES) {
    await app.press(`id:category-${id}`);
    await app.waitFor(`text:${heading}`);
    await app.press("id:back");
    await app.waitFor("text:Material 3 Expressive");
  }
});

test("the search bar live-filters the planet list", async () => {
  const app = await open("./App.tsx");
  await app.press("id:nav-inputs");
  await app.waitFor("text:Text fields");
  await app.type("id:demo-search", "Ma");
  // "Ma" keeps only Mars on the grid; the filtered-out planets unmount.
  await app.waitFor("text:Mars");
  await app.waitFor("text:Venus", { state: "gone" });
  expect(app.shows("text:Mars")).toBe(true);
  expect(app.shows("text:Mercury")).toBe(false);
  expect(app.shows("text:Venus")).toBe(false);
  // Clearing the query brings the whole list back.
  await app.clear("id:demo-search");
  await app.waitFor("text:Venus");
  expect(app.shows("text:Mercury")).toBe(true);
});

test("resizing to a wide viewport swaps the bottom bar for the rail", async () => {
  const app = await open("./App.tsx");
  // Narrow (390): bottom NavigationBar destinations, no rail.
  expect(app.shows("id:nav-home")).toBe(true);
  expect(app.shows("id:rail-home")).toBe(false);
  // ≥ 768: the NavigationRail replaces the bar and keeps working.
  await app.setViewport(1024, 800);
  await app.waitFor("id:rail-home");
  expect(app.shows("id:nav-home")).toBe(false);
  await app.press("id:rail-buttons");
  await app.waitFor("text:Common buttons");
  await app.press("id:rail-home");
  await app.waitFor("text:Material 3 Expressive");
  // Back to phone size: the bar returns and the rail is gone.
  await app.setViewport(390, 844);
  await app.waitFor("id:nav-home");
  expect(app.shows("id:rail-home")).toBe(false);
});

test("opening wide mounts the rail from the start", async () => {
  const app = await open("./App.tsx", { width: 1024, height: 800 });
  expect(app.shows("id:rail-home")).toBe(true);
  expect(app.shows("id:nav-home")).toBe(false);
  await app.press("id:rail-selection");
  await app.waitFor("text:Radio group");
  await app.press("id:back");
  await app.waitFor("text:Material 3 Expressive");
});
