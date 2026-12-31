/**
 * The host's reactive read model: the visible queue slice, the lane's width rule and the exiting
 * overlay that keeps a departed row mounted through its exit. Every member is a closure over the
 * SAME props object — the component body runs once, so a style expression is where a read becomes
 * a dependency. Placement math stays out: the render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import type { DepartingEntry, SnackbarEntry, SnackbarHostProps } from './types'

import { computed, signal } from 'nsh'
import { snackbarFillsLane } from '../snackbar/placement'

interface HostExitAction {
  kind: 'depart' | 'drop'
  id: string
  snapshot?: DepartingEntry
}

interface HostExitState {
  /** Last live-row snapshots: the mirror that turns a parent-driven removal into an exit. */
  rendered: Map<string, DepartingEntry>
  /** Departed rows currently playing their exit. */
  exiting: Map<string, DepartingEntry>
  /** How many explicit actions have been folded in. */
  applied: number
}

export function createSnackbarHostModel(props: SnackbarHostProps) {
  const max = () => Math.max(1, Math.floor(props.maxVisible ?? 1))
  const visible = () => props.queue.slice(0, max())
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

  // Explicit report-time departures and exit completions, folded into the exit
  // snapshot below. Keeping the fold pure avoids writing state from an effect.
  const actions = signal<HostExitAction[]>([])
  const emitAction = (action: HostExitAction) => {
    actions.update(list => [...list, action])
  }

  // The EXITING OVERLAY: id → snapshot of departed rows playing their exit.
  const state = computed<HostExitState>((prev) => {
    const rendered = new Map(prev?.rendered ?? [])
    const exiting = new Map(prev?.exiting ?? [])
    const vis = visible()
    const ids = new Set(vis.map(e => e.id))
    const list = actions()
    let applied = prev?.applied ?? 0
    for (; applied < list.length; applied++) {
      const action = list[applied]
      if (action.kind === 'drop') {
        exiting.delete(action.id)
        continue
      }
      if (action.snapshot === undefined)
        continue
      rendered.set(action.id, action.snapshot)
      // A swiped row is already off-screen: nothing to animate, and it must
      // not replay a visible exit if it later leaves the live slice.
      if (action.snapshot.swiped)
        exiting.delete(action.id)
      else
        exiting.set(action.id, action.snapshot)
    }
    // Snapshot parent-driven departures; a row that returned cancels its exit.
    for (const [id, snapshot] of rendered) {
      if (!ids.has(id) && !snapshot.swiped && !exiting.has(id))
        exiting.set(id, snapshot)
    }
    for (const id of ids)
      exiting.delete(id)
    // Move the mirror to the current live slice (preserving a swiped mark).
    for (const id of rendered.keys()) {
      if (!ids.has(id))
        rendered.delete(id)
    }
    for (const entry of vis) {
      const prior = rendered.get(entry.id)
      rendered.set(
        entry.id,
        prior?.swiped === true
          ? { entry, swiped: true }
          : { entry },
      )
    }
    return { rendered, exiting, applied }
  })

  const dropExited = (id: string) => {
    emitAction({ kind: 'drop', id })
  }

  /**
   * A live row's report-time capture. The swiped mark rides on both the snapshot
   * and the mirror, so a safety-net re-add can never replay a visible exit.
   */
  const depart = (entry: SnackbarEntry, swiped?: boolean) => {
    emitAction({
      kind: 'depart',
      id: entry.id,
      snapshot: { entry, swiped },
    })
  }

  const live = () => visible()
  const exitingRows = () => {
    const ids = new Set(visible().map(e => e.id))
    return Array.from(state().exiting.values())
      .filter(de => !ids.has(de.entry.id))
  }

  return {
    live,
    exitingRows,
    fill,
    /** The lane's laid-out width, which the compact fill rule reads. */
    setLaneWidth(width: number) {
      if (width !== laneWidth())
        laneWidth.set(width)
    },
    depart,
    dropExited,
  }
}
