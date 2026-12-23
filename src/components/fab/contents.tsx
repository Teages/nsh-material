/**
 * `Fab`'s inner content layer: the pressed ink, the icon slot and the label that fades before it
 * unmounts.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-design/references/components/extended-fab/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { RippleApi } from '../../foundation/ripple'
import type { FabModel } from './model'
import { Text } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'

export function FabContents(props: { model: FabModel, ripple: RippleApi }) {
  return (
    <>
      {/* The pressed ink, clipped by the visual container. */}
      {props.ripple.ink(props.model.pressedLayer())}
      <RenderIconSlot slot={props.model.props.icon} size={props.model.metrics().iconSize} color={props.model.iconColor()} />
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
