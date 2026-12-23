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

import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { hitSlopForTarget } from '../../foundation/style'
import { chipDeleteActionBox, chipInkClip, DELETE_TARGET } from './layout'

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
        : ripple.wrapOnPress(() => m.props.onDelete?.())}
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
      style={chipDeleteActionBox({
        containerHeight: m.container().height,
        iconSize: glyph(),
      })}
      hoverStyle={{
        backgroundColor: layer('hover'),
      }}
      // The focus layer follows `focus-visible:` (the trailing action publishes no
      // ring): the focus a press leaves behind draws no layer.
      focusVisibleStyle={{
        backgroundColor: layer('focus'),
      }}
    >
      {ripple.ink(m.deleteLayer(), chipInkClip(glyph() / 2))}
      <InternalGlyph name="close" size={glyph()} color={m.colors().trailingIcon} />
    </View>
  )
}
