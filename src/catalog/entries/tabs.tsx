/**
 * Tabs — catalog entry (`docs/catalog-rebuild.md` §6 "Navigation").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "tabs",
  section: "components",
  group: "Navigation",
  title: "Tabs",
  description: "Tabs organize content across different screens and views.",
  spec: "components/tabs",
  examples: [
    { id: "primary-text", title: "Primary text", source: "catalog" },
    { id: "primary-icon", title: "Primary icon", source: "catalog" },
    { id: "secondary-text", title: "Secondary text", source: "catalog" },
    { id: "secondary-icon", title: "Secondary icon", source: "catalog" },
    { id: "text-with-icon", title: "Text with icon", source: "catalog" },
    { id: "leading-icon", title: "Leading icon", source: "catalog" },
    { id: "scrollable-primary", title: "Scrollable primary", source: "catalog" },
    { id: "scrollable-secondary", title: "Scrollable secondary", source: "catalog" },
    {
      id: "custom-indicator",
      title: "Custom indicator",
      description: "A custom indicator shape or color in place of the default one.",
      source: "spec",
    },
  ],
};
