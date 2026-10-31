/**
 * Group "Text inputs". A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as search } from "../entries/components/search";
import { entry as textFields } from "../entries/components/text-fields";

export const GROUP: CatalogGroup = {
  id: "text-inputs",
  section: "components",
  title: "Text inputs",
  entries: [search, textFields],
};
