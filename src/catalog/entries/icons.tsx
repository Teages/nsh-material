/**
 * Icons — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "icons",
  section: "styles",
  group: "Icons",
  title: "Icons",
  description: "Icons are small symbols that identify actions, categories and states at a glance.",
  spec: "styles/icons/overview",
  examples: [
    {
      id: "icon-set",
      title: "Icon set",
      description: "The Material Symbols the library draws from.",
      source: "catalog",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "20, 24, 40 and 48 dp.",
      source: "spec",
    },
  ],
};
