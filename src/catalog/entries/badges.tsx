/**
 * Badges — catalog entry (`docs/catalog-rebuild.md` §6 "Communication").
 *
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "badges",
  section: "components",
  group: "Communication",
  title: "Badges",
  description: "Badges show notifications, counts, or status information on navigation items and icons.",
  spec: "components/badges",
  examples: [
    { id: "small-dot", title: "Small dot", source: "catalog" },
    { id: "large-with-count", title: "Large with count", source: "catalog" },
    { id: "max-count-overflow", title: "Max count overflow", source: "catalog" },
    { id: "on-navigation-item", title: "On navigation item", source: "catalog" },
  ],
};
