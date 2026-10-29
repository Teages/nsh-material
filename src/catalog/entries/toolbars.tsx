/**
 * Toolbars — catalog entry (`docs/catalog-rebuild.md` §2.3/§6
 * "Navigation").
 *
 * The expressive variants are the floating toolbar and the docked toolbar;
 * the catalog's bottom app bar is the docked variant (§2.3, §2.6) and its
 * rows are the ones §6 marks as missing.
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "toolbars",
  section: "components",
  group: "Navigation",
  title: "Toolbars",
  description: "Toolbars display frequently used actions relevant to the current page.",
  spec: "components/toolbars",
  examples: [
    {
      id: "floating-horizontal",
      title: "Floating horizontal",
      description: "A pill of actions that is expandable, overflowing, or scrollable.",
      source: "catalog",
    },
    {
      id: "floating-vertical",
      title: "Floating vertical",
      description:
        "The same action pill turned on its side, expandable, overflowing, or scrollable.",
      source: "catalog",
    },
    {
      id: "floating-with-fab",
      title: "Floating with FAB",
      description: "A floating toolbar paired with a FAB.",
      source: "catalog",
    },
    {
      id: "floating-centered-with-fab",
      title: "Floating centered with FAB",
      description: "A floating toolbar centered above the FAB.",
      source: "catalog",
    },
    { id: "docked-simple", title: "Docked simple", source: "spec" },
    { id: "docked-with-fab", title: "Docked with FAB", source: "spec" },
    { id: "docked-overflow", title: "Docked overflow", source: "spec" },
    { id: "docked-exit-always", title: "Docked exit-always", source: "spec" },
    {
      id: "docked-arrangements",
      title: "Docked arrangements",
      description: "Actions arranged left, centered, or split around the FAB.",
      source: "spec",
    },
    {
      id: "docked-vibrant",
      title: "Docked vibrant",
      description: "The vibrant color style, for greater emphasis.",
      source: "spec",
    },
  ],
};
