/**
 * Divider — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "divider",
  section: "components",
  group: "Containment",
  title: "Divider",
  description: "Dividers are thin lines that group content in lists or other containers.",
  spec: "components/divider",
  examples: [
    { id: "horizontal-full-width", title: "Horizontal full-width", source: "catalog" },
    { id: "inset", title: "Inset", source: "catalog" },
    { id: "vertical", title: "Vertical", source: "catalog" },
  ],
};
