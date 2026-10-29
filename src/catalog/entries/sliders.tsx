/**
 * Sliders — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "sliders",
  section: "components",
  group: "Selection",
  title: "Sliders",
  description: "Sliders let users make selections from a range of values.",
  spec: "components/sliders",
  examples: [
    { id: "continuous", title: "Continuous", source: "catalog" },
    {
      id: "discrete",
      title: "Discrete",
      description: "Snaps to steps along the track.",
      source: "catalog",
    },
    { id: "custom-thumb", title: "Custom thumb", source: "catalog" },
    { id: "custom-track-and-thumb", title: "Custom track and thumb", source: "catalog" },
    {
      id: "track-icons",
      title: "Track icons",
      description: "An inset icon at each end of the track, or at the thumb.",
      source: "catalog",
    },
    { id: "centered", title: "Centered", source: "catalog" },
    { id: "range", title: "Range", source: "catalog" },
    { id: "range-with-steps", title: "Range with steps", source: "catalog" },
    {
      id: "vertical",
      title: "Vertical",
      description: "The slider standing on end.",
      source: "spec",
    },
    {
      id: "vertical-centered",
      title: "Vertical centered",
      description: "A vertical slider whose fill grows from the middle.",
      source: "spec",
    },
    { id: "sizes", title: "Sizes", description: "XS, S, M, L, XL.", source: "catalog" },
  ],
};
