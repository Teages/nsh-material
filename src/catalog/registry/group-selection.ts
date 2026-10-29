/**
 * Group "Selection" (Components — `docs/catalog-rebuild.md` §2.3/B.11).
 * A group module only imports its entry modules and lists them in display
 * order: adding an entry touches exactly one file.
 */

import type { CatalogGroup } from "../model";

import { entry as checkbox } from "../entries/checkbox";
import { entry as chips } from "../entries/chips";
import { entry as datePickers } from "../entries/date-pickers";
import { entry as menus } from "../entries/menus";
import { entry as radioButton } from "../entries/radio-button";
import { entry as scrollField } from "../entries/scroll-field";
import { entry as sliders } from "../entries/sliders";
import { entry as switchEntry } from "../entries/switch";
import { entry as timePickers } from "../entries/time-pickers";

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
