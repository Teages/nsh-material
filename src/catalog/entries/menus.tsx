/**
 * Menus — catalog entry (`docs/catalog-rebuild.md` §2.3/§6 "Selection").
 * The exposed dropdown rows come from the catalog's exposed dropdown (§2.6)
 * and are listed here, after the vertical menu rows, exactly as §6 orders
 * them.
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "menus",
  section: "components",
  group: "Selection",
  title: "Menus",
  description: "Menus display a list of choices on a temporary surface.",
  spec: "components/menus",
  examples: [
    { id: "basic", title: "Basic", source: "catalog" },
    { id: "grouped", title: "Grouped", source: "catalog" },
    {
      id: "cascading",
      title: "Cascading",
      description: "A menu item that opens a submenu.",
      source: "spec",
    },
    { id: "scrollable", title: "Scrollable", source: "catalog" },
    {
      id: "exposed-dropdown",
      title: "Exposed dropdown",
      description: "A text field that opens a menu of choices in place of typing.",
      source: "spec",
    },
    {
      id: "editable-exposed-dropdown",
      title: "Editable exposed dropdown",
      description: "A text field that accepts typing and also opens a menu of choices.",
      source: "spec",
    },
    {
      id: "multi-autocomplete",
      title: "Multi-autocomplete",
      description: "A field that suggests matches and collects several of them as chips.",
      source: "spec",
    },
  ],
};
