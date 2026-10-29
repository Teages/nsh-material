/**
 * Window size classes — catalog entry (`docs/catalog-rebuild.md` §6
 * "Foundations"). P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "window-size-classes",
  section: "foundations",
  group: "Layout",
  title: "Window size classes",
  description:
    "Window size classes are breakpoints that describe how much room an app has: compact, medium, expanded, large and extra-large.",
  spec: "foundations/layout/breakpoints",
  examples: [
    {
      id: "live-readout",
      title: "Live readout",
      description: "The class of the current window width, updated as the window resizes.",
      source: "spec",
    },
  ],
};
