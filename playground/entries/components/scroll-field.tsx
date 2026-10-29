/**
 * Scroll field — catalog entry (`docs/catalog-rebuild.md` §2.3/§6
 * "Selection").
 *
 * Catalog-only: m3.material.io has no page for this component (the wheel
 * form of the time picker lives in the AndroidX Material3 source, not in
 * the mirror), so `spec` is empty and the entry says so with
 * `catalogOnly`. `SpecRef` therefore has nothing to cite for it.
 *
 * This library has no scroll-field component (the wheel form of the time
 * picker is not implemented either), so every example keeps its honest
 * example-level placeholder.
 */

import type { Entry } from "../../model";

export const entry: Entry = {
  id: "scroll-field",
  section: "components",
  group: "Selection",
  title: "Scroll field",
  description: "Scroll fields let people pick a value from a scrolling list of options.",
  spec: "",
  catalogOnly: true,
  examples: [
    { id: "basic", title: "Basic", source: "catalog" },
    {
      id: "time",
      title: "Time",
      description: "Hour and minute fields, scrolled one item at a time.",
      source: "catalog",
    },
    {
      id: "unit",
      title: "Unit",
      description: "A value field paired with a field for its unit.",
      source: "catalog",
    },
  ],
};
