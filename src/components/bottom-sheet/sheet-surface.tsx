/**
 * The modal surface: the scrim, the bottom-anchored card with its entrance stretch, the focus
 * sentinels around the handle and the scrolling body. Mounted fresh per open.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,SheetDefaults}.kt, tokens/{SheetBottom,Scrim}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { SheetBottomTokenContract } from './tokens'
import type { SheetSurfaceProps } from './types'

import { effect, Scroll, setAccessibilityFocus, signal, View } from 'nsh'
import { FocusTrapSentinel } from '../../foundation/focus-sentinel'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { sheetContainerSurface } from './data'
import { SheetDragHandle } from './drag-handle'
import { createSheetSurfaceGesture } from './gesture'
import {
  sheetBodyBox,
  sheetContentInsets,
  sheetModalCardBox,
  sheetModalContentBox,
} from './layout'
import { SheetScrim } from './scrim'
import { createSheetSurfaceModel } from './surface-model'
import { BOTTOM_SHEET_TOKENS } from './tokens'

/**
 * The modal surface: scrim + docked sheet. Mounted fresh per open; the scrim fades in and the
 * sheet enters by the spring on `y` from the card's first layout.
 */
export function SheetSurface(props: SheetSurfaceProps) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const md = useMaterialTheme()
  const model = createSheetSurfaceModel(props, md)
  const gesture = createSheetSurfaceGesture(model)

  // accessibility.md §Initial focus: the drag handle can be focused in the tab order. The surface
  // mounts fresh per open. Without a handle the named scrim is the first dismissal stop.
  const handleNode = signal<ViewRef | undefined>(undefined)
  const scrimNode = signal<ViewRef | undefined>(undefined)
  let focusedFirstStop = false
  let movingFocus = false
  const firstStop = () => model.hasHandle()
    ? handleNode()
    : scrimNode()
  const focusFirstStop = () => {
    const node = firstStop()
    if (movingFocus || node === undefined)
      return
    movingFocus = true
    node.focus()
    setAccessibilityFocus(node)
    movingFocus = false
  }
  effect(() => {
    if (focusedFirstStop || firstStop() === undefined)
      return
    focusedFirstStop = true
    focusFirstStop()
  })

  return (
    <>
      <SheetScrim
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        style={model.scrim.style}
        withHandle={model.hasHandle()}
        nodeRef={node => scrimNode.set(node)}
        onPress={model.requestDismiss}
      />
      <View
        testID={props.testID}
        pan={{ y: model.dragY }}
        onPanStart={gesture.panStart}
        onPanEnd={gesture.panEnd}
        onLayout={({ bounds }) => model.enterFromLayout(bounds.size.height)}
        class={props.class}
        style={[
          {
            ...sheetModalCardBox(),
            ...sheetContainerSurface(md, tokens, tokens.docked.modal.container.elevation()),
            ...sheetContentInsets(),
            transform: [
              {
                translateY: model.appliedOffset(),
              },
              {
                scaleY: model.entranceScales().surface,
              },
            ],
          },
          props.style,
        ]}
      >
        {/* The card's content, counter-scaled to the stretch above so the handle and rows keep
            their size while the surface fills the gap. */}
        <View
          style={{
            ...sheetModalContentBox(),
            transform: [
              {
                scaleY: model.entranceScales().content,
              },
            ],
          }}
        >
          {model.hasHandle()
            ? <FocusTrapSentinel onFocus={focusFirstStop} />
            : null}
          {props.dragHandle !== false
            ? (
                <SheetDragHandle
                  label={props.accessibilityLabel ?? 'Drag handle'}
                  testID={props.testID
                    ? `${props.testID}-handle`
                    : undefined}
                  nodeRef={node => handleNode.set(node)}
                  onPress={model.handlePress}
                />
              )
            : null}
          {/* The body scrolls inside the anchored height: the handle above it stays pinned and
              reachable, and a drag started on the sheet still takes the pan. */}
          <Scroll
            testID={props.testID
              ? `${props.testID}-body`
              : undefined}
            style={sheetBodyBox()}
          >
            {props.children}
          </Scroll>
          {model.hasHandle()
            ? <FocusTrapSentinel onFocus={focusFirstStop} />
            : null}
        </View>
      </View>
    </>
  )
}
