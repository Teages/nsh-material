/**
 * The navigation rail's keyboard binding: Escape. (Android back and the iOS sheet swipe arrive
 * through `ModalSurface`; the scrim press is the family's pointer path.)
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import { cleanup, effect, keymap } from 'nsh'

/**
 * A focused form field swallows the native Escape, so the family keeps a focus-independent
 * binding. Back and the swipe arrive through `ModalSurface`.
 */
export function bindRailEscape(shown: () => boolean, dismiss: () => void) {
  effect(() => {
    if (!shown())
      return
    const unbind = keymap.bind('escape', dismiss, { when: 'always' })
    cleanup(unbind)
  })
}
