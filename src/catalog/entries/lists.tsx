/**
 * Lists — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "lists",
  section: "components",
  group: "Containment",
  title: "Lists",
  description: "Lists are continuous, vertical indexes of text or images.",
  spec: "components/lists",
  examples: [
    { id: "one-line", title: "One-line", source: "catalog" },
    { id: "two-line", title: "Two-line", source: "catalog" },
    { id: "three-line", title: "Three-line", source: "catalog" },
    { id: "clickable", title: "Clickable", source: "catalog" },
    { id: "clickable-with-child-action", title: "Clickable with child action", source: "catalog" },
    { id: "single-selection", title: "Single selection", source: "catalog" },
    { id: "multi-selection", title: "Multi selection", source: "catalog" },
    { id: "segmented", title: "Segmented", source: "spec" },
    { id: "segmented-with-expansion", title: "Segmented with expansion", source: "spec" },
    { id: "long-press-mode-change", title: "Long-press mode change", source: "spec" },
    { id: "swipe-to-dismiss", title: "Swipe to dismiss", source: "spec" },
  ],
};
