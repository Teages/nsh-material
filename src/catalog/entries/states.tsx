/**
 * States — catalog entry (`docs/catalog-rebuild.md` §6 "Foundations").
 * P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "states",
  section: "foundations",
  group: "Interaction",
  title: "States",
  description:
    "States are the visual feedback a component shows as people hover, focus, press and drag it.",
  spec: "foundations/interaction/states",
  examples: [
    {
      id: "hover",
      title: "Hover",
      description: "The state layer a pointer resting on a component adds.",
      source: "spec",
    },
    {
      id: "focus",
      title: "Focus",
      description: "The focus indicator for keyboard and switch-access interaction.",
      source: "spec",
    },
    {
      id: "pressed",
      title: "Pressed",
      description: "The ripple and state layer while a component is pressed.",
      source: "spec",
    },
    {
      id: "dragged",
      title: "Dragged",
      description: "The state layer while a component is being dragged.",
      source: "spec",
    },
    {
      id: "ripple",
      title: "Ripple",
      description: "The ink ripple that confirms a tap on a surface.",
      source: "spec",
    },
  ],
};
