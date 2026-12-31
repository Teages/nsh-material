/**
 * The event log: what the subject calls back, the latest shown as text under
 * it and every one passed on as it happens, so a person, a test or an agent
 * reads an interaction's result without writing a demo for it.
 */

import { linkedSignal } from 'nsh'

export interface PlaygroundEvents {
  /** Records one callback the subject fired: its name and what it carried. */
  emit: (name: string, detail?: unknown, instance?: string) => void
}

/** What each event also goes to, unfolded: the embedding page, a test's handlers. */
export type EventSink = (event: { name: string, detail?: unknown, instance?: string }) => void

interface Entry {
  id: number
  text: string
  count: number
}

export interface EventLog extends PlaygroundEvents {
  /** The recorded lines, oldest first; a run of one line folds into a single `line ×n`. */
  lines: () => { id: number, text: string }[]
  clear: () => void
}

/** The lines kept: the latest interactions, never the whole history of a drag. */
const CAPACITY = 6

function formatDetail(detail: unknown): string {
  if (detail === undefined)
    return ''
  if (typeof detail === 'object' && detail !== null)
    return JSON.stringify(detail)
  return String(detail)
}

export function createEventLog(sink?: EventSink, resetKey?: () => unknown): EventLog {
  // The reset key re-arms the log to empty: a fresh view, remount or remounting
  // knob starts over without an effect writing the signal.
  const entries = linkedSignal<Entry[]>(() => {
    resetKey?.()
    return []
  })
  let next = 1
  return {
    emit(name, detail, instance) {
      sink?.({ name, detail, instance })
      const arg = formatDetail(detail)
      const body = arg === ''
        ? name
        : `${name} ${arg}`
      // An example's instances log under their captions.
      const text = instance === undefined
        ? body
        : `${body}@${instance}`
      entries.update((list) => {
        const last = list[list.length - 1]
        if (last && last.text === text) {
          return [
            ...list.slice(0, -1),
            { ...last, count: last.count + 1 },
          ]
        }
        return [
          ...list.slice(-(CAPACITY - 1)),
          { id: next++, text, count: 1 },
        ]
      })
    },
    lines: () => entries().map(entry => ({
      id: entry.id,
      text: entry.count > 1
        ? `${entry.text} ×${entry.count}`
        : entry.text,
    })),
    clear: () => entries.set([]),
  }
}
