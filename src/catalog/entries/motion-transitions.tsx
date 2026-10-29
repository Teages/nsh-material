/**
 * Motion transitions — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos: the shell already plays a
 * fade through on section changes, but the demo lands with the Styles
 * migration. §5 keeps "Forward and backward" unimplemented on both sides
 * until shared axis X exists.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "motion-transitions",
  section: "styles",
  group: "Motion",
  title: "Transitions",
  description:
    "Transition patterns connect screens and states so people keep their sense of place while they navigate.",
  spec: "styles/motion/transitions/transition-patterns",
  examples: [
    {
      id: "container-transform",
      title: "Container transform",
      description: "A container grows or shrinks between two states, keeping the content in view.",
      source: "spec",
    },
    {
      id: "forward-and-backward",
      title: "Forward and backward",
      description: "A shared axis X slide for moving into a detail and back out of it.",
      source: "spec",
    },
    {
      id: "lateral",
      title: "Lateral",
      description: "A shared axis slide between siblings at the same level.",
      source: "spec",
    },
    {
      id: "top-level",
      title: "Top level (fade through)",
      description: "A fade through for switching between top-level destinations.",
      source: "spec",
    },
    {
      id: "enter-and-exit",
      title: "Enter and exit",
      description: "An element enters or leaves the screen on its own.",
      source: "spec",
    },
    {
      id: "skeleton-loaders",
      title: "Skeleton loaders",
      description: "Placeholder shapes that stand in for content while it loads.",
      source: "spec",
    },
  ],
};
