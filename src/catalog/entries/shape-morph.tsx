/**
 * Shape morph — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "shape-morph",
  section: "styles",
  group: "Shape",
  title: "Shape morph",
  description:
    "Shape morph animates a component between two shapes to mark a state change or an action in progress.",
  spec: "styles/shape/shape-morph",
  examples: [
    {
      id: "morph",
      title: "Shape morph",
      description: "A component morphing between the corner radius scale and a library shape.",
      source: "spec",
    },
  ],
};
