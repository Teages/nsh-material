/**
 * The Switch's hover/focus state-layer circle over the handle — decorative, not a focus stop.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { switchStateLayerFrame } from './layout'

/** The 40dp hover/focus circle, riding the handle slot's translateX. */
export function SwitchStateLayer(props: { model: SwitchModel }) {
  const m = props.model
  return (
    <View
      testID={m.props.testID
        ? `${m.props.testID}-state-layer`
        : undefined}
      accessibilityElementsHidden
      style={switchStateLayerFrame({
        circle: m.layerCircle(),
        radius: m.layerRadius(),
        color: m.stateLayerColor(),
      })}
    />
  )
}
