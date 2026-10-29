/**
 * Button groups — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "button-groups",
  section: "components",
  group: "Actions",
  title: "Button groups",
  description: "Button groups organize buttons and add interactions between them.",
  spec: "components/button-groups",
  examples: [
    { id: "standard-group", title: "Standard group", source: "catalog" },
    { id: "custom-item", title: "Custom item", source: "catalog" },
    { id: "connected-single-select", title: "Connected single-select", source: "catalog" },
    { id: "connected-multi-select", title: "Connected multi-select", source: "catalog" },
    { id: "vertical-group", title: "Vertical group", source: "spec" },
  ],
};
