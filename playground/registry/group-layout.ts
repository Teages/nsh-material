/**
 * Group "Layout" (Foundations — `docs/catalog-rebuild.md` §2.5/B.11).
 */

import type { CatalogGroup } from "../model";

import { entry as windowSizeClasses } from "../entries/foundations/window-size-classes";
import { entry as canonicalLayouts } from "../entries/foundations/canonical-layouts";
import { entry as navigationSuite } from "../entries/foundations/navigation-suite";

export const GROUP: CatalogGroup = {
  id: "layout",
  section: "foundations",
  title: "Layout",
  entries: [windowSizeClasses, canonicalLayouts, navigationSuite],
};
