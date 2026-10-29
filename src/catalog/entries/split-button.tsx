/**
 * Split button — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "split-button",
  section: "components",
  group: "Actions",
  title: "Split button",
  description: "Split buttons open a menu of more options related to an action.",
  spec: "components/split-button",
  examples: [
    { id: "filled", title: "Filled", source: "catalog" },
    { id: "tonal", title: "Tonal", source: "catalog" },
    { id: "elevated", title: "Elevated", source: "catalog" },
    { id: "outlined", title: "Outlined", source: "catalog" },
    { id: "uncheckable-trailing", title: "Uncheckable trailing", source: "catalog" },
    { id: "dropdown-menu", title: "With dropdown menu", source: "catalog" },
    { id: "text-only", title: "Text only", source: "catalog" },
    { id: "icon-only", title: "Icon only", source: "catalog" },
    { id: "sizes", title: "Sizes", description: "XS, S, M, L, XL.", source: "catalog" },
  ],
};
