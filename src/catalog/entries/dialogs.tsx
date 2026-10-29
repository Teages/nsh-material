/**
 * Dialogs — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "dialogs",
  section: "components",
  group: "Containment",
  title: "Dialogs",
  description: "Dialogs provide important prompts in a user flow.",
  spec: "components/dialogs",
  examples: [
    { id: "basic", title: "Basic", source: "catalog" },
    { id: "with-icon", title: "With icon", source: "catalog" },
    { id: "custom-content", title: "Custom content", source: "catalog" },
    { id: "full-screen", title: "Full-screen", source: "spec" },
  ],
};
