/**
 * Pull to refresh — catalog entry (`docs/catalog-rebuild.md` §2.3: catalog
 * only; §6 "Communication"). The m3 site has no page of its own for this
 * topic, so there is no spec path. Stub pass: the complete checklist, no
 * demos yet.
 */

import type { Entry } from "../../model";

export const entry: Entry = {
  id: "pull-to-refresh",
  section: "components",
  group: "Communication",
  title: "Pull to refresh",
  description: "Pull to refresh lets people reload content by dragging it down.",
  spec: "",
  catalogOnly: true,
  examples: [
    { id: "basic", title: "Basic", source: "catalog" },
    { id: "with-loading-indicator", title: "With loading indicator", source: "catalog" },
    { id: "scaling", title: "Scaling", source: "catalog" },
    { id: "custom-indicator", title: "Custom indicator", source: "catalog" },
  ],
};
