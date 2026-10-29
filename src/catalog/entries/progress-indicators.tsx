/**
 * Progress indicators — catalog entry (`docs/catalog-rebuild.md` §6
 * "Communication"). Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "progress-indicators",
  section: "components",
  group: "Communication",
  title: "Progress indicators",
  description: "Progress indicators show the status of a process in real time.",
  spec: "components/progress-indicators",
  examples: [
    { id: "linear", title: "Linear", description: "Determinate and indeterminate.", source: "catalog" },
    { id: "linear-wavy", title: "Linear wavy", description: "Determinate and indeterminate.", source: "catalog" },
    { id: "circular", title: "Circular", description: "Determinate and indeterminate.", source: "catalog" },
    { id: "circular-wavy", title: "Circular wavy", description: "Determinate and indeterminate.", source: "catalog" },
  ],
};
