/**
 * Foundations batch tests (`docs/catalog-rebuild.md` §8.3/B.12) — driven by
 * the entry modules themselves, so the checklist is the real registry data.
 *
 * 1. every example panel renders, and the example-level placeholder is
 *    present exactly when the example has NO demo (the honesty check);
 * 2. the window size class readout follows a real viewport resize;
 * 3. each entry that has interactive demos gets a real interaction.
 */

import { expect, open, test } from "nsh/test";

import { computeStatus } from "./model";

import { entry as canonicalLayouts } from "./entries/foundations/canonical-layouts";
import { entry as navigationSuite } from "./entries/foundations/navigation-suite";
import { entry as states } from "./entries/foundations/states";
import { entry as windowSizeClasses } from "./entries/foundations/window-size-classes";

const ENTRIES = [windowSizeClasses, canonicalLayouts, navigationSuite, states];

/** Opens the Foundations index in the medium shell (rail + index page). */
async function openFoundations(width = 700, height = 800) {
  const app = await open("./App.tsx", { width, height });
  await app.press("id:rail-foundations");
  await app.waitFor("id:index-page");
  return app;
}

async function openEntry(
  app: Awaited<ReturnType<typeof open>>,
  id: string,
) {
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
}

async function backToIndex(app: Awaited<ReturnType<typeof open>>) {
  await app.press("id:back");
  await app.waitFor("id:index-page");
}

test("every foundations example renders a demo exactly when it has one", async () => {
  const app = await openFoundations();

  for (const entry of ENTRIES) {
    await openEntry(app, entry.id);

    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
      const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`);
      expect(placeholder).toBe(example.Demo === undefined);
    }

    await backToIndex(app);
  }

  // Navigation suite: the responsive-destinations demo is real — the page
  // is no longer a placeholder and the entry reads ready.
  await openEntry(app, navigationSuite.id);
  expect(computeStatus(navigationSuite)).toBe("ready");
  expect(app.shows("id:not-implemented-page")).toBe(false);
});

test("window size class readout follows viewport resizes", async () => {
  const app = await openFoundations(700, 800);
  await openEntry(app, "window-size-classes");

  await app.waitUntil(() => app.texts().includes("Class: Medium"));
  expect(app.texts()).toContain("700pt");

  await app.setViewport(1024, 800);
  await app.waitUntil(() => app.texts().includes("Class: Expanded"));
  expect(app.texts()).toContain("1024pt");

  await app.setViewport(500, 800);
  await app.waitUntil(() => app.texts().includes("Class: Compact"));
  expect(app.texts()).toContain("500pt");

  // Same content tree after the compact remount: the detail page stays open.
  expect(app.shows("id:example-window-size-classes-live-readout")).toBe(true);
});

test("canonical layouts: selecting a list row updates the detail pane", async () => {
  const app = await openFoundations();
  await openEntry(app, "canonical-layouts");

  await app.press("id:demo-canonical-item-sent");
  await app.waitFor("id:demo-canonical-detail-title");
  await app.waitUntil(() => app.texts().includes("Messages you sent, neatly filed."));

  await app.press("id:demo-canonical-supporting-action");
  await app.waitFor("text:Added 1 time");
});

test("canonical layouts feed reflows at the expanded breakpoint", async () => {
  const app = await openFoundations(1024, 800);
  await openEntry(app, "canonical-layouts");

  await app.waitUntil(() => app.texts().includes("Columns: 2"));
  expect(app.shows("id:demo-canonical-feed-column-1")).toBe(true);

  await app.setViewport(700, 800);
  await app.waitUntil(() => app.texts().includes("Columns: 1"));
  expect(app.shows("id:demo-canonical-feed-column-1")).toBe(false);
});

test("states: pressing the pressed-state demo counts presses", async () => {
  const app = await openFoundations();
  await openEntry(app, "states");

  await app.press("id:demo-state-pressed-button");
  await app.waitFor("text:Pressed 1 time — the button morphs toward its pressed corner.");

  await app.press("id:demo-state-hover-surface");
  await app.waitFor("text:Hover presses: 1");

  await app.press("id:demo-state-ripple-surface");
  await app.waitFor("text:Ripple presses: 1");
});
