/**
 * Dialog's keyboard input: the family's focus-independent Escape binding, shared by both variants
 * (their native attempts — back, swipe — stay the platform's).
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 */

import { cleanup, effect, keymap } from 'nsh'

// NOTE: a focused form field swallows the native Escape (input editing
// consumes the keydown before the modal's cancel), so the family keeps a
// focus-independent binding; nesting keeps the newest dialog's binding.
// Back/swipe are native.
export function bindDialogDismissKeys(open: () => boolean, dismiss: () => void) {
  effect(() => {
    if (!open())
      return
    const unbind = keymap.bind('escape', dismiss, { when: 'always' })
    cleanup(unbind)
  })
}
