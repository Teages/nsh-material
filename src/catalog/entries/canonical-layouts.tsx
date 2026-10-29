/**
 * Canonical layouts — catalog entry (`docs/catalog-rebuild.md` §6
 * "Foundations"). P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "canonical-layouts",
  section: "foundations",
  group: "Layout",
  title: "Canonical layouts",
  description:
    "Canonical layouts adapt one content model to every window size, from a single pane to a list and a detail pane side by side.",
  spec: "foundations/layout/canonical-examples",
  examples: [
    {
      id: "list-detail",
      title: "List-detail",
      description: "A list and the selected item's detail shown side by side on wide windows.",
      source: "spec",
    },
    {
      id: "supporting-pane",
      title: "Supporting pane",
      description: "A main pane with a supporting pane for related actions or context.",
      source: "spec",
    },
    {
      id: "feed",
      title: "Feed",
      description: "A scrolling feed of cards that reflows into columns on wider windows.",
      source: "spec",
    },
  ],
};
