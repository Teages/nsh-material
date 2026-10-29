/**
 * Icon buttons — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "icon-buttons",
  section: "components",
  group: "Actions",
  title: "Icon buttons",
  description: "Icon buttons help people take minor actions with one tap.",
  spec: "components/icon-buttons",
  examples: [
    { id: "standard", title: "Standard", source: "catalog" },
    { id: "filled", title: "Filled", source: "catalog" },
    { id: "tonal", title: "Tonal", source: "catalog" },
    { id: "outlined", title: "Outlined", source: "catalog" },
    {
      id: "toggle-versions",
      title: "Toggle versions",
      description: "One toggle per style: standard, filled, tonal and outlined.",
      source: "catalog",
    },
    { id: "tinted", title: "Tinted", source: "catalog" },
    { id: "widths", title: "Widths", description: "Narrow, uniform and wide.", source: "catalog" },
    { id: "sizes", title: "Sizes", description: "XS, S, M, L, XL.", source: "catalog" },
    { id: "animated-shape", title: "Animated shape", source: "catalog" },
  ],
};
