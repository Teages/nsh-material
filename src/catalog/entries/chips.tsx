/**
 * Chips — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "chips",
  section: "components",
  group: "Selection",
  title: "Chips",
  description:
    "Chips help people enter information, make selections, filter content, or trigger actions.",
  spec: "components/chips",
  examples: [
    { id: "assist", title: "Assist", source: "catalog" },
    { id: "elevated-assist", title: "Elevated assist", source: "catalog" },
    { id: "filter", title: "Filter", source: "catalog" },
    { id: "elevated-filter", title: "Elevated filter", source: "catalog" },
    {
      id: "filter-with-icon",
      title: "Filter with leading or trailing icon",
      description: "The checkmark swapped for a leading icon, and a trailing icon after the label.",
      source: "catalog",
    },
    { id: "input", title: "Input", source: "catalog" },
    { id: "input-with-avatar", title: "Input with avatar", source: "catalog" },
    { id: "suggestion", title: "Suggestion", source: "catalog" },
    { id: "elevated-suggestion", title: "Elevated suggestion", source: "catalog" },
    { id: "corner-morphing", title: "Corner morphing", source: "catalog" },
    {
      id: "chip-group",
      title: "Chip group",
      description: "A single-line group, and a group that reflows onto more lines.",
      source: "catalog",
    },
  ],
};
