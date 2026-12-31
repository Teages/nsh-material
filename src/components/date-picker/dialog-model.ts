/**
 * The Date Picker dialogs' shell model: the open/escape presence both wrappers share (the card and
 * scrim transition both surfaces mount is `../../foundation/modal-transition`).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePickerDialog,DateInput}.kt
 */

import { cleanup, effect, Keyboard, keymap } from 'nsh'
import { createMountLatch } from '../../foundation/motion'

export function createDialogPresence(props: {
  open: boolean
  onDismiss?: () => void
}) {
  // Stays mounted until the surface's exit finishes (`onExited`), so a close always animates out.
  const { mounted, markExited } = createMountLatch(() => props.open)

  // Escape closes while open, the same path as the scrim tap (the Dialog rule: `when: "always"`).
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return { mounted, markExited }
}
