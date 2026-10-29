/**
 * Corner radius scale — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos. Shape is three entries here
 * (§2.4/B.2), not one: the corner radius scale, the shape library and shape
 * morph each get their own page.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "corner-radius-scale",
  section: "styles",
  group: "Shape",
  title: "Corner radius scale",
  description:
    "Corner radius tokens run from extra small to fully rounded and set the shape of every Material component.",
  spec: "styles/shape/corner-radius-scale",
  examples: [
    {
      id: "radius-scale",
      title: "Corner radius scale",
      description: "Extra small, small, medium, large, large increased, extra large, extra large increased, extra extra large and fully rounded.",
      source: "spec",
    },
  ],
};
