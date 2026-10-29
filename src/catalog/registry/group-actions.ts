/**
 * Group "Actions" (Components, first group — `docs/catalog-rebuild.md`
 * §2.3/B.11). A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as buttonGroups } from "../entries/button-groups";
import { entry as buttons } from "../entries/buttons";
import { entry as extendedFab } from "../entries/extended-fab";
import { entry as fab } from "../entries/fab";
import { entry as fabMenu } from "../entries/fab-menu";
import { entry as iconButtons } from "../entries/icon-buttons";
import { entry as segmentedButtons } from "../entries/segmented-buttons";
import { entry as splitButton } from "../entries/split-button";

export const GROUP: CatalogGroup = {
  id: "actions",
  section: "components",
  title: "Actions",
  entries: [buttons, buttonGroups, extendedFab, fab, fabMenu, iconButtons, segmentedButtons, splitButton],
};
