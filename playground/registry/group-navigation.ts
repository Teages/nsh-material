/**
 * Group "Navigation" (Components — `docs/catalog-rebuild.md` §2.3/B.11).
 * A group module only imports its entry modules and lists them in display
 * order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as appBars } from "../entries/components/app-bars";
import { entry as navigationBar } from "../entries/components/navigation-bar";
import { entry as navigationDrawer } from "../entries/components/navigation-drawer";
import { entry as navigationRail } from "../entries/components/navigation-rail";
import { entry as tabs } from "../entries/components/tabs";
import { entry as toolbars } from "../entries/components/toolbars";

export const GROUP: CatalogGroup = {
  id: "navigation",
  section: "components",
  title: "Navigation",
  entries: [appBars, navigationBar, navigationDrawer, navigationRail, tabs, toolbars],
};
