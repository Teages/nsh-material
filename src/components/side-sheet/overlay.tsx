/**
 * The mounted modal Side sheet: the native modal surface holding the scrim, the sliding panel and
 * the dock, with the overlay's motion and focus bindings.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { SideSheetTokenContract } from './tokens'
import type { SideSheetOverlayProps } from './types'

import { View } from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SideSheetContent } from './content'
import { SideSheetDock } from './dock'
import { bindSideSheetOpenFocus } from './focus'
import { bindSideSheetEscape } from './keys'
import { sideSheetPanelBox } from './layout'
import { createSideSheetOverlayModel } from './model'
import { bindSideSheetExit } from './motion'
import { SideSheetScrim } from './scrim'
import { SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS } from './tokens'

/** The modal overlay: 32% scrim + the sheet docked to the trailing edge. */
export function SideSheetOverlay(props: SideSheetOverlayProps) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  const md = useMaterialTheme()
  const model = createSideSheetOverlayModel(props, { tokens, md })

  bindSideSheetOpenFocus(model)
  bindSideSheetEscape(model)
  bindSideSheetExit(model)

  return (
    <ModalSurface
      open
      onDismissAttempt={model.requestDismiss}
      placement="side-end"
    >
      <>
        <SideSheetScrim
          model={model}
          style={model.scrim.style}
          onPress={model.requestDismiss}
        />
        <View
          style={[
            sideSheetPanelBox(),
            model.panel.style,
          ]}
        >
          <SideSheetDock model={model}>
            <SideSheetContent
              {...props}
              trapFocus
              onDismiss={model.requestDismiss}
              closeRef={node => model.closeNode.set(node)}
            />
          </SideSheetDock>
        </View>
      </>
    </ModalSurface>
  )
}
