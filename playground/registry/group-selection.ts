/**
 * Group "Selection" (Components — `docs/catalog-rebuild.md` §2.3/B.11).
 * A group module only imports its entry modules and lists them in display
 * order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as checkbox } from "../entries/components/checkbox";
import { entry as chips } from "../entries/components/chips";
import { entry as datePickers } from "../entries/components/date-pickers";
import { entry as menus } from "../entries/components/menus";
import { entry as radioButton } from "../entries/components/radio-button";
import { entry as scrollField } from "../entries/components/scroll-field";
import { entry as sliders } from "../entries/components/sliders";
import { entry as switchEntry } from "../entries/components/switch";
import { entry as timePickers } from "../entries/components/time-pickers";

export const GROUP: CatalogGroup = {
  id: "selection",
  section: "components",
  title: "Selection",
  entries: [
    checkbox,
    chips,
    datePickers,
    menus,
    radioButton,
    scrollField,
    sliders,
    switchEntry,
    timePickers,
  ],
};
