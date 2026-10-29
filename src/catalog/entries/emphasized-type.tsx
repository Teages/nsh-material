/**
 * Emphasized type — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "emphasized-type",
  section: "styles",
  group: "Typography",
  title: "Emphasized type",
  description:
    "Emphasized type styles add weight and tighter spacing to highlight the moments that matter most.",
  spec: "styles/typography/overview",
  examples: [
    {
      id: "emphasized",
      title: "Emphasized type",
      description: "The 15 emphasized styles, meant to be used together with the baseline scale.",
      source: "spec",
    },
  ],
};
