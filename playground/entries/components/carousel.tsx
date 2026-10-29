/**
 * Carousel — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../../model";

export const entry: Entry = {
  id: "carousel",
  section: "components",
  group: "Containment",
  title: "Carousel",
  description: "Carousels show a collection of items that can be scrolled on and off the screen.",
  spec: "components/carousel",
  examples: [
    { id: "multi-browse", title: "Multi-browse", source: "spec" },
    { id: "uncontained", title: "Uncontained", source: "spec" },
    { id: "hero", title: "Hero", source: "spec" },
    { id: "multi-aspect", title: "Multi-aspect", source: "spec" },
    { id: "fading", title: "Fading", source: "spec" },
    { id: "with-show-all", title: 'With "show all"', source: "spec" },
  ],
};
