/**
 * ListItem's multi-action body: the primary element (or the plain content column), the trailing
 * slot, the selection mark and one press host per action.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ListItemModel } from './model'

import { View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { listItemHeight } from './data'
import { ListItemActionButton } from './item-action'
import { renderItemContent } from './item-content'
import { renderItemPrimary } from './item-primary'
import { renderSelectionMark } from './item-selection-mark'

export function ListItemMultiBody(props: { model: ListItemModel }) {
  const m = props.model
  return (
    <>
      {m.props.onPress !== undefined
        ? renderItemPrimary(m)
        : (
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: m.lines() === 3
                  ? 'flex-start'
                  : 'center',
                columnGap: m.tokens.listItem.betweenSpace(),
              }}
            >
              {renderItemContent(m)}
            </View>
          )}
      {m.props.trailing !== undefined
        ? (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <RenderIconSlot
                slot={m.props.trailing}
                size={m.tokens.listItem.trailingIcon.expressive.size()}
                color={m.colors().trailingIcon}
              />
            </View>
          )
        : null}
      {renderSelectionMark(m)}
      {(m.props.actions ?? []).map((action, index) => {
        const flat = m.actionIndex(index)
        const roving = m.multiItem(flat)
        return (
          <ListItemActionButton
            action={action}
            color={m.colors().trailingIcon}
            size={m.tokens.listItem.trailingIcon.expressive.size()}
            rowHeight={listItemHeight(m.lines(), m.tokens)}
            padY={m.tokens.listItem.topSpace()}
            pressedOpacity={m.colors().pressed.opacity}
            rowDisabled={m.props.disabled}
            tabStop={m.multiStop(flat)}
            itemRef={m.bindRef(flat)}
            itemOnFocus={() => {
              m.list?.enter()
              roving?.onFocus()
            }}
            itemOnBlur={() => {
              roving?.onBlur()
              if (flat !== undefined)
                m.list?.leave(flat)
            }}
            testID={action.testID ?? (m.props.testID
              ? `${m.props.testID}-action-${index}`
              : undefined)}
          />
        )
      })}
    </>
  )
}
