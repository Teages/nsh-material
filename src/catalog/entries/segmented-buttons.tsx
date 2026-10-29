/**
 * Segmented buttons — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos. The `note` is the m3
 * mirror's own deprecation notice (`segmented-buttons/overview.md`), shown
 * verbatim in spirit: Expressive replaced this component with the connected
 * button group. The entry stays in the catalog because the library still
 * ships the component.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "segmented-buttons",
  section: "components",
  group: "Actions",
  title: "Segmented buttons",
  description: "Segmented buttons help people select options, switch views, or sort elements.",
  spec: "components/segmented-buttons",
  note: "Segmented buttons are no longer recommended in the Material 3 expressive update. Use the connected button group instead, which has mostly the same functionality with an updated visual design.",
  examples: [
    { id: "single-select", title: "Single-select", source: "catalog" },
    { id: "multi-select", title: "Multi-select", source: "catalog" },
  ],
};
