/**
 * The Carousel item's component tokens (`md.comp.carousel-item.*` → `comp.carouselItem.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/specs.md
 * - .agents/skills/material-3/references/androidx-material3/carousel/Carousel.kt
 *
 * NOTE: the pinned snapshots vendor the androidx geometry but not its `CarouselItemTokens.kt`, so the
 * hub table is authoritative; the pressed state layers use the PRESSED sys opacity (the hub's row cites
 * the focus opacity, numerically the same).
 * NOTE: no numeric focus-indicator thickness/offset is vendored — those leaves stay the sys `null`
 * defaults and the renderer substitutes the hub's 3dp / 2dp.
 * NOTE: `container.shadow-color` and the deprecated `container.surface-tint-layer.color` are not
 * modelled (the shadow follows the tinted md.sys.elevation row).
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

/** The registration key IS the override address: `md.comp.carouselItem.*`. */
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

/** One interaction row: its container elevation and state layer. */
export interface CarouselInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: CarouselStateLayerTokenContract
}

/**
 * The hub's `focus.indicator.*` rows. A `null` thickness/offset means the sys rows publish no value and
 * the renderer draws the hub's 3dp / 2dp.
 */
export interface CarouselFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/**
 * The optional with-outline variant's rows (`with-outline.<state>.outline.*`). Every colour feeds the
 * native static `outlineColor` slot, which cannot take an animated node, so a theme override here takes a
 * colour string (exactly like the focus indicator's).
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

/** The disabled set, painted per item through `disabledItems` (there is no carousel-level row). */
export interface CarouselDisabledTokenContract {
  /** Static: composed with `container.opacity` (transcribed projection). */
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly opacity: number
  }
}

/** `md.comp.carouselItem.*`: the item's public value contract. */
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

/** The hub's disabled container opacity and the with-outline disabled opacity. */
const DISABLED_CONTAINER_OPACITY = 0.38
const DISABLED_OUTLINE_OPACITY = 0.12

/** `md.comp.carouselItem.*`: the item's token definitions. */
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
      // Addressable null defaults: a theme may assign them, the renderer substitutes 3dp / 2dp.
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
  // Painted only for `disabledItems` items.
  disabled: {
    container: {
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
      opacity: DISABLED_CONTAINER_OPACITY,
    },
  },
}
