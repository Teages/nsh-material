/**
 * The navigation drawer's keyboard binding: Escape. (Android back and the iOS sheet swipe arrive
 * through `ModalSurface`; the scrim press and the pan are the family's pointer paths.)
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 */

import { cleanup, effect, keymap } from 'nsh'

/**
 * A focused form field swallows the native Escape, so the family keeps a focus-independent
 * binding. Back and the swipe arrive through `ModalSurface`.
 */
export function bindDrawerEscape(shown: () => boolean, dismiss: () => void) {
  effect(() => {
    if (!shown())
      return
    const unbind = keymap.bind('escape', dismiss, { when: 'always' })
    cleanup(unbind)
  })
}
