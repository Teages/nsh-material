/**
 * Group "Containment" (Components, third group — `docs/catalog-rebuild.md`
 * §2.3/B.11). A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as bottomSheets } from "../entries/components/bottom-sheets";
import { entry as cards } from "../entries/components/cards";
import { entry as carousel } from "../entries/components/carousel";
import { entry as dialogs } from "../entries/components/dialogs";
import { entry as divider } from "../entries/components/divider";
import { entry as lists } from "../entries/components/lists";
import { entry as scrollbar } from "../entries/components/scrollbar";
import { entry as sideSheets } from "../entries/components/side-sheets";

export const GROUP: CatalogGroup = {
  id: "containment",
  section: "components",
  title: "Containment",
  entries: [bottomSheets, cards, carousel, dialogs, divider, lists, scrollbar, sideSheets],
};
