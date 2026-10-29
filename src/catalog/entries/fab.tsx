/**
 * FAB — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "fab",
  section: "components",
  group: "Actions",
  title: "FAB",
  description: "FABs highlight the most common or important action on a screen.",
  spec: "components/floating-action-button",
  examples: [
    { id: "small", title: "Small", source: "catalog" },
    { id: "medium", title: "Medium (baseline)", source: "catalog" },
    { id: "large", title: "Large", source: "catalog" },
    { id: "animated", title: "Animated", source: "catalog" },
    {
      id: "color-variants",
      title: "Color variants",
      description: "Primary, secondary, tertiary and surface.",
      source: "catalog",
    },
  ],
};
