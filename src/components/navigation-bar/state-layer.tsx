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

export function NavigationBarStateLayer(props: {
  model: NavigationBarItemModel
  /** The frame the layer covers: the item's pill box, or the reduced capsule. */
  frame: () => ViewStyle
}) {
  const m = props.model
  /**
   * The ring sits on the indicator overlay so it follows the pill, not the item's
   * wider box: an overlay frame cannot carry `focusVisibleStyle`, so the item's
   * `focused` signal is the gate.
   *
   * FIXME(nsh): a press that focuses the item draws this ring and the overlay colour
   * (`overlayColor()` in item-model.ts) although neither is the keyboard's cue. Both
   * can move to `focusVisibleStyle` once a frame that is no focus stop can read
   * focus-visible (`group-focus-visible:` / `focusVisibleWithinStyle`).
   */
  const focusRingStyle = () => {
    const ring = m.ring()
    if (!m.focused() || m.disabled() || ring === null)
      return {}
    return navigationBarFocusRing(ring)
  }
  return (
    <View
      onLayout={m.ripple.touchProps.onLayout}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        overflow: 'hidden',
        backgroundColor: m.overlayColor(),
        ...props.frame(),
        // eslint-disable-next-line no-restricted-syntax -- the indicator overlay is no focus stop, so the ring rides the item's `focused` signal
        ...focusRingStyle(),
      }}
    >
      {m.ripple.ink(m.colors().pressed)}
    </View>
  )
}
