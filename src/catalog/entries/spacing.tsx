/**
 * Spacing — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos. `nsh.json` declares radius
 * and font size scales but no spacing scale, so this library has no spacing
 * tokens to show yet — the example stays "Not implemented".
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "spacing",
  section: "styles",
  group: "Spacing",
  title: "Spacing",
  description:
    "Spacing is the distance around and between elements, measured on a scale built from an 8dp base unit.",
  spec: "styles/spacing/overview",
  examples: [
    {
      id: "tokens",
      title: "Spacing tokens",
      description: "The 8dp system spacing scale and its nested units; this library has no spacing tokens yet.",
      source: "spec",
    },
  ],
};
