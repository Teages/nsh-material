/**
 * The bottom sheet's keyboard binding: Escape. (Android back and the iOS sheet swipe arrive through
 * `ModalSurface`; the scrim press, the drag and the handle are the family's pointer paths.)
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ModalBottomSheet.kt
 */

import type { BottomSheetModel } from './model'

import { cleanup, effect, keymap } from 'nsh'

/**
 * Escape is the ONE native attempt a focused form field can swallow, so the family keeps a
 * focus-independent binding. Back and the swipe arrive through `ModalSurface`.
 */
export function bindBottomSheetEscape(model: BottomSheetModel) {
  effect(() => {
    if (!model.modal() || !model.props.open)
      return
    const unbind = keymap.bind('escape', model.requestDismiss, { when: 'always' })
    cleanup(unbind)
  })
}
