/**
 * Group "Communication" (Components, second group — `docs/catalog-rebuild.md`
 * §2.3/B.11). A group module only imports its entry modules and lists them
 * in display order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as badges } from "../entries/components/badges";
import { entry as loadingIndicator } from "../entries/components/loading-indicator";
import { entry as progressIndicators } from "../entries/components/progress-indicators";
import { entry as pullToRefresh } from "../entries/components/pull-to-refresh";
import { entry as snackbar } from "../entries/components/snackbar";
import { entry as tooltips } from "../entries/components/tooltips";

export const GROUP: CatalogGroup = {
  id: "communication",
  section: "components",
  title: "Communication",
  entries: [badges, loadingIndicator, progressIndicators, pullToRefresh, snackbar, tooltips],
};
