/**
 * Tooltips — catalog entry (`docs/catalog-rebuild.md` §6 "Communication").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "tooltips",
  section: "components",
  group: "Communication",
  title: "Tooltips",
  description: "Tooltips display brief labels or messages about other elements.",
  spec: "components/tooltips",
  examples: [
    { id: "plain", title: "Plain", source: "catalog" },
    { id: "plain-manual-invocation", title: "Plain manual invocation", source: "catalog" },
    {
      id: "plain-with-caret",
      title: "Plain with caret",
      description: "Caret positions: above, below, start and end.",
      source: "spec",
    },
    { id: "rich", title: "Rich", source: "catalog" },
    { id: "rich-manual-invocation", title: "Rich manual invocation", source: "catalog" },
    { id: "rich-with-caret", title: "Rich with caret", source: "spec" },
  ],
};
