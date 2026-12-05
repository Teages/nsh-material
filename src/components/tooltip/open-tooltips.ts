/**
 * The single open tooltip slot (guidelines §Behavior: "Triggering a new tooltip immediately closes
 * any other open tooltip"), shared by plain and rich instances. The map is not a signal, so closing
 * another tooltip never feeds back into the effect that just registered.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

const closers = new Map<number, () => void>()
let nextId = 0

/** Takes the slot, closes every other shown tooltip, and returns an idempotent release. */
export function holdTooltip(close: () => void): () => void {
  const id = nextId++
  for (const [other, closeOther] of [...closers]) {
    if (other !== id)
      closeOther()
  }
  closers.set(id, close)
  let released = false
  return () => {
    if (released)
      return
    released = true
    closers.delete(id)
  }
}
