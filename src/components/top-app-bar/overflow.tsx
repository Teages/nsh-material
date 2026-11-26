/**
 * The top app bar's overflow: the more-options button and the menu it anchors, listing the actions
 * that no longer fit in the row.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { JSX, Signal, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { TopAppBarActionItem } from './types'

import { View } from 'nsh'
import { Menu, MenuItem } from '../menu'
import { AppBarIconButton } from './icon-button'
import { isActionDescriptor } from './types'

/** The more-options button and its menu in one anchored view. */
export function OverflowActions(props: {
  testID?: string
  overflowOpen: Signal<boolean>
  list: TopAppBarActionItem[]
  count: number
  actionLabel: (action: TopAppBarActionItem, index: number) => string
  onActionPress?: (index: number) => void
  icon: JSX.Element
}) {
  let host: ViewRef | undefined
  return (
    <View
      ref={node => (host = node)}
      style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}
    >
      <AppBarIconButton
        icon={props.icon}
        accessibilityLabel="More options"
        // The trigger reports whether its surface is open (menus/
        // accessibility.md §Screen reader support); the menu keeps its own.
        expanded={props.overflowOpen()}
        onPress={() => props.overflowOpen.update(open => !open)}
        testID={props.testID
          ? `${props.testID}-overflow`
          : undefined}
      />
      <Menu
        anchor={host}
        open={props.overflowOpen()}
        onDismiss={() => props.overflowOpen.set(false)}
        testID={props.testID
          ? `${props.testID}-overflow-panel`
          : undefined}
      >
        {props.list.slice(props.count).map((action, offset) => {
          const index = props.count + offset
          return (
            <MenuItem
              label={props.actionLabel(action, index)}
              // A descriptor keeps its badge in the overflow row too.
              badge={isActionDescriptor(action)
                ? action.badge
                : undefined}
              badgeLabel={isActionDescriptor(action)
                ? action.badgeLabel
                : undefined}
              icon={isActionDescriptor(action)
                ? action.icon as IconSource | JSX.Element
                : action as IconSource | JSX.Element}
              onPress={() => {
                props.overflowOpen.set(false)
                // A descriptor carries its own handler (the app bar owns its
                // control); a caller element's `onPress` cannot be
                // introspected, so the legacy forms keep reporting the index.
                if (isActionDescriptor(action))
                  action.onPress?.()
                else
                  props.onActionPress?.(index)
              }}
              testID={
                props.testID
                  ? `${props.testID}-overflow-item-${index}`
                  : undefined
              }
            />
          )
        })}
      </Menu>
    </View>
  )
}
