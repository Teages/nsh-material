/**
 * ListItem's multi-action primary layer: the leading slot plus the content column as ONE element,
 * with its own press host, ripple and interaction rows. A render helper (not a component) so the
 * call site stays a JSX binding and the roving ref binds once the row has registered.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { JSX } from 'nsh'
import type { ListItemModel } from './model'

import { Text, View } from 'nsh'
import { listFocusIndicator } from './colors'
import { renderItemContent } from './item-content'

/** The multi-action form's primary action: the leading + content region is ONE element. */
export function renderItemPrimary(m: ListItemModel): JSX.Element {
  const roving = m.multiItem(m.primaryIndex())
  return (
    <View
      role="button"
      disabled={m.props.disabled}
      focusable={m.multiStop(m.primaryIndex())}
      {...(roving === undefined
        ? {}
        : {
            ref: m.bindRef(m.primaryIndex()),
          })}
      accessibilityLabel={m.accessibilityName()}
      accessibilityState={{
        selected: m.props.selected ?? false,
        disabled: m.props.disabled,
        expanded: m.props.expanded,
      }}
      testID={m.props.testID
        ? `${m.props.testID}-primary`
        : undefined}
      onPress={m.props.disabled || m.props.onPress === undefined
        ? undefined
        : m.onPress}
      onLongPress={m.props.onLongPress === undefined
        ? undefined
        : m.onLongPress}
      onFocus={() => {
        m.focused.set(true)
        m.list?.enter()
        roving?.onFocus()
      }}
      onBlur={() => {
        m.focused.set(false)
        const index = m.primaryIndex()
        roving?.onBlur()
        if (index !== undefined)
          m.list?.leave(index)
      }}
      onTouchStart={(e) => {
        if (!m.props.disabled && !m.dragCancelled())
          m.ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!m.props.disabled && !m.dragCancelled()) {
          m.pressed.set(true)
          m.ripple.touchProps.onPressDown(e)
        }
      }}
      onPressUp={() => {
        m.pressed.set(false)
        m.ripple.touchProps.onPressUp()
      }}
      onLayout={m.ripple.touchProps.onLayout}
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: m.lines() === 3
          ? 'flex-start'
          : 'center',
        columnGap: m.tokens.listItem.betweenSpace(),
        overflow: 'hidden',
        borderRadius: m.radiusRest(),
      }}
      // The primary action carries its own interaction rows (the container has no press here).
      hoverStyle={{
        backgroundColor: m.colors().hoverBackground,
      }}
      // The focus layer, its corner and the ring all follow `focus-visible:`: the
      // focus a press leaves behind draws none of them.
      focusVisibleStyle={{
        backgroundColor: m.colors().focusBackground,
        borderRadius: m.radiusFocus(),
        ...listFocusIndicator(m.tokens),
      }}
    >
      {m.ripple.ink(m.colors().pressed)}
      {renderItemContent(m)}
      <If when={m.props.trailingText != null}>
        <Text
          style={[
            m.tokens.listItem.trailingSupportingText.type(),
            { color: m.colors().trailingText },
          ]}
        >
          {m.props.trailingText}
        </Text>
      </If>
    </View>
  )
}
