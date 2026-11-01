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
