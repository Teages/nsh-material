/**
 * Checkbox — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "checkbox",
  section: "components",
  group: "Selection",
  title: "Checkbox",
  description:
    "Checkboxes let people select one or more items from a list, or turn an item on or off.",
  spec: "components/checkbox",
  examples: [
    { id: "basic", title: "Basic", source: "catalog" },
    { id: "with-label", title: "With label", source: "catalog" },
    { id: "tri-state", title: "Tri-state", source: "catalog" },
    { id: "error", title: "Error", source: "catalog" },
    { id: "rounded-strokes", title: "Rounded strokes", source: "catalog" },
  ],
};
