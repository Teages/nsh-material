/**
 * The List family's positional row registry: each list scope (a `List`, a `ListExpandGroup`'s
 * inner rows) numbers its rows in tree order and follows dynamic mount/unmount and layout moves.
 *
 * Rows register in body (= tree) order. Layout reports let a reordered `<Each>` settle back into
 * its visible vertical order whenever every row's frame is known and distinct; registrations
 * without layout frames keep tree order.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ListItemDefaults.kt
 *   (`segmentedShapes(index, count)`)
 */

import type { Signal } from 'nsh'
import type { ListRowScope } from './context'

import { signal } from 'nsh'

interface RowEntry {
  index: Signal<number>
  y: Signal<number | undefined>
}

export function createListRowScope(): ListRowScope {
  const entries: RowEntry[] = []
  const count = signal(0)
  const ordered = (): RowEntry[] => {
    if (entries.length <= 1)
      return [...entries]
    const ys = entries.map(entry => entry.y())
    if (ys.includes(undefined) || new Set(ys).size !== ys.length)
      return [...entries]
    return entries.slice().sort((a, b) => (a.y()!) - (b.y()!))
  }
  const recompute = () => {
    const next = ordered()
    if (count() !== next.length)
      count.set(next.length)
    next.forEach((entry, index) => {
      if (entry.index() !== index)
        entry.index.set(index)
    })
  }
  return {
    register: (options) => {
      const entry: RowEntry = {
        index: signal<number>(entries.length),
        y: signal<number | undefined>(undefined),
      }
      entries.push(entry)
      if (options?.defer !== true)
        recompute()
      return {
        index: () => entry.index(),
        count: () => count(),
        sync: recompute,
        reportLayout: (y) => {
          if (entry.y() === y)
            return
          entry.y.set(y)
          recompute()
        },
        dispose: () => {
          const at = entries.indexOf(entry)
          if (at < 0)
            return
          entries.splice(at, 1)
          recompute()
        },
      }
    },
  }
}
