/**
 * Group "Containment" (Components, third group — `docs/catalog-rebuild.md`
 * §2.3/B.11). A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as bottomSheets } from "../entries/bottom-sheets";
import { entry as cards } from "../entries/cards";
import { entry as carousel } from "../entries/carousel";
import { entry as dialogs } from "../entries/dialogs";
import { entry as divider } from "../entries/divider";
import { entry as lists } from "../entries/lists";
import { entry as scrollbar } from "../entries/scrollbar";
import { entry as sideSheets } from "../entries/side-sheets";

export const GROUP: CatalogGroup = {
  id: "containment",
  section: "components",
  title: "Containment",
  entries: [bottomSheets, cards, carousel, dialogs, divider, lists, scrollbar, sideSheets],
};
