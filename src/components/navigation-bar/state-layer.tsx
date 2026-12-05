/**
 * A destination's state-layer overlay: the hover/focus alpha painted ON the indicator, the
 * keyboard focus ring, and the ported ink where the platform has no native ripple.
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

import { platform, View } from 'nsh'
import { navigationBarFocusRing } from './layout'

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'

export function NavigationBarStateLayer(props: {
  model: NavigationBarItemModel
  /** The frame the layer covers: the item's pill box, or the reduced capsule. */
  frame: () => ViewStyle
}) {
  const m = props.model
  /**
   * The ring sits on the indicator overlay so it follows the pill, not the item's
   * wider box: an overlay frame cannot carry `focusVisibleStyle`, so the item's
   * `focused` signal is the gate (a press never focuses it).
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
      {IS_ANDROID
        ? null
        : m.ripple.ink(m.colors().pressed)}
    </View>
  )
}
