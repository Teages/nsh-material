/**
 * Group "Actions" (Components, first group — `docs/catalog-rebuild.md`
 * §2.3/B.11). A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as buttonGroups } from "../entries/components/button-groups";
import { entry as buttons } from "../entries/components/buttons";
import { entry as extendedFab } from "../entries/components/extended-fab";
import { entry as fab } from "../entries/components/fab";
import { entry as fabMenu } from "../entries/components/fab-menu";
import { entry as iconButtons } from "../entries/components/icon-buttons";
import { entry as segmentedButtons } from "../entries/components/segmented-buttons";
import { entry as splitButton } from "../entries/components/split-button";

export const GROUP: CatalogGroup = {
  id: "actions",
  section: "components",
  title: "Actions",
  entries: [buttons, buttonGroups, extendedFab, fab, fabMenu, iconButtons, segmentedButtons, splitButton],
};
