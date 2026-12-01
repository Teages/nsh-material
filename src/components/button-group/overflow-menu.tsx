/**
 * The Button Group's overflow menu: the collapsed options as menu rows, anchored to the trigger,
 * keeping their selection and disabled state.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/guidelines.md
 * - .agents/skills/material-design/references/components/menus/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { ViewRef } from 'nsh'
import type { ButtonGroupModel } from './model'
import { Menu, MenuItem } from '../menu'

/** The collapsed options as the trailing menu's rows. */
export function ButtonGroupOverflowMenu(props: {
  model: ButtonGroupModel
  /** The trigger the panel opens against, read where the group builds the element. */
  anchor?: ViewRef
}) {
  const m = props.model
  return (
    <Menu
      open={m.overflowOpen()}
      onDismiss={() => m.overflowOpen.set(false)}
      anchor={props.anchor}
      returnFocus={m.focusOverflow}
      testID={m.props.testID
        ? `${m.props.testID}-overflow-menu`
        : undefined}
    >
      <Each of={m.collapsedOptions()} key={option => option.id}>
        {option => (
          <MenuItem
            label={option().label ?? option().accessibilityLabel ?? option().id}
            icon={option().icon}
            disabled={option().disabled}
            selected={m.isSelected(option().id)}
            selectMode={m.props.multiple
              ? 'multiple'
              : 'single'}
            onPress={() => {
              m.overflowOpen.set(false)
              m.pressOption(option())
            }}
            testID={m.props.testID
              ? `${m.props.testID}-overflow-${option().id}`
              : undefined}
          />
        )}
      </Each>
    </Menu>
  )
}
