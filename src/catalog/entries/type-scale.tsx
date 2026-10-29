/**
 * Type scale — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos. `nsh.json` already declares
 * the 15 baseline sizes as `md-*` font sizes, so the demo can read them
 * directly in P4.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "type-scale",
  section: "styles",
  group: "Typography",
  title: "Type scale",
  description:
    "The type scale sets 15 baseline styles, from display large down to label small, that keep type consistent across a product.",
  spec: "styles/typography/type-scale-tokens",
  examples: [
    {
      id: "scale",
      title: "Type scale",
      description: "Display, headline, title, body and label roles, each in large, medium and small.",
      source: "spec",
    },
  ],
};
