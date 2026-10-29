/**
 * Color roles — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * P2 keeps the complete checklist with no demos; the specimens arrive in P4.
 * §6 asks for light and dark side by side, which the eventual demo lays out
 * inside each example.
 */

import type { Entry } from "../model";

export const entry: Entry = {
  id: "color-roles",
  section: "styles",
  group: "Color",
  title: "Color roles",
  description:
    "Color roles map a scheme's named colors to surfaces, text and interactive elements, and every role has a light and a dark value.",
  spec: "styles/color/roles",
  examples: [
    {
      id: "primary",
      title: "Primary",
      description: "Primary, on primary, primary container and on primary container.",
      source: "spec",
    },
    {
      id: "secondary",
      title: "Secondary",
      description: "Secondary, on secondary, secondary container and on secondary container.",
      source: "spec",
    },
    {
      id: "tertiary",
      title: "Tertiary",
      description: "Tertiary, on tertiary, tertiary container and on tertiary container.",
      source: "spec",
    },
    {
      id: "error",
      title: "Error",
      description: "Error, on error, error container and on error container.",
      source: "spec",
    },
    {
      id: "surface-containers",
      title: "Surface containers",
      description: "Surface and the five surface container levels, from lowest to highest.",
      source: "spec",
    },
    {
      id: "inverse",
      title: "Inverse",
      description: "Inverse surface, inverse on surface and inverse primary.",
      source: "spec",
    },
    {
      id: "outline",
      title: "Outline",
      description: "Outline and outline variant.",
      source: "spec",
    },
  ],
};
