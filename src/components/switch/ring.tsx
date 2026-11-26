/**
 * The Switch's web focus ring: the spec outline drawn on the visual track, since the web host is only
 * the hit box.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { switchRingFrame } from './layout'

/** The keyboard ring over the web face (a projected frame, gated by the control's `focused`). */
export function SwitchFocusRing(props: { model: SwitchModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={switchRingFrame({
        outset: m.outset(),
        radius: m.trackRadius(),
        ring: m.focusIndicator(),
      })}
    />
  )
}
