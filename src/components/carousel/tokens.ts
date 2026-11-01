/**
 * The Carousel item's component tokens (the hub's `md.comp.carousel-item` set,
 * 27 rows) — namespace `comp.carouselItem.*`. The multi-word hub namespace is
 * camelCased the same way `outlinedSegmentedButton` / `primaryNavigationTab`
 * are; `CAROUSEL_TOKEN_NAME` is the registration key / override address.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surface`, resolved in the scope that reads the
 * carousel), every elevation leaf references
 * `md.sys.elevation.level0|level1`, the container shape is the hub's
 * `md.sys.shape.corner.extraLarge` row (a `CornerToken`, resolved through
 * `cornerRadius`), and every state-layer opacity references the sys
 * `state.<state>.stateLayerOpacity` row. The remaining leaves are the hub's
 * LENGTH / OPACITY / SHAPE values.
 *
 * ## Rows (the hub's table, multi-word ids camelCased)
 *
 *   container.{color,elevation,shape}
 *   withOutline.outline.{color,width}
 *   withOutline.<hover|focus|pressed>.outline.color
 *   withOutline.disabled.outline.{color,opacity}
 *   hover.container.elevation
 *   hover.stateLayer.{color,opacity}
 *   focus.indicator.{color,thickness,outline.offset}
 *   focus.container.elevation
 *   focus.stateLayer.{color,opacity}
 *   pressed.container.elevation
 *   pressed.stateLayer.{color,opacity}
 *   disabled.container.{elevation,opacity,color}
 *
 * (25 of the hub's 27 rows — the two rows NOT defined here are recorded in
 * ./tokens.json `notExposed`: `container.shadow-color` references
 * `md.sys.color.shadow` (now a real role, neutral tone 0; the item's shadow
 * follows the tinted md.sys.elevation row, but no separate per-item leaf is
 * exposed) and `container.surface-tint-layer.color` is the hub's own
 * DEPRECATED tint-layer row — neither is invented here.)
 *
 * The measurement tables (leading/trailing/vertical padding, item spacing,
 * small-item 40–56dp clamp, dynamic large/medium widths, the 9:16…16:9
 * multi-aspect band, the Show all 4dp padding) are NOT token rows and stay in
 * ./tokens.json. The item's 28dp corner is the `container.shape` TOKEN row
 * (`md.sys.shape.corner.extraLarge` = 28), so the JSON no longer duplicates a
 * numeric corner.
 *
 * ## Where the rows come from
 *
 * Transcribed from the hub `components/carousel/specs.md` snapshot
 * (2026-05-18, `md.comp.carousel-item`, 27 tokens). The pinned androidx
 * snapshot vendors `carousel/Carousel.kt` (the geometry constants) but NOT
 * `tokens/CarouselItemTokens.kt`, so the per-row androidx cross-check is
 * UNVERIFIED; the hub table is authoritative and the androidx geometry deltas
 * are recorded here and in ./tokens.json:
 *
 * - **container**: `surface` @ `md.sys.elevation.level0` @
 *   `md.sys.shape.corner.extraLarge` (28dp — the measurement tables' "Item
 *   corner radius | 28dp"); androidx agrees.
 * - **state layers**: each interaction row names `on-surface`; the hub's
 *   pressed row cites the FOCUS opacity (`md.sys.state.focus.state-layer-opacity`,
 *   numerically 0.1) — the PRESSED sys row is used, the same correction the
 *   checkbox / radio rebuilds applied. Every row keeps its own leaf so a theme
 *   can retune one state.
 * - **elevation**: rest / focus / pressed / disabled are level0; hover is
 *   level1 (the only moving elevation row).
 * - **with-outline**: the optional outlined item variant — `outline` at 1dp,
 *   `outline` on hover/pressed, `on-surface` on focus, `outline` @0.12 when
 *   disabled. Painted on the native outline channel for items the
 *   `outlinedItems` prop selects; the default item set still draws no outline.
 * - **disabled**: container `surface` @0.38 @ level0 — the ITEM-level disabled
 *   state the hub publishes (androidx's CarouselState has none, so the
 *   library's `disabledItems` predicate is the opt-in choice; no item is
 *   disabled by default).
 * - **focus indicator**: `secondary`, plus `thickness` / `outline.offset`
 *   referencing `md.sys.state.focus-indicator.*`. The pinned snapshots publish
 *   NO numeric thickness/offset, so those leaves resolve to the sys `null`
 *   defaults (a theme may assign them); a null read means no ring is drawn and
 *   the focus state layer remains the cue. No number is invented.
 *
 * ## Opt-in rows (painted only through the variant/state props)
 *
 *   withOutline.outline.{color,width}            `outlinedItems` on an item
 *   withOutline.<hover|focus|pressed>.outline.color   same, per interaction row
 *   withOutline.disabled.outline.{color,opacity}      same + `disabledItems`
 *   disabled.container.{color,elevation,opacity}  `disabledItems` on an item
 *
 * The default item (no `outlinedItems`, no `disabledItems`) paints neither:
 * it is the hub's default set, unchanged. Everything is read where its
 * channel lives: `container.color` on the
 * item's `backgroundColor`, `container.elevation` on its `boxShadow`,
 * `container.shape` through `cornerRadius`, the hover/focus `container.elevation`
 * on the item's `hoverStyle` / `focusStyle` `boxShadow`, the pressed elevation
 * on its `activeStyle`, `hover|focus.stateLayer.color` composed through
 * `blend(...)` into the matching state background, `pressed.stateLayer.color`
 * through `withAlpha(...)` into the ripple/ink, and
 * `focus.indicator.{color,thickness,outline.offset}` through the native
 * `outlineWidth` / `outlineColor` / `outlineOffset` channel.
 *
 * ## Leaf contracts
 *
 * `CarouselTokenContract` below (declared BEFORE the defaults) is the per-leaf
 * slot classification. `container.color`, the state-layer colors and the
 * disabled fill are `StaticColor`: they feed the pre-composited `blend(...)`
 * hover/focus layers, the `withAlpha(...)` ripple, and the transcribed
 * disabled projection. The with-outline colors and the disabled outline are
 * `StaticColor`: they paint the native static `outlineColor` slot (the same
 * channel as the focus indicator, which is `StaticColor` too).
 */

import type {
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
} from "../../foundation/material-theme";
import type { CornerToken, RoleName } from "../../foundation/theme";

/** The hub's namespace `md.comp.carousel-item`, camelCased. The registration
 * key IS the override address: `md.comp.carouselItem.*`. */
export const CAROUSEL_TOKEN_NAME = "carouselItem";

/** `container.{color,elevation,shape}` — the item frame's View slot. */
export interface CarouselContainerTokenContract {
  /** Static: also the base of the hover/focus `blend(...)` composites. */
  readonly color: StaticColor;
  readonly elevation: ElevationRow;
  /** `md.sys.shape.corner.*` — resolved by `cornerRadius`. */
  readonly shape: CornerToken;
}

/** One interaction row's state layer (`<state>.state-layer.*`). */
export interface CarouselStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor;
  /** The sys `state.<state>.state-layer-opacity` row. */
  readonly opacity: number;
}

/** One interaction row (`hover` / `pressed`): its container elevation and
 * state layer. */
export interface CarouselInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow };
  readonly stateLayer: CarouselStateLayerTokenContract;
}

/** The hub's `focus.indicator.*` rows. `null` thickness/offset = the pinned
 * sys rows publish no value → no ring is drawn. */
export interface CarouselFocusIndicatorTokenContract {
  readonly color: StaticColor;
  readonly thickness: number | null;
  readonly outline: { readonly offset: number | null };
}

/** The optional with-outline variant's rows (the hub nests them under
 * `with-outline.<state>.outline.*`). Every color feeds the native static
 * `outlineColor` slot, so all of them are `StaticColor` — the outline channel
 * cannot take an animated node (a theme override therefore takes a color
 * string, exactly like the focus indicator's). */
export interface CarouselWithOutlineTokenContract {
  readonly outline: { readonly color: StaticColor; readonly width: number };
  readonly hover: { readonly outline: { readonly color: StaticColor } };
  readonly focus: { readonly outline: { readonly color: StaticColor } };
  readonly pressed: { readonly outline: { readonly color: StaticColor } };
  readonly disabled: {
    /** Composed through `withAlpha` (`outline` @0.12) when painted. */
    readonly outline: { readonly color: StaticColor; readonly opacity: number };
  };
}

/** The disabled set (painted per item through the optional `disabledItems`
 * prop; the hub has no carousel-level disabled row). */
export interface CarouselDisabledTokenContract {
  /** Static: composed with `container.opacity` (transcribed projection). */
  readonly container: {
    readonly color: StaticColor;
    readonly elevation: ElevationRow;
    readonly opacity: number;
  };
}

/** `md.comp.carouselItem.*` — the Carousel item's PUBLIC value contract, the
 * single source for the component read, the resolver tree, the app's
 * `md.comp.carouselItem.*` and its overrides. Never derived from
 * `typeof CAROUSEL_TOKENS`. */
export interface CarouselTokenContract {
  readonly container: CarouselContainerTokenContract;
  readonly withOutline: CarouselWithOutlineTokenContract;
  readonly hover: CarouselInteractionTokenContract;
  readonly focus: CarouselInteractionTokenContract & {
    readonly indicator: CarouselFocusIndicatorTokenContract;
  };
  readonly pressed: CarouselInteractionTokenContract;
  readonly disabled: CarouselDisabledTokenContract;
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** The hub's disabled container opacity (0.38) and the with-outline disabled
 * opacity (0.12), kept as literals in exactly one place. */
const DISABLED_CONTAINER_OPACITY = 0.38;
const DISABLED_OUTLINE_OPACITY = 0.12;

/** `md.comp.carouselItem.*` — the Carousel item's token definitions, CHECKED
 * against the contract above. */
export const CAROUSEL_TOKENS: ComponentDefaults<CarouselTokenContract> = {
  // md.comp.carousel-item.container.{color,elevation,shape} = surface /
  // level0 / corner.extra-large (28dp).
  container: {
    color: colorRef("surface"),
    elevation: (md) => md.sys.elevation.level0,
    shape: "extraLarge",
  },
  // md.comp.carousel-item.with-outline.* — the optional outlined variant.
  withOutline: {
    outline: {
      color: colorRef("outline"),
      width: 1,
    },
    hover: { outline: { color: colorRef("outline") } },
    focus: { outline: { color: colorRef("onSurface") } },
    pressed: { outline: { color: colorRef("outline") } },
    disabled: {
      outline: { color: colorRef("outline"), opacity: DISABLED_OUTLINE_OPACITY },
    },
  },
  // (hover|focus|pressed).state-layer.color = on-surface; each opacity is the
  // matching sys row (pressed uses the PRESSED row, see the header).
  hover: {
    container: { elevation: (md) => md.sys.elevation.level1 },
    stateLayer: {
      color: colorRef("onSurface"),
      opacity: (md) => md.sys.state.hover.stateLayerOpacity,
    },
  },
  focus: {
    container: { elevation: (md) => md.sys.elevation.level0 },
    stateLayer: {
      color: colorRef("onSurface"),
      opacity: (md) => md.sys.state.focus.stateLayerOpacity,
    },
    indicator: {
      color: colorRef("secondary"),
      // The pinned snapshots publish no numeric thickness/offset: the sys rows
      // are addressable null defaults (a theme may assign them).
      thickness: (md) => md.sys.state.focusIndicator.thickness,
      outline: { offset: (md) => md.sys.state.focusIndicator.outerOffset },
    },
  },
  pressed: {
    container: { elevation: (md) => md.sys.elevation.level0 },
    stateLayer: {
      color: colorRef("onSurface"),
      opacity: (md) => md.sys.state.pressed.stateLayerOpacity,
    },
  },
  // disabled.container = surface @0.38 @ level0 — no disabled prop exists yet;
  // transcribed, not painted.
  disabled: {
    container: {
      color: colorRef("surface"),
      elevation: (md) => md.sys.elevation.level0,
      opacity: DISABLED_CONTAINER_OPACITY,
    },
  },
};
