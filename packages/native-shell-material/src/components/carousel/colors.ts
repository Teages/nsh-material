/**
 * The Carousel item's colour and elevation resolvers over `md.comp.carouselItem.*`: the item surface,
 * its state layers, the with-outline variant, the disabled set and the keyboard focus ring.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { CarouselTokenContract } from './tokens'

import { blend, withAlpha } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'

// ---------------------------------------------------------------------------
// Colors (resolved through the theme; call inside JSX/computed)
// ---------------------------------------------------------------------------

export interface CarouselColors {
  /** The item's container (md.comp.carouselItem.container.color). */
  item: string
  /** The hover state layer's content color (hover.stateLayer.color). */
  hoverContent: string
  /** The focus state layer's content color (focus.stateLayer.color). */
  focusContent: string
  /** `container.color` blended with hover.stateLayer.{color,opacity}. */
  hoverLayer: string
  /** `hover.stateLayer.opacity` — the overlay painted above item content. */
  hoverOpacity: number
  /** `container.color` blended with focus.stateLayer.{color,opacity}. */
  focusLayer: string
  /** `focus.stateLayer.opacity` — the overlay painted above item content. */
  focusOpacity: number
  /** The ripple/ink input color (pressed.stateLayer.color, non-Android). */
  pressedBase: string
  /** The Android native ripple color (pressed color @ the pressed opacity). */
  pressedRipple: string
  /** `container.elevation.boxShadow` (level0 today, i.e. no shadow). */
  boxShadow: string | undefined
  /** `hover.container.elevation.boxShadow` (level1 — the one lifting row). */
  hoverShadow: string
  /** `focus.container.elevation.boxShadow`: "none", so the focus row CANCELS the hover lift. */
  focusShadow: string
  /** `pressed.container.elevation.boxShadow`: "none", so a pressed item keeps no hover lift. */
  pressedShadow: string
  /** The item corner radius in points (`container.shape` = extra-large, 28dp). */
  corner: number
  /** The with-outline variant's enabled rule, painted on the native outline channel. */
  outline: string
  outlineWidth: number
  /** The variant's per-state outline colours: hover/pressed `outline`, focus `on-surface`. */
  outlineHover: string
  outlineFocus: string
  outlinePressed: string
  /** `withOutline.disabled.outline.color` @ its 0.12 opacity. */
  outlineDisabled: string
  /** `disabled.container.color` @ its 0.38 opacity (the disabled fill). */
  disabledContainer: string
  /** `disabled.container.elevation.boxShadow` (`undefined` at level0). */
  disabledShadow: string | undefined
  /**
   * The native focus-indicator ring. Thickness and offset fall back to the hub's 3dp / 2dp while the sys
   * rows are null.
   */
  focusRing: ViewStyle
}

/** specs.md Focus indicator: the fallback while `md.sys.state.focusIndicator` publishes no values. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The set's `focus.indicator.*` ring as an nsh OUTLINE (the channel for a line outside the border): a null
 * sys read falls back to the hub's 3dp / 2dp; a theme that assigns the rows gets its own.
 */
export function carouselFocusIndicator(
  tokens: ComponentTokenTree<CarouselTokenContract>,
): ViewStyle {
  return {
    outlineWidth: tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/**
 * The nsh shadow channel of one state elevation row. A null `boxShadow` is emitted as `"none"`, not
 * `undefined`, so a state style CLEARS a lower-priority state's shadow (`undefined` means "inherit").
 */
export function carouselStateShadow(row: ElevationRow): string {
  return row.boxShadow ?? 'none'
}

/** The item's colours and geometry from `md.comp.carouselItem.*`; call it inside JSX/computed. */
export function carouselColors(md: BaseTheme, tokens: ComponentTokenTree<CarouselTokenContract>): CarouselColors {
  const item = tokens.container.color()
  const hoverContent = tokens.hover.stateLayer.color()
  const focusContent = tokens.focus.stateLayer.color()
  const pressedContent = tokens.pressed.stateLayer.color()
  return {
    item,
    hoverContent,
    focusContent,
    hoverLayer: blend(item, hoverContent, tokens.hover.stateLayer.opacity()),
    hoverOpacity: tokens.hover.stateLayer.opacity(),
    focusLayer: blend(item, focusContent, tokens.focus.stateLayer.opacity()),
    focusOpacity: tokens.focus.stateLayer.opacity(),
    pressedBase: pressedContent,
    pressedRipple: withAlpha(pressedContent, tokens.pressed.stateLayer.opacity()),
    boxShadow: tokens.container.elevation().boxShadow ?? undefined,
    hoverShadow: carouselStateShadow(tokens.hover.container.elevation()),
    focusShadow: carouselStateShadow(tokens.focus.container.elevation()),
    pressedShadow: carouselStateShadow(tokens.pressed.container.elevation()),
    corner: cornerRadiusFrom(md, tokens.container.shape(), 0),
    outline: tokens.withOutline.outline.color(),
    outlineWidth: tokens.withOutline.outline.width(),
    outlineHover: tokens.withOutline.hover.outline.color(),
    outlineFocus: tokens.withOutline.focus.outline.color(),
    outlinePressed: tokens.withOutline.pressed.outline.color(),
    outlineDisabled: withAlpha(
      tokens.withOutline.disabled.outline.color(),
      tokens.withOutline.disabled.outline.opacity(),
    ),
    disabledContainer: withAlpha(
      tokens.disabled.container.color(),
      tokens.disabled.container.opacity(),
    ),
    disabledShadow: tokens.disabled.container.elevation().boxShadow ?? undefined,
    focusRing: carouselFocusIndicator(tokens),
  }
}
