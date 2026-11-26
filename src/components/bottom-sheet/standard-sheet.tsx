/**
 * The standard sheet: a permanently visible inline dock, full width up to 640dp, with the peek's
 * collapsed/expanded anchors and its own drag.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{BottomSheet,SheetDefaults}.kt
 */

import type { SheetBottomTokenContract } from './tokens'
import type { BottomSheetProps } from './types'

import { Scroll, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { sheetContainerSurface } from './data'
import { createDockModel } from './dock-model'
import { SheetDragHandle } from './drag-handle'
import { createDockGesture } from './gesture'
import {
  sheetBodyBox,
  sheetContentInsets,
  sheetDockBox,
} from './layout'
import { BOTTOM_SHEET_TOKENS } from './tokens'

/** The standard sheet: a permanently visible inline dock, full width up to 640dp. */
export function StandardSheet(props: BottomSheetProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const model = createDockModel(props, tokens)
  const gesture = createDockGesture(model)

  return (
    <View
      testID={props.testID}
      class={props.class}
      pan={{ y: model.dragY }}
      onPanStart={gesture.panStart}
      onPanEnd={gesture.panEnd}
      onTouchStart={gesture.touchStart}
      onTouchMove={gesture.touchMove}
      onTouchEnd={gesture.touchEnd}
      onTouchCancel={gesture.touchEnd}
      style={[
        {
          ...sheetDockBox(model.anchored()
            ? model.shownHeight()
            : undefined),
          ...sheetContainerSurface(md, tokens, tokens.docked.standard.container.elevation()),
          ...sheetContentInsets(),
        },
        props.style,
      ]}
    >
      {props.dragHandle !== false
        ? (
            <SheetDragHandle
              label={props.accessibilityLabel ?? 'Drag handle'}
              testID={props.testID
                ? `${props.testID}-handle`
                : undefined}
              onPress={model.handlePress}
            />
          )
        : null}
      {model.anchored()
        ? (
            <Scroll
              testID={props.testID
                ? `${props.testID}-body`
                : undefined}
              style={sheetBodyBox()}
            >
              <View
                onLayout={({ bounds }) => model.bodyNatural.set(bounds.size.height)}
                style={{ flexDirection: 'column' }}
              >
                {props.children}
              </View>
            </Scroll>
          )
        : props.children}
    </View>
  )
}
