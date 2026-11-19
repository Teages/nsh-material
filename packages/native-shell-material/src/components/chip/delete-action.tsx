/**
 * The chip's separate remove action: its own 48dp press host, sibling of the chip body when the chip
 * has both a body action and a remove.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 */

import type { RippleApi } from '../../foundation/ripple'
import type { ChipModel } from './model'

import { platform, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { hitSlopForTarget } from '../../foundation/style'
import { chipDeleteActionBox, chipDeleteInnerBox, chipDeleteOutset, DELETE_TARGET } from './layout'

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box; `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

export function ChipDeleteAction(props: { model: ChipModel, ripple: RippleApi }) {
  const m = props.model
  const ripple = props.ripple
  const deleteTargetHitSlop = hitSlopForTarget(
    m.iconSize(),
    m.iconSize(),
    DELETE_TARGET,
  )

  const glyph = () => m.iconSize()
  const slop = () => IS_WEB
    ? chipDeleteOutset(m.iconSize())
    : 0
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
      hitSlop={IS_WEB
        ? undefined
        : deleteTargetHitSlop}
      onTouchStart={(e) => {
        if (m.props.disabled)
          return
        if (!IS_WEB) {
          ripple.touchProps.onTouchStart(e)
          return
        }
        ripple.touchProps.onTouchStart({
          ...e,
          locationX: e.locationX - slop(),
          locationY: e.locationY - slop(),
        })
      }}
      onPressDown={(e) => {
        if (m.props.disabled)
          return
        if (!IS_WEB) {
          ripple.touchProps.onPressDown(e)
          return
        }
        ripple.touchProps.onPressDown({
          ...e,
          position: e.position
            ? { x: e.position.x - slop(), y: e.position.y - slop() }
            : e.position,
        })
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={IS_WEB
        ? undefined
        : ripple.touchProps.onLayout}
      onMouseEnter={() => {
        if (!m.props.disabled)
          m.deleteHovered.set(true)
      }}
      onMouseLeave={() => {
        m.deleteHovered.set(false)
      }}
      onFocus={() => {
        if (!m.props.disabled)
          m.deleteFocused.set(true)
      }}
      onBlur={() => {
        m.deleteFocused.set(false)
      }}
      android={{
        ripple: {
          color: m.stateLayer('pressed'),
          foreground: true,
        },
      }}
      style={chipDeleteActionBox({
        web: IS_WEB,
        containerHeight: m.container().height,
        iconSize: glyph(),
        outset: slop(),
      })}
      hoverStyle={IS_WEB
        ? undefined
        : {
            backgroundColor: layer('hover'),
          }}
      focusStyle={IS_WEB
        ? undefined
        : {
            backgroundColor: layer('focus'),
          }}
    >
      {IS_WEB
        ? (
            <View
              onLayout={ripple.touchProps.onLayout}
              style={{
                ...chipDeleteInnerBox(glyph()),
                pointerEvents: 'none',
                backgroundColor: m.deleteFocused()
                  ? layer('focus')
                  : m.deleteHovered()
                    ? layer('hover')
                    : undefined,
              }}
            >
              {IS_ANDROID
                ? null
                : ripple.ink(m.colors().trailingIcon)}
              <Icon name="close" size={glyph()} color={m.colors().trailingIcon} />
            </View>
          )
        : (
            <>
              {IS_ANDROID
                ? null
                : ripple.ink(m.colors().trailingIcon)}
              <Icon name="close" size={glyph()} color={m.colors().trailingIcon} />
            </>
          )}
    </View>
  )
}
