/**
 * Buttons — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * P1 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "buttons",
  section: "components",
  group: "Actions",
  title: "Buttons",
  description: "Buttons prompt most actions in a UI, with an optional leading icon.",
  spec: "components/buttons",
  examples: [
    { id: "filled", title: "Filled", source: "catalog" },
    { id: "elevated", title: "Elevated", source: "catalog" },
    { id: "tonal", title: "Tonal", source: "catalog" },
    { id: "outlined", title: "Outlined", source: "catalog" },
    { id: "text", title: "Text", source: "catalog" },
    { id: "square-shape", title: "Square shape", source: "catalog" },
    {
      id: "animated-shape",
      title: "Animated shape",
      description: "The button morphs its corners while pressed.",
      source: "catalog",
    },
    { id: "sizes", title: "Sizes", description: "XS, S, M, L, XL.", source: "catalog" },
    { id: "with-icon", title: "With icon", source: "catalog" },
    {
      id: "toggle-buttons",
      title: "Toggle buttons",
      description: "Filled, elevated, tonal and outlined toggle buttons, with icon versions, at every size.",
      source: "catalog",
    },
  ],
};
