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
import { RenderIconSlot } from '../../foundation/icon-slot'
import { renderItemContent } from './item-content'
import { renderSelectionMark } from './item-selection-mark'

export function ListItemBody(props: { model: ListItemModel }) {
  const m = props.model
  return (
    <>
      {/* The pressed ink, clipped by this row's own rounded, morphing
          frame. */}
      {m.props.onPress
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
          <RenderIconSlot
            slot={m.props.trailing}
            size={m.tokens.listItem.trailingIcon.expressive.size()}
            color={m.colors().trailingIcon}
          />
        </View>
      </If>
      {renderSelectionMark(m)}
    </>
  )
}
