/**
 * The FAB menu's open/close phase bookkeeping: the mount window the rows' leave stagger keeps the
 * column alive for, and the sequence number that invalidates a stale leave.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { FabMenuProps } from './types'
import { computed, signal } from 'nsh'

interface FabMenuPhaseState {
  mounted: boolean
  exiting: boolean
  exitSeq: number
  phaseAt: number
}

export function createFabMenuPhase(props: FabMenuProps, web: boolean) {
  // Exit bookkeeping: the column stays mounted until the rows' leave stagger
  // lands. `exitSeq` invalidates stale leaves; `phaseAt` lets an interrupted
  // phase reverse from the reveal line's current position instead of replaying.
  const reported = signal(0)
  const state = computed<FabMenuPhaseState>((prev) => {
    if (web) {
      return prev ?? {
        mounted: false,
        exiting: false,
        exitSeq: 0,
        phaseAt: 0,
      }
    }
    const isOpen = Boolean(props.open && !props.disabled)
    if (isOpen) {
      return {
        mounted: true,
        exiting: false,
        exitSeq: (prev?.exitSeq ?? 0) + 1,
        phaseAt: Date.now(),
      }
    }
    if (prev === undefined || !prev.mounted) {
      return {
        mounted: false,
        exiting: false,
        exitSeq: prev?.exitSeq ?? 0,
        phaseAt: Date.now(),
      }
    }
    if (props.items.length === 0) {
      return {
        mounted: false,
        exiting: false,
        exitSeq: prev.exitSeq,
        phaseAt: Date.now(),
      }
    }
    const reportedSeq = reported()
    if (reportedSeq === prev.exitSeq && prev.exitSeq > 0) {
      return {
        mounted: false,
        exiting: false,
        exitSeq: prev.exitSeq,
        phaseAt: Date.now(),
      }
    }
    return {
      mounted: true,
      exiting: true,
      exitSeq: prev.exitSeq,
      phaseAt: Date.now(),
    }
  })
  const reportExit = (s: number) => {
    if (s === state().exitSeq)
      reported.set(s)
  }
  return {
    mounted: () => state().mounted,
    exiting: () => state().exiting,
    /** The phase sequence the rows capture, so only the latest leave may unmount. */
    exitSeq: () => state().exitSeq,
    /** When the current phase started: an interrupted phase plays only the reveal line's remainder. */
    phaseAt: () => state().phaseAt,
    reportExit,
  }
}
