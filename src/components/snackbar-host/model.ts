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

import { effect, signal, untracked } from 'nsh'
import { snackbarFillsLane } from '../snackbar/placement'

export function createSnackbarHostModel(props: SnackbarHostProps) {
  const max = () => Math.max(1, Math.floor(props.maxVisible ?? 1))
  const visible = () => props.queue.slice(0, max())
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

  // The EXITING OVERLAY: id → snapshot of departed rows playing their exit.
  const exiting = signal(new Map<string, DepartingEntry>())
  // The last rendered ids with their departing mark — the safety net's mirror,
  // so a swiped row cannot come back flag-less and replay a visible exit.
  const prevRendered = new Map<string, DepartingEntry>()

  // Snapshot parent-driven departures and cancel ids that returned; `exiting` is
  // read untracked because this effect writes it. Runs after render, as the net.
  effect(() => {
    const vis = visible()
    const ids = new Set(vis.map(e => e.id))
    const current = untracked(() => exiting())
    for (const [id, rendered] of prevRendered) {
      if (!ids.has(id) && !current.has(id)) {
        exiting.update((m) => {
          const next = new Map(m)
          next.set(id, rendered)
          return next
        })
      }
    }
    let changed = false
    const next = new Map(current)
    for (const id of ids) {
      if (next.delete(id))
        changed = true
    }
    if (changed)
      exiting.set(next)
    prevRendered.clear()
    for (const e of vis) prevRendered.set(e.id, { entry: e })
  })

  const dropExited = (id: string) => {
    exiting.update((m) => {
      if (!m.has(id))
        return m
      const next = new Map(m)
      next.delete(id)
      return next
    })
  }

  /**
   * A live row's report-time capture. The swiped mark rides on both the snapshot
   * and the mirror, so a safety-net re-add can never replay a visible exit.
   */
  const depart = (entry: SnackbarEntry, swiped?: boolean) => {
    exiting.update((m) => {
      const next = new Map(m)
      next.set(entry.id, { entry, swiped })
      return next
    })
    prevRendered.set(entry.id, { entry, swiped })
  }

  const live = () => visible()
  const exitingRows = () => {
    const ids = new Set(visible().map(e => e.id))
    return [
      ...exiting().values(),
    ].filter(de => !ids.has(de.entry.id))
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

export type SnackbarHostModel = ReturnType<typeof createSnackbarHostModel>
