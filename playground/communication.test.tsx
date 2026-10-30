/**
 * Communication + Text inputs migration tests — driven by the real entry
 * modules, so the honesty check follows the registry checklists rather
 * than a copy of them.
 *
 * For every example: the section exists, and the example-level placeholder
 * is present exactly when the example has no `Demo`. The interaction pass
 * exercises one real control per entry that ships demos.
 */

import { expect, open, test } from "nsh/test";

import { computeStatus } from "./model";

import { entry as badges } from "./entries/components/badges";
import { entry as loadingIndicator } from "./entries/components/loading-indicator";
import { entry as progressIndicators } from "./entries/components/progress-indicators";
import { entry as pullToRefresh } from "./entries/components/pull-to-refresh";
import { entry as snackbar } from "./entries/components/snackbar";
import { entry as tooltips } from "./entries/components/tooltips";
import { entry as search } from "./entries/components/search";
import { entry as textFields } from "./entries/components/text-fields";

const ENTRIES = [
  badges,
  loadingIndicator,
  progressIndicators,
  pullToRefresh,
  snackbar,
  tooltips,
  search,
  textFields,
];

test("every example matches its demo/placeholder reality", async () => {
  const app = await open("./App.tsx");
  for (const entry of ENTRIES) {
    await app.press(`id:entry-${entry.id}`);
    await app.waitFor("id:detail-page");
    expect(app.shows(`id:detail-page`)).toBe(true);

    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
      const placeholder = `id:not-implemented-${entry.id}-${example.id}`;
      if (example.Demo) {
        expect(app.shows(placeholder)).toBe(false);
      } else {
        expect(app.shows(placeholder)).toBe(true);
      }
    }

    await app.press("id:back");
    await app.waitFor("id:index-page");
  }
});

test("pull to refresh: every example ships a real demo and the demo reacts", async () => {
  const app = await open("./App.tsx");
  await app.press("id:entry-pull-to-refresh");
  await app.waitFor("id:detail-page");
  // All four examples mount the real PullToRefresh — the entry reads
  // ready and no placeholder is rendered anywhere.
  expect(computeStatus(pullToRefresh)).toBe("ready");
  expect(pullToRefresh.examples.every((example) => example.Demo !== undefined)).toBe(true);
  for (const panel of ["demo-pull-basic", "demo-pull-indicator", "demo-pull-scale", "demo-pull-custom"]) {
    expect(app.shows(`id:${panel}`)).toBe(true);
  }
  for (const example of pullToRefresh.examples) {
    expect(app.shows(`id:not-implemented-${pullToRefresh.id}-${example.id}`)).toBe(false);
  }
  // Drive the basic demo's refresh control: the caption flips
  // "Refreshes: 0 · idle" → "Refreshes: 1 · refreshing" → "… · idle",
  // so the state change comes from the presses.
  expect(app.shows("text:Refreshes: 0 · idle")).toBe(true);
  await app.press("id:demo-pull-basic-trigger");
  await app.waitFor("text:Refreshes: 1 · refreshing");
  await app.press("id:demo-pull-basic-finish");
  await app.waitFor("text:Refreshes: 1 · idle");
});

test("each migrated entry reacts to a real interaction", async () => {
  const app = await open("./App.tsx");

  // Badges: clear and restore the count.
  await app.press("id:entry-badges");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-badge-toggle");
  await app.waitFor("text:No unread items");
  await app.press("id:back");
  await app.waitFor("id:index-page");

  // Loading indicator: hide and restore the morphing indicator.
  await app.press("id:entry-loading-indicator");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-loading-toggle");
  await app.waitFor("text:Indicator hidden");
  await app.press("id:back");
  await app.waitFor("id:index-page");

  // Progress: advance the determinate value.
  await app.press("id:entry-progress-indicators");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-progress-advance");
  await app.waitFor("text:Determinate · 60%");
  await app.press("id:back");
  await app.waitFor("id:index-page");

  // Snackbar: open the actioned pill and press its action.
  await app.press("id:entry-snackbar");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-snackbar-action-open");
  await app.waitFor("id:demo-snackbar-action");
  await app.press("id:demo-snackbar-action-action");
  await app.waitFor("text:Undone 1 times");
  await app.press("id:back");
  await app.waitFor("id:index-page");

  // Tooltips: the manual rich tooltip opens and closes from its button.
  await app.press("id:entry-tooltips");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-richtooltip-manual-toggle");
  await app.waitFor("text:Tooltip is open");
  await app.press("id:demo-richtooltip-manual-toggle");
  await app.waitFor("text:Tooltip is closed");
  await app.press("id:back");
  await app.waitFor("id:index-page");

  // Search: typing filters the list, and the focused view opens.
  await app.press("id:entry-search");
  await app.waitFor("id:detail-page");
  await app.type("id:demo-search-bar", "ve");
  await app.waitFor("text:1 of 4 planets · Tap a planet");
  await app.press("id:demo-searchview-full-open");
  await app.waitFor("id:demo-searchview-full");
  await app.press("id:back");
  await app.waitFor("id:index-page");

  // Text fields: typing reaches the controlled value and the error state.
  await app.press("id:entry-text-fields");
  await app.waitFor("id:detail-page");
  await app.type("id:demo-textfield-filled", "Ada");
  await app.waitFor("text:Typed: Ada");
  await app.type("id:demo-textfield-error-outlined", "bad");
  await app.waitFor("text:Error state active");
  await app.press("id:back");
  await app.waitFor("id:index-page");
});
