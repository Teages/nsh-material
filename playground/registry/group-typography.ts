/**
 * Group "Typography" (Styles — `docs/catalog-rebuild.md` §2.4/B.11).
 */

import type { CatalogGroup } from "../model";

import { entry as emphasizedType } from "../entries/styles/emphasized-type";
import { entry as typeScale } from "../entries/styles/type-scale";

export const GROUP: CatalogGroup = {
  id: "typography",
  section: "styles",
  title: "Typography",
  entries: [typeScale, emphasizedType],
};
