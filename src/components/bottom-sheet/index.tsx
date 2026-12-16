/**
 * MD3 bottom sheets: one container row set for both variants — a modal scrim
 * overlay and a standard inline dock, each with a draggable 32×4 handle.
 *
 * The family is split by layer: `types` (props + the anchor state), `data` (the token-tree
 * reads), `geometry`/`layout` (pure value and placement math), `model`/`surface-model`/`dock-model`
 * (signals + the reads they combine with), `keys`/`gesture` (keyboard and pointer input) and one
 * file per rendered layer (`scrim`, `drag-handle`, `sheet-surface`, `standard-sheet`). This file
 * owns the mount/anchor state, composes those layers and preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt, tokens/{SheetBottom,Scrim}Tokens.kt
 *
 * UNIMPLEMENTED(role, platform limitation): nsh's AccessibilityRole has no
 * `dialog`/`alertdialog` and the hub names no container role, so a modal surface has
 * no role to declare. REJECTED(nsh/base Sheet, 0.6.0): its motion is fixed inside the
 * crate and takes no spec, so it would replace the theme's expressive spring.
 */

import type { BottomSheetProps } from './types'

import { effect, untracked } from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import { bindBottomSheetEscape } from './keys'
import { createBottomSheetModel } from './model'
import { SheetSurface } from './sheet-surface'
import { StandardSheet } from './standard-sheet'

export { bottomSheetDragTarget, SHEET_POSITIONAL_THRESHOLD, SHEET_VELOCITY_THRESHOLD } from './geometry'
export type {
  BottomSheetDragAnchors,
  BottomSheetDragInput,
  BottomSheetDragTargetValue,
} from './geometry'
export * from './tokens'
export type { BottomSheetProps, BottomSheetVariant } from './types'

export function BottomSheet(props: BottomSheetProps) {
  const model = createBottomSheetModel(props)

  bindBottomSheetEscape(model)

  // The sheet enters from below on a FRESH open: parked off-screen, then sprung up once the
  // card has measured itself. A re-open DURING the exit reverses from where the slide sits.
  effect(() => {
    if (!model.modal() || !props.open)
      return
    if (!untracked(() => model.mounted())) {
      model.anchor.set(model.initialAnchor())
      model.naturalHeight.set(0)
      model.mounted.set(true)
    }
  })

  return (
    <>
      <If when={!model.modal()}>
        <StandardSheet {...props} />
      </If>
      <If when={model.modal()}>
        <If when={model.mounted()}>
          {/* The native modal layer holds the surface for the whole exit (`open` follows
              `mounted`), so a close always animates out inside it. */}
          <ModalSurface
            open={model.mounted()}
            onDismissAttempt={model.requestDismiss}
            placement="bottom"
          >
            <SheetSurface
              {...props}
              anchor={model.anchor}
              naturalHeight={model.naturalHeight}
              onRequestDismiss={model.requestDismiss}
              onExited={() => model.mounted.set(false)}
            />
          </ModalSurface>
        </If>
      </If>
    </>
  )
}
