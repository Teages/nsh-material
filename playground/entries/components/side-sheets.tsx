/**
 * Side sheets — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../../model";

export const entry: Entry = {
  id: "side-sheets",
  section: "components",
  group: "Containment",
  title: "Side sheets",
  description: "Side sheets show secondary content anchored to the side of the screen.",
  spec: "components/side-sheets",
  examples: [
    { id: "standard", title: "Standard", source: "spec" },
    { id: "modal", title: "Modal", source: "spec" },
  ],
};
