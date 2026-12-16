/**
 * The single open tooltip slot (guidelines §Behavior: "Triggering a new tooltip immediately closes
 * any other open tooltip"), shared by plain and rich instances. The map is not a signal, so closing
 * another tooltip never feeds back into the effect that just registered.
 *
 * The slot also remembers when it was last given up: a hover that comes while a tooltip is shown,
 * or just after one closed, is the pointer moving on from one tooltip to the next (guidelines'
 * hand-off clip) — `isTooltipWarm` lets that reveal skip its `delay`.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

const closers = new Map<number, () => void>()
let nextId = 0
/** When a shown tooltip last gave the slot up; undefined until one has. */
let lastClosedAt: number | undefined

/**
 * How long after a tooltip closed the next hover is still a hand-off rather than a fresh reveal
 * (engineering value: the hub publishes none). Within it a `delay` is skipped.
 */
export const TOOLTIP_WARM_WINDOW_MS = 300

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
    lastClosedAt = Date.now()
  }
}

/** Whether a hover reveal is a hand-off: a tooltip is shown now, or one closed within `windowMs`. */
export function isTooltipWarm(windowMs: number = TOOLTIP_WARM_WINDOW_MS): boolean {
  return closers.size > 0
    || (lastClosedAt !== undefined && Date.now() - lastClosedAt <= windowMs)
}
