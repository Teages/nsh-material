/**
 * Motion overview — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "motion-overview",
  section: "styles",
  group: "Motion",
  title: "Overview",
  description:
    "The motion physics system replaces easing curves with springs, so movement stays fluid and can be interrupted at any moment.",
  spec: "styles/motion/overview/how-it-works",
  examples: [
    {
      id: "spatial-springs",
      title: "Spatial springs",
      description: "Fast, default and slow springs for elements that move across the screen.",
      source: "spec",
    },
    {
      id: "effects-springs",
      title: "Effects springs",
      description: "Fast, default and slow springs for properties that change in place, like color.",
      source: "spec",
    },
    {
      id: "scheme-comparison",
      title: "Standard vs expressive scheme",
      description: "The standard and expressive spring schemes applied to the same motion.",
      source: "spec",
    },
  ],
};
