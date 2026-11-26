/**
 * The chip's visual face on the web: the inset copy of the container that the 48dp hit box wraps,
 * its state-layer fill, elevation, ink and the caller's style.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { RippleApi } from '../../foundation/ripple'
import type { ChipModel } from './model'
import { platform, View } from 'nsh'
import { chipInsetFrame } from './layout'

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'

export function ChipWebFace(props: { model: ChipModel, ripple: RippleApi }) {
  const m = props.model
  return (
    <View
      onLayout={props.ripple.touchProps.onLayout}
      style={[
        (() => {
          const o = m.outset()
          const showLayer = !m.props.disabled && !m.pressed() && (m.focused() || m.hovered())
          return {
            ...chipInsetFrame(o, m.shape().radius),
            borderWidth: m.colors().outline
              ? m.colors().outlineWidth
              : 0,
            borderColor: m.colors().outline ?? undefined,
            backgroundColor: showLayer
              ? m.layerBackground(m.colors().stateLayerOpacity)
              : m.colors().container ?? undefined,
            boxShadow: m.props.disabled && m.elevated()
              ? 'none'
              : m.focused()
                ? m.colors().focusElevation.boxShadow ?? undefined
                : m.hovered()
                  ? m.colors().hoverElevation.boxShadow ?? undefined
                  : m.colors().elevation.boxShadow ?? undefined,
            overflow: 'hidden' as const,
            pointerEvents: 'none' as const,
            ...m.shapeMotion(),
          }
        })(),
        m.props.style,
      ]}
    >
      {IS_ANDROID || !m.rootPress()
        ? null
        : props.ripple.ink(m.inkLayer())}
    </View>
  )
}
