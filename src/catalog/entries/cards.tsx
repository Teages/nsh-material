/**
 * Cards — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "cards",
  section: "components",
  group: "Containment",
  title: "Cards",
  description: "Cards display content and actions about a single subject.",
  spec: "components/cards",
  examples: [
    { id: "filled", title: "Filled", description: "Static and clickable.", source: "catalog" },
    { id: "elevated", title: "Elevated", description: "Static and clickable.", source: "catalog" },
    { id: "outlined", title: "Outlined", description: "Static and clickable.", source: "catalog" },
  ],
};
