/**
 * Group "Navigation" (Components — `docs/catalog-rebuild.md` §2.3/B.11).
 * A group module only imports its entry modules and lists them in display
 * order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as appBars } from "../entries/app-bars";
import { entry as navigationBar } from "../entries/navigation-bar";
import { entry as navigationDrawer } from "../entries/navigation-drawer";
import { entry as navigationRail } from "../entries/navigation-rail";
import { entry as tabs } from "../entries/tabs";
import { entry as toolbars } from "../entries/toolbars";

export const GROUP: CatalogGroup = {
  id: "navigation",
  section: "components",
  title: "Navigation",
  entries: [appBars, navigationBar, navigationDrawer, navigationRail, tabs, toolbars],
};
