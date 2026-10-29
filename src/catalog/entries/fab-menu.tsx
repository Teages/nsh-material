/**
 * FAB menu — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "fab-menu",
  section: "components",
  group: "Actions",
  title: "FAB menu",
  description: "The FAB menu opens from a FAB to show related actions.",
  spec: "components/fab-menu",
  examples: [{ id: "basic", title: "Basic", source: "catalog" }],
};
