/**
 * The side sheet's keyboard binding: Escape. (Android back and the iOS sheet swipe arrive through
 * `ModalSurface`; the scrim press and the close control are the family's pointer paths.)
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { SideSheetOverlayModel } from './model'

import { cleanup, effect, keymap } from 'nsh'

/**
 * A focused form field swallows the native Escape, so the family keeps a focus-independent
 * binding. Back and the swipe arrive through `ModalSurface`.
 */
export function bindSideSheetEscape(model: SideSheetOverlayModel) {
  effect(() => {
    if (!model.open())
      return
    const unbind = keymap.bind('escape', model.requestDismiss, { when: 'always' })
    cleanup(unbind)
  })
}
