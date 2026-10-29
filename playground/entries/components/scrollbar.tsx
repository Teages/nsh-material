/**
 * Scrollbar — catalog entry (`docs/catalog-rebuild.md` §2.3: catalog only;
 * §6 "Containment"). The m3 site has no page of its own for this topic, so
 * there is no spec path. Stub pass: the complete checklist, no demos yet.
 */

import type { Entry } from "../../model";

export const entry: Entry = {
  id: "scrollbar",
  section: "components",
  group: "Containment",
  title: "Scrollbar",
  description: "Scrollbars indicate the position and amount of content in a scrollable area.",
  spec: "",
  catalogOnly: true,
  examples: [{ id: "vertical", title: "Vertical", source: "catalog" }],
};
