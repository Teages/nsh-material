/**
 * Custom brand color — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * The library ships one static baseline scheme in `theme.json` and exposes
 * no brand-color override, so the example stays an honest placeholder.
 */
import type { Entry } from "../../model";

export const entry: Entry = {
  id: "custom-brand-color",
  section: "styles",
  group: "Color",
  title: "Custom brand color",
  description:
    "A custom brand color replaces the baseline source color so a static scheme carries a product's own identity.",
  spec: "styles/color/static/custom-brand",
  examples: [
    {
      id: "custom-brand",
      title: "Custom brand",
      description: "A static scheme built from a brand color instead of the baseline color.",
      source: "spec",
    },
  ],
};
