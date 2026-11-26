/**
 * The full-screen dialog root (`FullScreenDialog`): the mount latch, the family's dismissal path and
 * Escape binding over the native modal surface, with `./full-screen-surface` as its content.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { FullScreenDialogProps } from './types'

import { ModalSurface } from '../../foundation/modal-surface'
import { FullScreenSurface } from './full-screen-surface'
import { bindDialogDismissKeys } from './keys'
import { createDismiss, createMountLatch } from './model'

/**
 * The hub's second dialog variant: a full-bleed task surface with a 56dp header,
 * an optional divider and content.
 *
 * NOTE: androidx ships no full-screen dialog composable in the pinned snapshot.
 */
export function FullScreenDialog(props: FullScreenDialogProps) {
  const mounted = createMountLatch(() => props.open)
  const dismiss = createDismiss(props)

  bindDialogDismissKeys(() => props.open, dismiss)

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={dismiss}
        placement="center"
      >
        <FullScreenSurface {...props} onExited={() => mounted.set(false)} />
      </ModalSurface>
    </If>
  )
}
