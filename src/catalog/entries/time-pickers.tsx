/**
 * Time pickers — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "time-pickers",
  section: "components",
  group: "Selection",
  title: "Time pickers",
  description: "Time pickers let people select and set a time of day.",
  spec: "components/time-pickers",
  examples: [
    {
      id: "dial",
      title: "Dial",
      description: "The dial face, where the hour and minute are picked by hand.",
      source: "spec",
    },
    { id: "input", title: "Input", source: "catalog" },
    {
      id: "switchable",
      title: "Switchable",
      description: "One picker that toggles between the dial and the input.",
      source: "catalog",
    },
    {
      id: "vibrant",
      title: "Vibrant",
      description: "The vibrant color style applied to the dial.",
      source: "spec",
    },
    {
      id: "vibrant-input",
      title: "Vibrant input",
      description: "The vibrant color style applied to the input.",
      source: "spec",
    },
    {
      id: "vibrant-switchable",
      title: "Vibrant switchable",
      description: "The vibrant color style, switching between dial and input.",
      source: "spec",
    },
    {
      id: "vibrant-scroll",
      title: "Vibrant scroll",
      description: "The vibrant color style on a scrolling field.",
      source: "spec",
    },
    {
      id: "uncontained",
      title: "Uncontained",
      description: "A picker without its container fill or surface.",
      source: "spec",
    },
  ],
};
