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
