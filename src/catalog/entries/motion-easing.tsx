/**
 * Motion easing and duration — catalog entry (`docs/catalog-rebuild.md`
 * §6 "Styles"). P2 keeps the complete checklist with no demos.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "motion-easing",
  section: "styles",
  group: "Motion",
  title: "Easing and duration",
  description:
    "Easing curves and duration tokens time a transition, and the legacy system still drives transitions in Material 3.",
  spec: "styles/motion/easing-and-duration/tokens-specs",
  examples: [
    {
      id: "emphasized-set",
      title: "Emphasized set",
      description: "The curve set that captures the expressive style of Material 3.",
      source: "spec",
    },
    {
      id: "standard-set",
      title: "Standard set",
      description: "The curve set for small, utility movements inside a screen.",
      source: "spec",
    },
    {
      id: "suggested-pairs",
      title: "Suggested pairs",
      description: "Recommended easing and duration combinations for common changes.",
      source: "spec",
    },
    {
      id: "duration-tokens",
      title: "Duration tokens",
      description: "Short, medium, long and extra long durations, and their effect variants.",
      source: "spec",
    },
  ],
};
