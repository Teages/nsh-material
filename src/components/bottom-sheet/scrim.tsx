/**
 * The modal scrim: an absolute fill behind the card, painted from the set's scrim rows, hidden from
 * assistive tech while the handle carries the sheet's name.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,ScrimDefaults}.kt, tokens/ScrimTokens.kt
 */

import type { ViewRef, ViewStyle } from 'nsh'
import type { SheetBottomTokenContract } from './tokens'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { sheetScrimFill } from './data'
import { sheetScrimBox } from './layout'
import { BOTTOM_SHEET_TOKENS } from './tokens'

/** The scrim: hidden and unnamed WITH a handle, the sheet's named dismissal control without one. */
export function SheetScrim(props: {
  testID?: string
  /** The fade's animated style, spread after the fill. */
  style: ViewStyle | ViewStyle[]
  /** True when the card renders a handle: the scrim then carries no name and is hidden from AT. */
  withHandle: boolean
  nodeRef: (node: ViewRef) => void
  onPress: () => void
}) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  return (
    <View
      /* Scrim: the hub set has no scrim rows — androidx ScrimDefaults applies md.sys.color.scrim @ 0.32. */
      testID={props.testID}
      style={[
        {
          ...sheetScrimBox(),
          backgroundColor: sheetScrimFill(tokens),
        },
        props.style,
      ]}
      // accessibility.md §Labeling: "Label only the drag handle." WITH a handle the scrim
      // carries no name and is hidden from assistive tech; WITHOUT one it is the dismissal control.
      accessibilityElementsHidden={props.withHandle || undefined}
      importantForAccessibility={props.withHandle
        ? 'no-hide-descendants'
        : undefined}
      ref={node => props.nodeRef(node)}
      focusable={!props.withHandle}
      role={props.withHandle
        ? undefined
        : 'button'}
      accessibilityLabel={props.withHandle
        ? undefined
        : 'Dismiss sheet'}
      onPress={props.onPress}
    />
  )
}
