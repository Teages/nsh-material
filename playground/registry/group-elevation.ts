/**
 * Group "Elevation" (Styles — `docs/catalog-rebuild.md` §2.4/B.11).
 * The catalog's `Surface` demo lives inside this group's only entry (§2.6).
 */

import type { CatalogGroup } from "../model";

import { entry as elevationLevels } from "../entries/styles/elevation-levels";

export const GROUP: CatalogGroup = {
  id: "elevation",
  section: "styles",
  title: "Elevation",
  entries: [elevationLevels],
};
