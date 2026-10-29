/**
 * Navigation rail — catalog entry (`docs/catalog-rebuild.md` §6
 * "Navigation").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "navigation-rail",
  section: "components",
  group: "Navigation",
  title: "Navigation rail",
  description: "Navigation rails let people switch between UI views on mid-sized devices.",
  spec: "components/navigation-rail",
  examples: [
    { id: "collapsed", title: "Collapsed", source: "catalog" },
    { id: "expanded", title: "Expanded", source: "catalog" },
    { id: "modal", title: "Modal", source: "catalog" },
    { id: "dismissible-modal", title: "Dismissible modal", source: "catalog" },
    { id: "responsive", title: "Responsive", source: "catalog" },
    {
      id: "arrangements",
      title: "Arrangements",
      description: "Destinations aligned to the top, centered, or bottom.",
      source: "catalog",
    },
    { id: "horizontal", title: "Horizontal", source: "catalog" },
  ],
};
