/**
 * Group "Interaction".
 */

import type { CatalogGroup } from "../model";

import { entry as states } from "../entries/foundations/states";

export const GROUP: CatalogGroup = {
  id: "interaction",
  section: "foundations",
  title: "Interaction",
  entries: [states],
};
