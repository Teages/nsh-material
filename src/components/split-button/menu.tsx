/**
 * The Split Button's attached menu: its entries (or the caller's `panel`), anchored to the trailing
 * segment with the guidelines' 4dp gap.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 */

import type { SplitButtonModel } from './model'

import { Menu, MenuItem } from '../menu'
import { SPLIT_BUTTON_MENU_GAP } from './layout'

/**
 * Menu moves the panel to a side with room when the trailing segment's edge cuts
 * it off, and dismisses from anywhere outside; a custom `panel` replaces the rows
 * and closes itself.
 */
export function SplitButtonMenu(props: { model: SplitButtonModel }) {
  const m = props.model
  return (
    <Menu
      anchor={m.trailingHost.node}
      gap={SPLIT_BUTTON_MENU_GAP}
      panelRole={m.props.panel
        ? 'group'
        : undefined}
      open={m.open()}
      onDismiss={() => m.open.set(false)}
      align={m.props.menuAlign}
      testID={m.props.testID
        ? `${m.props.testID}-panel`
        : undefined}
    >
      {m.props.panel
        ? m.props.panel(() => m.open.set(false))
        : (
            <Each of={m.props.items ?? []} key={item => item.id}>
              {item => (
                <MenuItem
                  label={item().label}
                  icon={item().icon}
                  disabled={item().disabled}
                  testID={m.props.testID
                    ? `${m.props.testID}-item-${item().id}`
                    : undefined}
                  onPress={() => {
                    m.open.set(false)
                    m.props.onChange?.(item().id)
                  }}
                />
              )}
            </Each>
          )}
    </Menu>
  )
}
