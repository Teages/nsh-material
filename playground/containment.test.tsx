/**
 * Containment batch tests (`docs/catalog-rebuild.md` §8.3/B.12) — driven by
 * the entry modules themselves, so the checklist is the real registry data.
 *
 * 1. every example panel renders, and the example-level placeholder is
 *    present exactly when the example has NO demo (the honesty check);
 * 2. each entry that has interactive demos gets a real interaction.
 */

import { expect, open, test } from "nsh/test";

import { entry as bottomSheets } from "./entries/components/bottom-sheets";
import { entry as cards } from "./entries/components/cards";
import { entry as carousel } from "./entries/components/carousel";
import { entry as dialogs } from "./entries/components/dialogs";
import { entry as divider } from "./entries/components/divider";
import { entry as lists } from "./entries/components/lists";
import { entry as scrollbar } from "./entries/components/scrollbar";
import { entry as sideSheets } from "./entries/components/side-sheets";

const ENTRIES = [
  bottomSheets,
  cards,
  carousel,
  dialogs,
  divider,
  lists,
  scrollbar,
  sideSheets,
];

async function openEntry(app: Awaited<ReturnType<typeof open>>, id: string) {
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
}

async function backToIndex(app: Awaited<ReturnType<typeof open>>) {
  await app.press("id:back");
  await app.waitFor("id:index-page");
}

test("every containment example renders a demo exactly when it has one", async () => {
  const app = await open("./App.tsx");

  for (const entry of ENTRIES) {
    await openEntry(app, entry.id);

    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
      const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`);
      expect(placeholder).toBe(example.Demo === undefined);
    }

    await backToIndex(app);
  }
});

test("the interactive containment demos respond to presses", async () => {
  const app = await open("./App.tsx");

  // Bottom sheets: open the modal sheet and choose a row.
  await openEntry(app, "bottom-sheets");
  await app.press("id:demo-sheet-modal-open");
  await app.waitFor("id:demo-sheet-modal");
  await app.press("id:demo-sheet-modal-share");
  await app.waitFor("text:Shared");
  await backToIndex(app);

  // Cards: the clickable filled card counts presses.
  await openEntry(app, "cards");
  await app.press("id:demo-card-filled-clickable");
  await app.waitFor("text:Pressed 1 time");
  await backToIndex(app);

  // Dialogs: open the basic dialog and confirm.
  await openEntry(app, "dialogs");
  await app.press("id:demo-dialog-basic-open");
  await app.waitFor("id:demo-dialog-basic");
  await app.press("id:demo-dialog-basic-confirm");
  await app.waitFor("text:Item deleted");
  await app.waitFor("id:demo-dialog-basic", { state: "gone" });
  // Custom content: the form field accepts typing and reports it on save.
  await app.press("id:demo-dialog-custom-open");
  await app.waitFor("id:demo-dialog-custom-field");
  await app.type("id:demo-dialog-custom-field", "Ada");
  await app.press("id:demo-dialog-custom-confirm");
  await app.waitFor("text:Saved “Ada”");
  await backToIndex(app);

  // Divider: no interactive part — the two horizontal rules are present.
  await openEntry(app, "divider");
  expect(app.shows("id:demo-divider-full")).toBe(true);
  expect(app.shows("id:demo-divider-inset-start")).toBe(true);
  expect(app.shows("id:demo-divider-inset-both")).toBe(true);
  await backToIndex(app);

  // Lists: the row press, the child action, and multi-selection.
  await openEntry(app, "lists");
  await app.press("id:demo-list-clickable-mail");
  await app.waitFor("text:Last pressed: Welcome aboard");
  await app.press("id:demo-list-child-action");
  await app.waitFor("text:Action pressed 1 times");
  await app.press("id:demo-list-child-row");
  await app.waitFor("text:Row pressed 1 times");
  await app.press("id:demo-list-multi-archive");
  await app.waitFor("id:demo-list-multi-status");
  await app.press("id:demo-list-single-archive");
  await app.waitFor("text:Selected: archive");
  await backToIndex(app);
});
