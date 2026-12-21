/**
 * The basic dialog root (`Dialog`): the mount latch, the family's dismissal path and Escape binding
 * over the native modal surface, with `./surface` as the content it holds open.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { DialogProps } from './types'

import { ModalSurface } from '../../foundation/modal-surface'
import { bindDialogDismissKeys } from './keys'
import { createDismiss, createMountLatch } from './model'
import { DialogSurface } from './surface'

/** Keeps a content-wide card off a narrow screen's edges. */
const CARD_SIDE_INSET = 24

export function Dialog(props: DialogProps) {
  const mounted = createMountLatch(() => props.open)
  const dismiss = createDismiss(props)

  bindDialogDismissKeys(() => props.open, dismiss)

  const onExited = () => {
    mounted.set(false)
    const returnFocus = props.returnFocus
    if (returnFocus === undefined)
      return
    // After the unmount commit: the trigger it points at may have been out of
    // the focus scope while the modal layer was still mounted.
    setTimeout(() => {
      if (!props.open)
        returnFocus()
    }, 0)
  }

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={dismiss}
        placement="center"
        // 24dp bounds the card off the window edges.
        style={{ padding: CARD_SIDE_INSET }}
      >
        <DialogSurface {...props} onExited={onExited} />
      </ModalSurface>
    </If>
  )
}
