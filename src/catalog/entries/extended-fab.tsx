/**
 * Extended FAB — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "extended-fab",
  section: "components",
  group: "Actions",
  title: "Extended FAB",
  description: "Extended FABs carry the most important action of a screen and add a label.",
  spec: "components/extended-fab",
  examples: [
    { id: "small", title: "Small", source: "catalog" },
    { id: "medium", title: "Medium", source: "catalog" },
    { id: "large", title: "Large", source: "catalog" },
    { id: "text-only", title: "Text only", source: "catalog" },
    { id: "animated-expand-collapse", title: "Animated expand/collapse", source: "catalog" },
  ],
};
