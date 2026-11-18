/**
 * The Carousel item's component tokens (`md.comp.carousel-item.*` →
 * `comp.carouselItem.*`), plus the opt-in with-outline and disabled rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/specs.md
 * - .agents/skills/material-3/references/androidx-material3/carousel/Carousel.kt
 *
 * The pinned snapshots vendor the androidx geometry but not its
 * `tokens/CarouselItemTokens.kt`, so the hub table is authoritative. Pressed
 * state layers use the PRESSED sys opacity (the hub's pressed row cites the
 * focus opacity, numerically the same). The pinned snapshots publish no
 * numeric focus-indicator thickness/offset: those leaves stay the sys `null`
 * defaults (a theme may assign them). The renderer fills the hub's resolved
 * 3dp / 2dp when they read null.
 *
 * Override paths:
 *
 *   md.comp.carouselItem.container.{color,elevation,shape}
 *   md.comp.carouselItem.withOutline.outline.{color,width}
 *   md.comp.carouselItem.withOutline.<hover|focus|pressed>.outline.color
 *   md.comp.carouselItem.withOutline.disabled.outline.{color,opacity}
 *   md.comp.carouselItem.hover.container.elevation
 *   md.comp.carouselItem.hover.stateLayer.{color,opacity}
 *   md.comp.carouselItem.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.carouselItem.focus.container.elevation
 *   md.comp.carouselItem.focus.stateLayer.{color,opacity}
 *   md.comp.carouselItem.pressed.container.elevation
 *   md.comp.carouselItem.pressed.stateLayer.{color,opacity}
 *   md.comp.carouselItem.disabled.container.{color,elevation,opacity}
 *
 * Two hub rows are not modelled: `container.shadow-color` (the item's shadow
 * follows the tinted md.sys.elevation row) and the DEPRECATED
 * `container.surface-tint-layer.color`. The with-outline and disabled rows are
 * opt-in — painted only through `outlinedItems` / `disabledItems`.
 */

import type {
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef } from '../../foundation/token/component-refs'

/**
 * The hub's namespace `md.comp.carousel-item`, camelCased. The registration
 * key IS the override address: `md.comp.carouselItem.*`.
 */
export const CAROUSEL_TOKEN_NAME = 'carouselItem'

/** `container.{color,elevation,shape}` — the item frame's View slot. */
export interface CarouselContainerTokenContract {
  /** Static: also the base of the hover/focus `blend(...)` composites. */
  readonly color: StaticColor
  readonly elevation: ElevationRow
  /** `md.sys.shape.corner.*` — resolved by `cornerRadius`. */
  readonly shape: CornerToken
}

/** One interaction row's state layer (`<state>.state-layer.*`). */
export interface CarouselStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor
  /** The sys `state.<state>.state-layer-opacity` row. */
  readonly opacity: number
}

/**
 * One interaction row (`hover` / `pressed`): its container elevation and
 * state layer.
 */
export interface CarouselInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: CarouselStateLayerTokenContract
}

/**
 * The hub's `focus.indicator.*` rows. `null` thickness/offset = the pinned
 * sys rows publish no value; the renderer then draws the hub's 3dp / 2dp.
 */
export interface CarouselFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/**
 * The optional with-outline variant's rows (the hub nests them under
 * `with-outline.<state>.outline.*`). Every color feeds the native static
 * `outlineColor` slot, so all of them are `StaticColor` — the outline channel
 * cannot take an animated node (a theme override therefore takes a color
 * string, exactly like the focus indicator's).
 */
export interface CarouselWithOutlineTokenContract {
  readonly outline: { readonly color: StaticColor, readonly width: number }
  readonly hover: { readonly outline: { readonly color: StaticColor } }
  readonly focus: { readonly outline: { readonly color: StaticColor } }
  readonly pressed: { readonly outline: { readonly color: StaticColor } }
  readonly disabled: {
    /** Composed through `withAlpha` (`outline` @0.12) when painted. */
    readonly outline: { readonly color: StaticColor, readonly opacity: number }
  }
}

/**
 * The disabled set (painted per item through the optional `disabledItems`
 * prop; the hub has no carousel-level disabled row).
 */
export interface CarouselDisabledTokenContract {
  /** Static: composed with `container.opacity` (transcribed projection). */
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly opacity: number
  }
}

/**
 * `md.comp.carouselItem.*` — the Carousel item's PUBLIC value contract,
 * declared BEFORE the defaults (never inferred back from them).
 */
export interface CarouselTokenContract {
  readonly container: CarouselContainerTokenContract
  readonly withOutline: CarouselWithOutlineTokenContract
  readonly hover: CarouselInteractionTokenContract
  readonly focus: CarouselInteractionTokenContract & {
    readonly indicator: CarouselFocusIndicatorTokenContract
  }
  readonly pressed: CarouselInteractionTokenContract
  readonly disabled: CarouselDisabledTokenContract
}

/**
 * The hub's disabled container opacity (0.38) and the with-outline disabled
 * opacity (0.12), kept as literals in exactly one place.
 */
const DISABLED_CONTAINER_OPACITY = 0.38
const DISABLED_OUTLINE_OPACITY = 0.12

/** `md.comp.carouselItem.*` — the Carousel item's token definitions. */
export const CAROUSEL_TOKENS: ComponentDefaults<CarouselTokenContract> = {
  container: {
    color: colorRef('surface'),
    elevation: md => md.sys.elevation.level0,
    shape: 'extraLarge',
  },
  withOutline: {
    outline: {
      color: colorRef('outline'),
      width: 1,
    },
    hover: {
      outline: {
        color: colorRef('outline'),
      },
    },
    focus: {
      outline: {
        color: colorRef('onSurface'),
      },
    },
    pressed: {
      outline: {
        color: colorRef('outline'),
      },
    },
    disabled: {
      outline: {
        color: colorRef('outline'),
        opacity: DISABLED_OUTLINE_OPACITY,
      },
    },
  },
  // The state layer rides on-surface; each opacity is its own sys row.
  hover: {
    container: {
      elevation: md => md.sys.elevation.level1,
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: md => md.sys.state.hover.stateLayerOpacity,
    },
  },
  focus: {
    container: {
      elevation: md => md.sys.elevation.level0,
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: md => md.sys.state.focus.stateLayerOpacity,
    },
    indicator: {
      color: colorRef('secondary'),
      // The pinned snapshots publish no numeric thickness/offset: the sys rows
      // are addressable null defaults (a theme may assign them). The renderer
      // substitutes the hub's resolved 3dp / 2dp while they stay null.
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  pressed: {
    container: {
      elevation: md => md.sys.elevation.level0,
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: md => md.sys.state.pressed.stateLayerOpacity,
    },
  },
  // surface @0.38 @ level0 — painted only for `disabledItems` items.
  disabled: {
    container: {
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
      opacity: DISABLED_CONTAINER_OPACITY,
    },
  },
}
