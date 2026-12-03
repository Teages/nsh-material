/**
 * The chip's separate remove action: its own press host, sibling of the chip body when the chip has
 * both a body action and a remove, grown to the 48dp target by `hitSlop`.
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
import { Icon } from '../../foundation/icon'
import { hitSlopForTarget } from '../../foundation/style'
import { chipDeleteActionBox, chipInkClip, DELETE_TARGET } from './layout'

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'

export function ChipDeleteAction(props: { model: ChipModel, ripple: RippleApi }) {
  const m = props.model
  const ripple = props.ripple
  const deleteTargetHitSlop = hitSlopForTarget(
    m.iconSize(),
    m.iconSize(),
    DELETE_TARGET,
  )

  const glyph = () => m.iconSize()
  const layer = (state: 'hover' | 'focus') => m.stateLayer(state)

  return (
    <View
      role="button"
      disabled={m.props.disabled}
      onPress={m.props.disabled
        ? undefined
        : () => m.props.onDelete?.()}
      accessibilityLabel={m.removeLabel()}
      testID={m.props.testID
        ? `${m.props.testID}-delete`
        : undefined}
      hitSlop={deleteTargetHitSlop}
      onTouchStart={(e) => {
        if (!m.props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!m.props.disabled)
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={ripple.android(m.deleteLayer())}
      style={chipDeleteActionBox({
        containerHeight: m.container().height,
        iconSize: glyph(),
      })}
      hoverStyle={{
        backgroundColor: layer('hover'),
      }}
      focusStyle={{
        backgroundColor: layer('focus'),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(m.deleteLayer(), chipInkClip(glyph() / 2))}
      <Icon name="close" size={glyph()} color={m.colors().trailingIcon} />
    </View>
  )
}
