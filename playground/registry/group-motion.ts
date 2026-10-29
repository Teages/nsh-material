/**
 * Group "Motion" (Styles — `docs/catalog-rebuild.md` §2.4/B.11). Motion lives
 * under Styles, not under Foundations, and holds three pages.
 */

import type { CatalogGroup } from "../model";

import { entry as motionEasing } from "../entries/styles/motion-easing";
import { entry as motionOverview } from "../entries/styles/motion-overview";
import { entry as motionTransitions } from "../entries/styles/motion-transitions";

export const GROUP: CatalogGroup = {
  id: "motion",
  section: "styles",
  title: "Motion",
  entries: [motionOverview, motionEasing, motionTransitions],
};
