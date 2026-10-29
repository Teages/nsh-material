/**
 * Bottom sheets — catalog entry (`docs/catalog-rebuild.md` §6
 * "Containment"). Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "bottom-sheets",
  section: "components",
  group: "Containment",
  title: "Bottom sheets",
  description: "Bottom sheets show secondary content anchored to the bottom of the screen.",
  spec: "components/bottom-sheets",
  examples: [
    { id: "modal", title: "Modal", source: "catalog" },
    { id: "standard", title: "Standard", source: "catalog" },
    { id: "nested-scroll", title: "Nested scroll", source: "catalog" },
  ],
};
