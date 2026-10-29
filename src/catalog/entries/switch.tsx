/**
 * Switch — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "switch",
  section: "components",
  group: "Selection",
  title: "Switch",
  description: "Switches toggle the selection of an item on or off.",
  spec: "components/switch",
  examples: [
    { id: "basic", title: "Basic", source: "catalog" },
    {
      id: "with-thumb-icon",
      title: "With thumb icon",
      description: "An icon inside the thumb marks the on and off states.",
      source: "catalog",
    },
  ],
};
