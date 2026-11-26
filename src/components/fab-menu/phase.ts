/**
 * The FAB menu's open/close phase bookkeeping: the mount window the rows' leave stagger keeps the
 * column alive for, and the sequence number that invalidates a stale leave.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { FabMenuProps } from './types'
import { effect, signal } from 'nsh'

export function createFabMenuPhase(props: FabMenuProps, web: boolean) {
  // Exit bookkeeping: the column stays mounted until the rows' leave stagger
  // lands. `exitSeq` invalidates stale leaves; `phaseAt` lets an interrupted
  // phase reverse from the reveal line's current position instead of replaying.
  const mounted = signal(false)
  const exiting = signal(false)
  let exitSeq = 0
  let phaseAt = 0
  effect(() => {
    if (web)
      return
    phaseAt = Date.now()
    if (props.open && !props.disabled) {
      exitSeq++
      exiting.set(false)
      mounted.set(true)
      return
    }
    if (!mounted())
      return
    if (props.items.length === 0) {
      exiting.set(false)
      mounted.set(false)
      return
    }
    exiting.set(true)
  })
  const reportExit = (s: number) => {
    if (s === exitSeq)
      mounted.set(false)
  }
  return {
    mounted,
    exiting,
    /** The phase sequence the rows capture, so only the latest leave may unmount. */
    exitSeq: () => exitSeq,
    /** When the current phase started: an interrupted phase plays only the reveal line's remainder. */
    phaseAt: () => phaseAt,
    reportExit,
  }
}
