/**
 * Carousel catalog test — the entry module itself is the checklist data
 * (computeStatus → "ready"), and every example is driven through the real
 * library component: presses, a horizontal scroll, the measured multi-aspect
 * widths, the centered hero's initial focal item, and the Show all page.
 *
 * EVIDENCE BOUNDARY: headless tests read text spans only; the carousels'
 * rendered frames, snap glide, parallax pixels and corner clipping are
 * visual. The measured geometry is exposed as text by the demo itself
 * (`demo-carousel-item-geometry-*`), and the pure keyline pins live in
 * tests/components/carousel/carousel.test.tsx.
 */

import { expect, open, test } from "nsh/test";

import { computeStatus } from "./model";
import { entry } from "./entries/components/carousel";

async function openCarouselPage() {
  const app = await open("./App.tsx");
  await app.press("id:entry-carousel");
  await app.waitFor("id:detail-page");
  return app;
}

test("the carousel entry is ready: every example has a real demo", async () => {
  expect(computeStatus(entry)).toBe("ready");
  expect(entry.examples).toHaveLength(6);
  for (const example of entry.examples) {
    expect(example.Demo !== undefined).toBe(true);
  }
  const app = await openCarouselPage();
  for (const example of entry.examples) {
    expect(app.shows(`id:example-carousel-${example.id}`)).toBe(true);
    expect(app.shows(`id:not-implemented-carousel-${example.id}`)).toBe(false);
  }
});

test("multi-browse: pressing an item selects and reports it; scrolling changes the selection", async () => {
  const app = await openCarouselPage();
  await app.waitFor("id:demo-carousel-multi-browse-scroll");
  expect(app.texts()).toContain("Selected: 1 of 8 · Last press: none");
  // Item 2 (fully visible next to the large item) selects and reports.
  await app.press("id:demo-carousel-multi-browse-item-1");
  await app.waitUntil(() =>
    app.texts().includes("Selected: 2 of 8 · Last press: Night market"),
  );
  // A real horizontal drag moves the focal item (the snap offsets are the
  // keyline positions; the headless engine settles at the drag offset).
  await app.scroll("id:demo-carousel-multi-browse-scroll", 240);
  await app.waitUntil(() =>
    app
      .texts()
      .some(
        (text) =>
          text.startsWith("Selected: ") &&
          text.endsWith("of 8 · Last press: Night market") &&
          !text.startsWith("Selected: 2 of 8"),
      ),
  );
  expect(
    app.texts().some((text) => text.endsWith("of 8 · Last press: Night market")),
  ).toBe(true);
});

test("uncontained and fading render distinct real carousels", async () => {
  const app = await openCarouselPage();
  await app.waitFor("id:demo-carousel-uncontained-scroll");
  await app.waitFor("id:demo-carousel-fading-scroll");
  expect(app.shows("id:demo-carousel-uncontained-item-0")).toBe(true);
  expect(app.shows("id:demo-carousel-fading-item-0")).toBe(true);
  // Both seven-item demos start on their first item, so the caption appears
  // twice before the press.
  expect(
    app.texts().filter((text) => text === "Selected: 1 of 7 · Last press: none"),
  ).toHaveLength(2);
  await app.press("id:demo-carousel-uncontained-item-1");
  await app.waitUntil(() =>
    app.texts().includes("Selected: 2 of 7 · Last press: Night market"),
  );
  // The fading demo did not follow: it is still on its own first item.
  expect(
    app.texts().filter((text) => text === "Selected: 1 of 7 · Last press: none"),
  ).toHaveLength(1);
});

test("hero: both official alignments mount; the centered variant starts on its large item", async () => {
  const app = await openCarouselPage();
  await app.waitFor("id:demo-carousel-hero-start-scroll");
  await app.waitFor("id:demo-carousel-hero-center-scroll");
  // The start-aligned hero selects item 1; the centered hero's focal (large)
  // item is item 2, so it starts selected there — the two captions differ.
  expect(app.texts()).toContain("Selected: 1 of 6 · Last press: none");
  expect(app.texts()).toContain("Selected: 2 of 6 · Last press: none");
  await app.press("id:demo-carousel-hero-center-item-0");
  await app.waitUntil(() =>
    app.texts().includes("Selected: 1 of 6 · Last press: Alpine lake"),
  );
});

test("multi-aspect: each item reports its aspect-derived measured width", async () => {
  const app = await openCarouselPage();
  await app.waitFor("id:demo-carousel-multi-aspect-scroll");
  // 170dp item height: 16:9 → 302, 9:16 → 96, 1:1 → 170, 3:4 → 128.
  expect(app.texts()).toContain("16:9 302×170");
  expect(app.texts()).toContain("9:16 96×170");
  expect(app.texts()).toContain("1:1 170×170");
  expect(app.texts()).toContain("3:4 128×170");
});

test('Show all: the button opens the dedicated all-items page, and Back closes it', async () => {
  const app = await openCarouselPage();
  await app.waitFor("id:demo-carousel-with-show-all-scroll");
  expect(app.shows("id:demo-carousel-with-show-all-show-all")).toBe(true);
  await app.press("id:demo-carousel-with-show-all-show-all");
  await app.waitFor("id:demo-carousel-with-show-all-show-all-page");
  expect(app.texts()).toContain("All 8 items");
  for (let index = 0; index < 8; index++) {
    expect(app.shows(`id:demo-carousel-with-show-all-show-all-item-${index}`)).toBe(true);
  }
  // The carousel itself is replaced by the page (not a sheet over it).
  expect(app.shows("id:demo-carousel-with-show-all-scroll")).toBe(false);
  await app.scroll("id:demo-carousel-with-show-all-show-all-scroll", 200);
  await app.press("id:demo-carousel-with-show-all-show-all-back");
  await app.waitFor("id:demo-carousel-with-show-all-scroll");
  expect(app.shows("id:demo-carousel-with-show-all-show-all-page")).toBe(false);
});
