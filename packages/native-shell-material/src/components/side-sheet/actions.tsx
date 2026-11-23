/**
 * The Side sheet's action row: the caller's bottom actions as text Buttons, in array order under
 * the sheet's projected action theme.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { SideSheetFocusNodes, SideSheetModel } from './model'

import { View } from 'nsh'
import { useMaterialThemeSource } from '../../foundation/token/material-theme'
import { Button } from '../button'
import { SideSheetActionTheme } from './action-theme'
import { sideSheetFocusClass, sideSheetFocusRing } from './focus'
import { sideSheetActionsRow } from './layout'

/** The bottom action row: dismissive first, each Button a Tab stop the trap wraps through. */
export function SideSheetActions(props: {
  model: SideSheetModel
  nodes: SideSheetFocusNodes
}) {
  const { model, nodes } = props
  const themeSource = useMaterialThemeSource()
  return (
    <SideSheetActionTheme
      source={themeSource}
      action={model.tokens.docked.action}
    >
      <View style={sideSheetActionsRow()}>
        {(model.props.actions ?? []).map((action, i) => (
          <Button
            ref={(node) => {
              nodes.actions[i] = node
            }}
            variant="text"
            size="sm"
            label={action.label}
            disabled={action.disabled}
            onPress={action.onPress}
            class={sideSheetFocusClass(model.tokens)}
            style={sideSheetFocusRing(model.tokens)}
            testID={model.id(`action-${i}`)}
          />
        ))}
      </View>
    </SideSheetActionTheme>
  )
}
