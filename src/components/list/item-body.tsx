/**
 * ListItem's default body: the pressed ink, the content column, the trailing text/slot and the
 * selection mark.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ListItemModel } from './model'

import { Text, View } from 'nsh'
import { IS_ANDROID } from './constants'
import { renderItemContent } from './item-content'
import { renderSelectionMark } from './item-selection-mark'
import { renderSlot } from './slot'

export function ListItemBody(props: { model: ListItemModel }) {
  const m = props.model
  return (
    <>
      {/* The pressed ink (non-Android), clipped by this row's own rounded,
          morphing frame. */}
      {!IS_ANDROID && m.props.onPress
        ? m.ripple.ink(m.colors().pressed)
        : null}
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
      <If when={m.props.trailing != null}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          {renderSlot(
            m.props.trailing,
            m.colors().trailingIcon,
            m.tokens.listItem.trailingIcon.expressive.size(),
          )}
        </View>
      </If>
      {renderSelectionMark(m)}
    </>
  )
}
