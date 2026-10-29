/**
 * Shape library — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "shape-library",
  section: "styles",
  group: "Shape",
  title: "Shape library",
  description:
    "The Material shape library adds 35 shapes to the corner radius scale for emphasis and decoration.",
  spec: "styles/shape/overview-principles",
  examples: [
    {
      id: "library",
      title: "Shape library",
      description: "The 35 Material shapes, from soft bursts and cookies to circles and squares.",
      source: "spec",
    },
  ],
};
