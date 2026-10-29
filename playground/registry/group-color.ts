/**
 * Group "Color" (Styles, first group — `docs/catalog-rebuild.md` §2.4/B.11).
 * A group module only imports its entry modules and lists them in display
 * order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as baselineScheme } from "../entries/baseline-scheme";
import { entry as colorRoles } from "../entries/color-roles";
import { entry as customBrandColor } from "../entries/custom-brand-color";
import { entry as dynamicColor } from "../entries/dynamic-color";

export const GROUP: CatalogGroup = {
  id: "color",
  section: "styles",
  title: "Color",
  entries: [colorRoles, baselineScheme, dynamicColor, customBrandColor],
};
