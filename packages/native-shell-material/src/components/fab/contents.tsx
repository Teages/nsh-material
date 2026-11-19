/**
 * `Fab`'s inner content layer: the pressed ink, the icon slot and the label that fades before it
 * unmounts.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-design/references/components/extended-fab/guidelines.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 */

import type { RippleApi } from '../../foundation/ripple'
import type { FabModel } from './model'
import { platform, Text } from 'nsh'
import { renderIconSlot } from './icon-slot'

/** Android gets its pressed feedback from the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

export function FabContents(props: { model: FabModel, ripple: RippleApi }) {
  return (
    <>
      {/* The pressed ink (non-Android), clipped by the visual container. */}
      {IS_ANDROID
        ? null
        : props.ripple.ink(props.model.colors().pressed.stateLayer.color())}
      {renderIconSlot(props.model.props.icon, props.model.metrics().iconSize, props.model.iconColor())}
      {props.model.labelShown()
        ? (
            <Text style={[
              props.model.metrics().type ?? undefined,
              {
                color: props.model.labelColor(),
                opacity: props.model.labelOpacity,
              },
            ]}
            >{props.model.props.label}
            </Text>
          )
        : null}
    </>
  )
}
