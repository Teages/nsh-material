/**
 * The Carousel's component tokens (md.comp.carousel-item.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("surface")` → `sys.color.surface`, resolved in the scope that
 * reads the carousel). The measurement tables, the elevation rows and the
 * behavior/layout notes stay in ./tokens/carousel.json; the color tables are
 * not in the JSON any more.
 *
 * ## Where the rows come from
 *
 * Transcribed from MD3 carousel component tokens (hub
 * `components/carousel/specs.md` snapshot 2026-05-18, cross-checked against
 * androidx material3 `carousel/Carousel.kt` + `tokens/CarouselItemTokens.kt`).
 * The hub wins on conflicts; the deltas recorded in the old JSON's color
 * columns are kept here:
 *
 * - **container**: `surface`; the item rests at elevation level0 (the
 *   elevation rows are non-color and stay in the JSON).
 * - **content**: `onSurface` — the hub's
 *   `(hover|focus|pressed).state-layer.color` is `on-surface`, the one
 *   constant state-layer color in the set; androidx agrees.
 * - **state-layer opacities**: read through ./theme's `STATE_LAYER_OPACITY`
 *   (`sys.state.{hover,focus,pressed}.state-layer-opacity` = 0.08 / 0.1 /
 *   0.1), never duplicated here — the JSON records the same note.
 * - **with-outline**: `outline` at 1dp. The default (no-outline) item draws
 *   no border; the outlined variant's rows are kept as the `withOutline`
 *   token group for a later `outline` option. The hub publishes the outline
 *   rows only under its optional with-outline set; androidx has no
 *   with-outline set, so the hub rows are applied where the default set is
 *   silent.
 * - **disabled**: container `surface` @0.38. The API has no disabled prop
 *   (items stay actionable, as in androidx's CarouselState); the rows are
 *   transcribed for a later disabled option, not painted.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.carousel.container
 *   md.comp.carousel.content
 *   md.comp.carousel.withOutline.{outline,width}
 *   md.comp.carousel.disabled.{container,containerOpacity}
 */

import { defineComponentTokens } from "../../foundation/component-tokens";
import type { ComponentTokenTree } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** `md.comp.carousel-item.*` — the Carousel item's token definitions. */
export const CAROUSEL_TOKENS = defineComponentTokens("carousel", {
  // md.comp.carousel-item.container.color = surface (elevation level0 stays
  // in the JSON).
  container: color("surface"),
  // (hover|focus|pressed).state-layer.color = on-surface.
  content: color("onSurface"),
  // The optional outlined item: with-outline.outline.color = outline at 1dp.
  withOutline: {
    outline: color("outline"),
    width: 1,
  },
  // disabled.container.color = surface @0.38 — no disabled prop exists yet;
  // transcribed, not painted.
  disabled: {
    container: color("surface"),
    containerOpacity: 0.38,
  },
});

/** The Carousel token tree's type (what ./carousel's color resolver reads). */
export type CarouselTokenTree = ComponentTokenTree<typeof CAROUSEL_TOKENS.def>;
