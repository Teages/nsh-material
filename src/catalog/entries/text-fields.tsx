/**
 * Text fields — catalog entry (`docs/catalog-rebuild.md` §6 "Text inputs").
 *
 * The two variants come first, then the feature checklist that §6 lists
 * once for both styles ("both styles have: icons, placeholder, prefix and
 * suffix, supporting text, error, password, multi-line"): each feature is
 * its own example and the demo (P3) shows it in filled and outlined form.
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "text-fields",
  section: "components",
  group: "Text inputs",
  title: "Text fields",
  description: "Text fields let people enter text into a UI.",
  spec: "components/text-fields",
  examples: [
    { id: "filled", title: "Filled", source: "catalog" },
    { id: "outlined", title: "Outlined", source: "catalog" },
    { id: "icons", title: "Icons", source: "catalog" },
    { id: "placeholder", title: "Placeholder", source: "catalog" },
    { id: "prefix-and-suffix", title: "Prefix and suffix", source: "catalog" },
    { id: "supporting-text", title: "Supporting text", source: "catalog" },
    { id: "error", title: "Error", source: "catalog" },
    { id: "password", title: "Password", source: "catalog" },
    { id: "multi-line", title: "Multi-line (text area)", source: "catalog" },
    { id: "character-counter", title: "Character counter", source: "catalog" },
    { id: "connected-fields", title: "Connected fields", source: "spec" },
  ],
};
