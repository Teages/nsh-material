/**
 * Baseline scheme — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "baseline-scheme",
  section: "styles",
  group: "Color",
  title: "Baseline scheme",
  description:
    "The baseline scheme is the default static palette Material uses when a product supplies no colors of its own.",
  spec: "styles/color/static/baseline",
  examples: [
    {
      id: "palette",
      title: "Palette",
      description: "Every baseline color role token, in its light and dark scheme.",
      source: "spec",
    },
  ],
};
