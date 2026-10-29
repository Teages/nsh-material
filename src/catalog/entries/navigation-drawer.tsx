/**
 * Navigation drawer — catalog entry (`docs/catalog-rebuild.md` §6
 * "Navigation").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "navigation-drawer",
  section: "components",
  group: "Navigation",
  title: "Navigation drawer",
  description: "Navigation drawers let people switch between UI views on larger devices.",
  spec: "components/navigation-drawer",
  examples: [
    { id: "modal", title: "Modal", source: "catalog" },
    { id: "standard", title: "Standard (permanent)", source: "catalog" },
    { id: "dismissible", title: "Dismissible", source: "catalog" },
  ],
};
