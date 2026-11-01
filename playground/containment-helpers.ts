/** Shared registry data and navigation helpers for the containment suites. */
import { open } from "nsh/test";

import { entry as bottomSheets } from "./entries/components/bottom-sheets";
import { entry as cards } from "./entries/components/cards";
import { entry as carousel } from "./entries/components/carousel";
import { entry as dialogs } from "./entries/components/dialogs";
import { entry as divider } from "./entries/components/divider";
import { entry as lists } from "./entries/components/lists";
import { entry as scrollbar } from "./entries/components/scrollbar";
import { entry as sideSheets } from "./entries/components/side-sheets";

export const ENTRIES = [
  bottomSheets,
  cards,
  carousel,
  dialogs,
  divider,
  lists,
  scrollbar,
  sideSheets,
];

export async function openEntry(app: Awaited<ReturnType<typeof open>>, id: string) {
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
}

export async function backToIndex(app: Awaited<ReturnType<typeof open>>) {
  await app.press("id:back");
  await app.waitFor("id:index-page");
}
