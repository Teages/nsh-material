/**
 * App bars — catalog entry (`docs/catalog-rebuild.md` §2.3/§6 "Navigation").
 *
 * Only top app bars live here; page actions belong to `toolbars` (§2.3).
 * The checklist is the §6 "App bars" list, in order, and the page follows
 * the mirror's `components/app-bars` page (the baseline medium and large
 * bars are superseded by the flexible pair in the expressive update, which
 * is why the flexible pair is a spec row rather than a catalog one).
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "app-bars",
  section: "components",
  group: "Navigation",
  title: "App bars",
  description:
    "App bars are placed at the top of the screen to help people navigate through a product.",
  spec: "components/app-bars",
  examples: [
    { id: "small", title: "Small", source: "catalog" },
    { id: "small-with-subtitle", title: "Small with subtitle", source: "catalog" },
    { id: "center-aligned", title: "Center-aligned", source: "catalog" },
    {
      id: "center-aligned-with-subtitle",
      title: "Center-aligned with subtitle",
      source: "catalog",
    },
    { id: "adaptive-actions", title: "Adaptive actions", source: "catalog" },
    { id: "pinned-on-scroll", title: "Pinned on scroll", source: "catalog" },
    { id: "enter-always", title: "Enter-always", source: "catalog" },
    { id: "medium-collapsing", title: "Medium collapsing", source: "catalog" },
    { id: "large-collapsing", title: "Large collapsing", source: "catalog" },
    {
      id: "medium-flexible",
      title: "Medium flexible",
      description: "The expressive medium app bar, which supports multi-line content.",
      source: "spec",
    },
    {
      id: "large-flexible",
      title: "Large flexible",
      description: "The expressive large app bar, which supports multi-line content.",
      source: "spec",
    },
    {
      id: "custom-two-rows",
      title: "Custom two rows",
      description: "A bar of controls, like a row of chips, sharing the top with the app bar.",
      source: "spec",
    },
  ],
};
