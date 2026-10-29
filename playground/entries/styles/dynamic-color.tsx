/**
 * Dynamic color — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * The library has no runtime scheme generation (no source-color extraction
 * or user-generated palette API), so both examples stay honest
 * example-level placeholders.
 */
import type { Entry } from "../../model";

export const entry: Entry = {
  id: "dynamic-color",
  section: "styles",
  group: "Color",
  title: "Dynamic color",
  description:
    "Dynamic color derives a scheme from a source color, such as a user's wallpaper or the content of an app.",
  spec: "styles/color/dynamic/choosing-a-source",
  examples: [
    {
      id: "content-based",
      title: "Content-based",
      description: "A scheme generated from a source color taken out of in-product content.",
      source: "spec",
    },
    {
      id: "user-generated",
      title: "User-generated",
      description: "A scheme generated from a color the person chose, such as a wallpaper.",
      source: "spec",
    },
  ],
};
