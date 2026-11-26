/**
 * The Switch's pure resolvers over its component tokens: the per-state colour set and the handle
 * geometry the token rows size (rest diameter, its scale, its rest inset, the travel).
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SwitchTokenContract } from './tokens'
import type { SwitchColorState } from './types'
import { withAlpha } from '../../foundation/style'
import { CHECKED_OFFSET } from './geometry'

/**
 * The colors of a Switch for a value/interaction state, read from
 * `md.comp.switch.*` (`tokens` defaults to the nearest theme's tree; `null`
 * outline = not drawn). Exported for the headless probes (text spans only).
 */
export function switchColors(
  state: SwitchColorState,
  tokens: ComponentTokenTree<SwitchTokenContract>,
): {
  /** The track fill; also the hover/focus `blend(...)` and ripple input (static). */
  track: string
  /** The unselected track's border; null when the track draws none. */
  trackOutline: AnimatedColor | null
  /** The handle's `backgroundColor` (animated-capable). */
  handle: AnimatedColor
  /** The state icons' color (a static Canvas paint). */
  icon: string
  /** The active interaction row's state-layer color (the ink base). */
  stateLayer: string
  stateLayerOpacity: number
  /** The hover row: track `blend(...)` color + sys opacity. */
  hoverLayer: string
  hoverLayerOpacity: number
  focusLayer: string
  focusLayerOpacity: number
  /** The pressed row — the ink/Android-ripple input. */
  pressedLayer: string
  pressedLayerOpacity: number
} {
  const checked = state.checked ?? false
  const enabled = checked ? tokens.selected : tokens.unselected
  if (state.disabled) {
    const d = checked ? tokens.disabled.selected : tokens.disabled.unselected
    const trackOpacity = tokens.disabled.track.opacity()
    const trackOutline = d.track.outline.color()
    return {
      // The hub's shared disabled track opacity; the outline takes the same alpha.
      track: withAlpha(d.track.color(), trackOpacity),
      trackOutline:
        trackOutline === null
          ? null
          : withAlpha(trackOutline, trackOpacity),
      handle: withAlpha(d.handle.color(), d.handle.opacity()),
      icon: withAlpha(d.icon.color(), d.icon.opacity()),
      // Unused while disabled (the engine skips hover/focus/active).
      stateLayer: enabled.hover.stateLayer.color(),
      stateLayerOpacity: enabled.hover.stateLayer.opacity(),
      hoverLayer: enabled.hover.stateLayer.color(),
      hoverLayerOpacity: enabled.hover.stateLayer.opacity(),
      focusLayer: enabled.focus.stateLayer.color(),
      focusLayerOpacity: enabled.focus.stateLayer.opacity(),
      pressedLayer: enabled.pressed.stateLayer.color(),
      pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
    }
  }
  const active = state.pressed
    ? enabled.pressed
    : state.focused
      ? enabled.focus
      : state.hovered
        ? enabled.hover
        : null
  const handle = active === null
    ? enabled.handle.color()
    : active.handle.color()
  const trackOutline = active === null
    ? enabled.track.outline.color()
    : active.track.outline.color()
  return {
    track: active === null
      ? enabled.track.color()
      : active.track.color(),
    trackOutline,
    handle,
    icon: active === null
      ? enabled.icon.color()
      : active.icon.color(),
    stateLayer: (active ?? enabled.hover).stateLayer.color(),
    stateLayerOpacity: (active ?? enabled.hover).stateLayer.opacity(),
    hoverLayer: enabled.hover.stateLayer.color(),
    hoverLayerOpacity: enabled.hover.stateLayer.opacity(),
    focusLayer: enabled.focus.stateLayer.color(),
    focusLayerOpacity: enabled.focus.stateLayer.opacity(),
    pressedLayer: enabled.pressed.stateLayer.color(),
    pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
  }
}

/**
 * The resting diameter for a value + icons configuration; `"selected"` shows
 * the glyph only on the checked side, so only that handle takes the with-icon row.
 */
export function restHandleSize(
  tokens: ComponentTokenTree<SwitchTokenContract>,
  icons: boolean | 'selected' | undefined,
  checked: boolean,
): number {
  if (icons === true || (icons === 'selected' && checked))
    return tokens.withIcon.handle.height()
  return checked
    ? tokens.selected.handle.height()
    : tokens.unselected.handle.height()
}

/** The scale rendering `diameter` out of the constant handle box (16/24, 28/24, 1). */
export function scaleFor(
  tokens: ComponentTokenTree<SwitchTokenContract>,
  icons: boolean | 'selected' | undefined,
  diameter: number,
): number {
  return diameter / restHandleSize(tokens, icons, true)
}

/** The track's rest inset for a handle size (androidx thumbPaddingStart). */
export function restInset(tokens: ComponentTokenTree<SwitchTokenContract>, handleSize: number): number {
  return (tokens.track.height() - handleSize) / 2
}

/** Scope-aware travel: the same offset math over the bound token tree. */
export function travelWith(tokens: ComponentTokenTree<SwitchTokenContract>, icons: boolean | 'selected' | undefined): number {
  return CHECKED_OFFSET - restInset(tokens, restHandleSize(tokens, icons, true))
}
