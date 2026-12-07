/**
 * A destination's state-layer overlay: the hover/focus alpha painted ON the indicator, the
 * keyboard focus ring, and the pressed ink.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { NavigationBarItemModel } from './item-model'

import { View } from 'nsh'
import { navigationBarFocusRing } from './layout'

/** One state layer's fill: the whole overlay frame, transparent to input. */
const STATE_LAYER_FRAME: ViewStyle = {
  pointerEvents: 'none',
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}

export function NavigationBarStateLayer(props: {
  model: NavigationBarItemModel
  /** The frame the layer covers: the item's pill box, or the reduced capsule. */
  frame: () => ViewStyle
}) {
  const m = props.model
  /**
   * The ring sits on the indicator overlay so it follows the pill, not the item's
   * wider box: an overlay frame cannot carry `focusVisibleStyle`, so the cell's
   * `group/md-nav-bar-item` is the host that decides.
   *
   * NOTE: the indicator overlay is no focus stop: the item cell's group/md-nav-bar-item gates
   * both the ring and the focus layer on focus-visible. Null while the item is disabled or the
   * set publishes no ring rows.
   */
  const ring = () => {
    const rows = m.ring()
    return m.disabled() || rows === null
      ? null
      : navigationBarFocusRing(rows)
  }
  return (
    <View
      onLayout={m.ripple.touchProps.onLayout}
      class={ring() === null
        ? 'outline-none'
        : 'outline-none group-focus-visible/md-nav-bar-item:outline-solid'}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        overflow: 'hidden',
        ...props.frame(),
        ...(ring() ?? {}),
      }}
    >
      {/* The state layers sit ON the indicator (specs §States): focus wins over hover, so the
          hover layer steps aside while the item's focus shows. A disabled item paints neither. */}
      <View
        class="opacity-0 group-hover/md-nav-bar-item:opacity-100 group-focus-visible/md-nav-bar-item:opacity-0"
        style={{
          ...STATE_LAYER_FRAME,
          backgroundColor: m.disabled()
            ? 'transparent'
            : m.colors().hoverOverlay,
        }}
      />
      <View
        class="opacity-0 group-focus-visible/md-nav-bar-item:opacity-100"
        style={{
          ...STATE_LAYER_FRAME,
          backgroundColor: m.disabled()
            ? 'transparent'
            : m.colors().focusOverlay,
        }}
      />
      {m.ripple.ink(m.colors().pressed)}
    </View>
  )
}
