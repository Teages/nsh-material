/**
 * Date pickers — catalog entry (`docs/catalog-rebuild.md` §2.3/§6
 * "Selection"). Covers the date input and the date range picker, which
 * §2.3 folds into this entry.
 *
 * P2 keeps the complete checklist with no demos: every example renders its
 * placeholder until the demo migration (P3) adds a `Demo` here.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "date-pickers",
  section: "components",
  group: "Selection",
  title: "Date pickers",
  description: "Date pickers let people select a date, or a range of dates.",
  spec: "components/date-pickers",
  examples: [
    { id: "docked", title: "Docked", source: "catalog" },
    { id: "modal-dialog", title: "Modal dialog", source: "catalog" },
    {
      id: "selectable-dates-constraint",
      title: "Selectable-dates constraint",
      description: "A calendar that limits which days can be picked.",
      source: "catalog",
    },
    {
      id: "date-input",
      title: "Date input",
      description: "The modal input variant, where a date is typed into text fields.",
      source: "spec",
    },
    { id: "date-range", title: "Date range", source: "catalog" },
  ],
};
