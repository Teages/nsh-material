/**
 * Radio button — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "radio-button",
  section: "components",
  group: "Selection",
  title: "Radio button",
  description: "Radio buttons let people select one option from a set of options.",
  spec: "components/radio-button",
  examples: [
    { id: "single", title: "Single", source: "catalog" },
    { id: "radio-group", title: "Radio group", source: "catalog" },
  ],
};
