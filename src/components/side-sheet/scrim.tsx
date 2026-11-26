/**
 * The modal Side sheet's scrim: the token fill behind the sheet, hidden from assistive tech, with
 * its own fade and the dismissal press.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { ViewStyle } from 'nsh'
import type { SideSheetModel } from './model'

import { View } from 'nsh'
import { sideSheetScrimFill } from './data'
import { sideSheetScrimBox } from './layout'

/**
 * The scrim: a pointer backdrop, not a named control — the close icon is the sheet's named
 * dismissal, and a duplicate would precede the sheet in the focus order.
 */
export function SideSheetScrim(props: {
  model: SideSheetModel
  /** The fade's animated style, spread after the fill. */
  style: ViewStyle | ViewStyle[]
  onPress: () => void
}) {
  return (
    <View
      testID={props.model.id('scrim')}
      focusable={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          ...sideSheetScrimBox(),
          backgroundColor: sideSheetScrimFill(props.model.tokens),
        },
        props.style,
      ]}
      onPress={props.onPress}
    />
  )
}
