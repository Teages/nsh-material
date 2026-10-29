/**
 * Elevation levels — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos. The catalog's `Surface`
 * demo belongs to this entry, not to a page of its own (§2.6).
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "elevation-levels",
  section: "styles",
  group: "Elevation",
  title: "Elevation levels",
  description:
    "Elevation is the distance between two surfaces on the z-axis, expressed in levels 0 to 5.",
  spec: "styles/elevation/overview",
  examples: [
    {
      id: "levels",
      title: "Elevation levels",
      description: "Level 0 through level 5, from resting on the surface to raised above it.",
      source: "spec",
    },
    {
      id: "surface-tonal",
      title: "Surface tonal elevation",
      description: "Tonal surface colors that raise a surface without a shadow.",
      source: "catalog",
    },
  ],
};
