/**
 * Group "Shape" (Styles — `docs/catalog-rebuild.md` §2.4/B.11) — corner
 * radius scale, shape library and shape morph are three entries, not one.
 */

import type { CatalogGroup } from "../model";

import { entry as cornerRadiusScale } from "../entries/styles/corner-radius-scale";
import { entry as shapeLibrary } from "../entries/styles/shape-library";
import { entry as shapeMorph } from "../entries/styles/shape-morph";

export const GROUP: CatalogGroup = {
  id: "shape",
  section: "styles",
  title: "Shape",
  entries: [cornerRadiusScale, shapeLibrary, shapeMorph],
};
