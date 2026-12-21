/**
 * The standard sheet: a permanently visible inline dock, full width up to 640dp, with the peek's
 * collapsed/expanded anchors and its own drag. The pinned `header` / `footer` slots sit around the
 * body and count toward the dock's expanded height.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{BottomSheet,SheetDefaults}.kt
 */

import type { SheetBottomTokenContract } from './tokens'
import type { BottomSheetProps } from './types'

import { Scroll, View, windowSize } from 'nsh'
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
  sheetDockMaxHeight,
  sheetPinnedBox,
} from './layout'
import { BOTTOM_SHEET_TOKENS } from './tokens'

/** The standard sheet: a permanently visible inline dock, full width up to 640dp. */
export function StandardSheet(props: BottomSheetProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const model = createDockModel(props, tokens)
  const gesture = createDockGesture(model)

  /** The dock's parts by test id: `<testID>-<part>`. */
  const partID = (part: string) => (props.testID
    ? `${props.testID}-${part}`
    : undefined)

  /** The content column the anchored dock's body wraps, to measure the body's natural height. */
  const body = (
    <View
      onLayout={({ bounds }) => model.bodyNatural.set(bounds.size.height)}
      style={{ flexDirection: 'column' }}
    >
      {props.children}
    </View>
  )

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
          ...sheetDockBox(
            model.anchored()
              ? model.shownHeight()
              : undefined,
            sheetDockMaxHeight(windowSize().height),
          ),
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
              testID={partID('handle')}
              onPress={model.handlePress}
            />
          )
        : null}
      {/* The pinned slots keep their height; the anchored dock measures them, since its expanded
          height has to fit the handle, both slots and the whole body. */}
      {props.header != null
        ? (
            <View
              testID={partID('header')}
              onLayout={({ bounds }) => model.headerBlock.set(bounds.size.height)}
              style={sheetPinnedBox()}
            >
              {props.header}
            </View>
          )
        : null}
      {/* The anchored dock's body scrolls inside the anchored height (a plain view when it does
          not scroll). */}
      {model.anchored()
        ? (
            props.scrollable === false
              ? (
                  <View testID={partID('body')} style={sheetBodyBox()}>
                    {body}
                  </View>
                )
              : (
                  <Scroll testID={partID('body')} style={sheetBodyBox()}>
                    {body}
                  </Scroll>
                )
          )
        : props.children}
      {props.footer != null
        ? (
            <View
              testID={partID('footer')}
              onLayout={({ bounds }) => model.footerBlock.set(bounds.size.height)}
              style={sheetPinnedBox()}
            >
              {props.footer}
            </View>
          )
        : null}
    </View>
  )
}
