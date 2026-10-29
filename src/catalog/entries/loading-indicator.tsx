/**
 * Loading indicator — catalog entry (`docs/catalog-rebuild.md` §6
 * "Communication"). Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "loading-indicator",
  section: "components",
  group: "Communication",
  title: "Loading indicator",
  description: "Loading indicators show the progress of a short wait.",
  spec: "components/loading-indicator",
  examples: [
    { id: "indeterminate", title: "Indeterminate", source: "catalog" },
    { id: "contained", title: "Contained", source: "catalog" },
    { id: "determinate", title: "Determinate", source: "catalog" },
    { id: "determinate-contained", title: "Determinate contained", source: "catalog" },
  ],
};
