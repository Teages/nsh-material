/**
 * The navigation drawer's Escape binding: the modal's keyboard dismissal, walking the scrim-tap
 * path while the overlay is open.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import { cleanup, effect, Keyboard, keymap } from 'nsh'

/** Binds Escape to the drawer's dismiss path while the modal overlay shows. */
export function bindDrawerEscape(input: {
  /** The modal variant (only it owns the overlay). */
  modal: () => boolean
  open: () => boolean
  onDismiss: () => void
}): void {
  // Escape walks the scrim-tap path. `when: 'always'` is required: the default drops
  // Escape while a focused input holds the keyboard (keymap.rs `edits_text`).
  effect(() => {
    if (!input.modal() || !input.open())
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        input.onDismiss()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })
}
