/**
 * Group "Communication" (Components, second group — `docs/catalog-rebuild.md`
 * §2.3/B.11). A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as badges } from "../entries/badges";
import { entry as loadingIndicator } from "../entries/loading-indicator";
import { entry as progressIndicators } from "../entries/progress-indicators";
import { entry as pullToRefresh } from "../entries/pull-to-refresh";
import { entry as snackbar } from "../entries/snackbar";
import { entry as tooltips } from "../entries/tooltips";

export const GROUP: CatalogGroup = {
  id: "communication",
  section: "components",
  title: "Communication",
  entries: [badges, loadingIndicator, progressIndicators, pullToRefresh, snackbar, tooltips],
};
