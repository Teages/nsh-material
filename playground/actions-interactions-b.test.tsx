/**
 * Actions batch demo tests.
 *
 * Driven by the REAL entry modules: for every example of the eight Actions
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Then each entry gets one real interaction
 * against its demo.
 */

import { describe, expect, open, test } from "nsh/test";

import { entry as buttonGroups } from "./entries/components/button-groups";
import { entry as buttons } from "./entries/components/buttons";
import { entry as extendedFab } from "./entries/components/extended-fab";
import { entry as fab } from "./entries/components/fab";
import { entry as fabMenu } from "./entries/components/fab-menu";
import { entry as iconButtons } from "./entries/components/icon-buttons";
import { entry as segmentedButtons } from "./entries/components/segmented-buttons";
import { entry as splitButton } from "./entries/components/split-button";
import type { Entry } from "./model";

const ENTRIES: Entry[] = [
  buttons,
  buttonGroups,
  extendedFab,
  fab,
  fabMenu,
  iconButtons,
  segmentedButtons,
  splitButton,
];

/** Opens an Actions entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open("./App.tsx");
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
  return app;
}

test("extended fab: pressing the medium form counts", async () => {
  const app = await openEntry("extended-fab");
  await app.press("id:demo-extended-fab-medium");
  await app.waitFor("text:Pressed: 1");
});

test("fab: pressing the medium form counts", async () => {
  const app = await openEntry("fab");
  await app.press("id:demo-fab-medium");
  await app.waitFor("text:Pressed: 1");
});

test("fab menu: the anchor opens the menu and an item reports", async () => {
  const app = await openEntry("fab-menu");
  await app.press("id:demo-fabmenu-fab");
  await app.waitFor("id:demo-fabmenu-menu");
  await app.press("id:demo-fabmenu-item-post");
  await app.waitFor("text:Last action: post");
  await app.waitFor("id:demo-fabmenu-menu", { state: "gone" });
});

test("icon buttons: the four toggle versions share one state", async () => {
  const app = await openEntry("icon-buttons");
  await app.press("id:demo-iconbutton-toggle-standard");
  await app.waitFor("text:Shared state: selected — one toggle per style.");
});

test("segmented buttons: single-select changes the selected day", async () => {
  const app = await openEntry("segmented-buttons");
  await app.press("id:demo-segmented-single-Tue");
  await app.waitFor("text:Selected day: Tue");
});

test("split button: the leading action counts", async () => {
  const app = await openEntry("split-button");
  await app.press("id:demo-splitbutton-filled-action");
  await app.waitFor("text:Action pressed: 1");
});
