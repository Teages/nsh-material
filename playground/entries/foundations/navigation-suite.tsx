/**
 * Navigation suite — catalog entry (`docs/catalog-rebuild.md` §6
 * "Foundations"). Catalog-only: the mirror has no page for it; the scaffold
 * docs are the closest source. P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../../model";

export const entry: Entry = {
  id: "navigation-suite",
  section: "foundations",
  group: "Layout",
  title: "Navigation suite",
  description:
    "A navigation suite swaps between a navigation bar, a rail and a drawer as the window size changes.",
  spec: "foundations/layout/scaffold",
  catalogOnly: true,
  examples: [
    {
      id: "responsive-destinations",
      title: "Responsive destinations",
      description: "The same destinations shown as a bar, a rail or a drawer depending on window size.",
      source: "spec",
    },
  ],
};
