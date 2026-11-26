/**
 * The Side sheet's content column: the header row, the scrolling body, the optional divider, the
 * action row and the modal's Tab-cycle sentinels.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { ViewRef } from 'nsh'
import type { SideSheetFocusNodes } from './model'
import type { SideSheetTokenContract } from './tokens'
import type { SideSheetProps } from './types'

import { Scroll, View } from 'nsh'
import { FocusTrapSentinel } from '../../foundation/focus-sentinel'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SideSheetActions } from './actions'
import { sideSheetFocusFirst, sideSheetFocusLast } from './focus'
import { SideSheetHeader } from './header'
import { sideSheetBodyInsets, sideSheetDividerBox } from './layout'
import { createSideSheetModel } from './model'
import { SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS } from './tokens'

export function SideSheetContent(props: SideSheetProps & {
  /** Cycle Tab inside the sheet (the modal overlay). */
  trapFocus?: boolean
  /** The overlay's close ref, so a re-open can focus it again. */
  closeRef?: (node: ViewRef) => void
}) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  const md = useMaterialTheme()
  const model = createSideSheetModel(props, tokens, md)
  // Refs assigned from JSX callbacks. The body runs once; the closures
  // below read the current nodes when Tab arrives.
  const nodes: SideSheetFocusNodes = { actions: [] }

  return (
    <>
      {props.trapFocus === true
        ? <FocusTrapSentinel onFocus={() => sideSheetFocusLast(props, nodes)} />
        : null}
      <SideSheetHeader
        model={model}
        nodes={nodes}
        closeRef={props.closeRef}
      />
      <Scroll style={{ flex: 1 }}>
        <View style={sideSheetBodyInsets()}>
          {props.children}
        </View>
      </Scroll>
      {props.divider === true
        ? (
            <View
              testID={model.id('divider')}
              style={{
                ...sideSheetDividerBox(),
                backgroundColor: tokens.docked.divider.color(),
              }}
            />
          )
        : null}
      {props.actions && props.actions.length > 0
        ? <SideSheetActions model={model} nodes={nodes} />
        : null}
      {props.trapFocus === true
        ? <FocusTrapSentinel onFocus={() => sideSheetFocusFirst(props, nodes)} />
        : null}
    </>
  )
}
