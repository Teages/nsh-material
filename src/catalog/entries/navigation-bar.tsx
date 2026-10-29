/**
 * Navigation bar — catalog entry (`docs/catalog-rebuild.md` §6
 * "Navigation").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "navigation-bar",
  section: "components",
  group: "Navigation",
  title: "Navigation bar",
  description: "Navigation bars let people switch between UI views on smaller devices.",
  spec: "components/navigation-bar",
  examples: [
    { id: "standard", title: "Standard", source: "catalog" },
    {
      id: "short",
      title: "Short",
      description: "The expressive short bar, with icons only.",
      source: "spec",
    },
    {
      id: "short-with-horizontal-items",
      title: "Short with horizontal items",
      description: "A short bar whose destinations sit side by side.",
      source: "spec",
    },
    { id: "with-badges", title: "With badges", source: "catalog" },
  ],
};
