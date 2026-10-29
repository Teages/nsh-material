/**
 * Search — catalog entry (`docs/catalog-rebuild.md` §6 "Text inputs").
 * Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "search",
  section: "components",
  group: "Text inputs",
  title: "Search",
  description: "Search lets people enter a keyword or phrase to find relevant information.",
  spec: "components/search",
  examples: [
    { id: "search-bar", title: "Search bar", source: "catalog" },
    { id: "full-screen-search-view", title: "Full-screen search view", source: "catalog" },
    { id: "docked-search-view", title: "Docked search view", source: "catalog" },
  ],
};
