/**
 * Snackbar — catalog entry (`docs/catalog-rebuild.md` §6 "Communication").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "snackbar",
  section: "components",
  group: "Communication",
  title: "Snackbar",
  description: "Snackbars show short updates about app processes at the bottom of the screen.",
  spec: "components/snackbar",
  examples: [
    { id: "simple", title: "Simple", source: "catalog" },
    { id: "with-action", title: "With action", source: "catalog" },
    { id: "indefinite", title: "Indefinite", source: "catalog" },
    { id: "multi-line", title: "Multi-line", source: "catalog" },
    { id: "with-dismiss-action", title: "With dismiss action", source: "catalog" },
    { id: "custom", title: "Custom", source: "catalog" },
  ],
};
