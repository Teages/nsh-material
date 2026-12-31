/**
 * `TimePickerDialog` — the modal time picker: the md.comp.dialog wrapper holding the headline, the
 * draft in both clocks, either picker bound to the draft, quick-pick chips and the confirm action.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerDialogProps } from './types-dialog'

import { cleanup, effect, Keyboard, keymap } from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import { createMountLatch } from '../../foundation/motion'
import { TimePickerDialogOverlay } from './dialog-overlay'

/**
 * Modal time picker: the md.comp.dialog wrapper holding the headline, the draft in both
 * clocks, either picker bound to the draft, quick-pick chips and the confirm action. Edits
 * touch only the draft, which seeds from `value` at each open; confirm commits it (an
 * `undefined` draft commits a clear) and refuses an invalid pair.
 */
export function TimePickerDialog(props: TimePickerDialogProps) {
  // The overlay mounts when opened and stays mounted until its exit animation finishes, so
  // a close always animates out. The native modal layer is held open for the whole exit
  // (`ModalSurface.open` follows `mounted`). iOS VoiceOver containment is a framework gap
  // (no `accessibilityViewIsModal`), documented, not faked.
  const { mounted, markExited } = createMountLatch(() => props.open)

  // One dismissal path for the native modal attempts, the scrim press and the
  // Cancel action: keyboard first, then the caller closes.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Escape is the ONE native attempt a focused form field swallows: the
  // platform's input editing consumes the keydown before the modal's cancel, so
  // the family keeps a focus-independent binding on top of ModalSurface's native
  // onCancel.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', dismiss, { when: 'always' })
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={dismiss}
        placement="center"
      >
        <TimePickerDialogOverlay
          {...props}
          onDismissAttempt={dismiss}
          onExited={markExited}
        />
      </ModalSurface>
    </If>
  )
}
