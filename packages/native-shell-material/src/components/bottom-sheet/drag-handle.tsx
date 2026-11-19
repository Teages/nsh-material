/**
 * The sheet's drag handle: the 32×4 pill inside the 22/22 wrapper whose 32×48 frame is the press
 * host — the one labeled control of both variants.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ModalBottomSheet,BottomSheet}.kt, tokens/SheetBottomTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { SheetBottomTokenContract } from './tokens'

import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import {
  sheetDragHandleBlock,
  sheetDragHandleFocusStyle,
  sheetDragHandlePill,
} from './data'
import { sheetDragHandleBox } from './layout'
import { BOTTOM_SHEET_TOKENS } from './tokens'

/** The drag handle: the 32×4 pill centered by a 22/22 wrapper whose 32×48 frame is the press host. */
export function SheetDragHandle(props: {
  label: string
  testID?: string
  onPress: () => void
  nodeRef?: (node: ViewRef) => void
}) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      role="button"
      accessibilityLabel={props.label}
      testID={props.testID}
      hitSlop={hitSlopForTarget(
        tokens.docked.dragHandle.width(),
        sheetDragHandleBlock(tokens),
      )}
      onPress={props.onPress}
      style={sheetDragHandleBox()}
      focusable
      focusVisibleStyle={sheetDragHandleFocusStyle(tokens)}
    >
      <View style={sheetDragHandlePill(md, tokens)} />
    </View>
  )
}
