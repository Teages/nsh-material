/**
 * SwipeToDismiss's settle bookkeeping: one settle in flight at a time, a newer settle or a landing
 * at rest superseding the one before it, and the one report — `onDismiss` — made only by the
 * fly-off spring that LANDED (androidx SwipeToDismissBox: `onDismiss` once `animateToDismissed`
 * completes; a stopped spring is no dismissal).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/SwipeToDismissBox.kt
 */

import type { SwipeDismissDirection, SwipeToDismissProps } from './types'

/** The fly-off/return motion: resolves `{ finished }` — `false` when something stopped it (nsh `spring`). */
export type SwipeSettleSpring = (to: number, velocity: number) => Promise<{ finished: boolean }>

/**
 * `spring` is the component's own (its animated value bound to the theme's spring), so the report
 * rule is driven without an app. `props.onDismiss` is read when the spring lands, never captured.
 */
export function createSwipeSettle(
  props: Pick<SwipeToDismissProps, 'onDismiss'>,
  spring: SwipeSettleSpring,
) {
  /** The settle in flight, by its own identity: a newer settle or a reset replaces it. */
  let flight: { target: SwipeDismissDirection | 'back' } | null = null
  return {
    /** Whether a settle is in flight: the drag claims no new gesture meanwhile. */
    isSettling: () => flight !== null,
    /** Springs to `to`: 0 is the return home, a signed distance the fly-off toward that side. */
    settle(to: number, velocity: number) {
      const target: SwipeDismissDirection | 'back'
        = to === 0
          ? 'back'
          : to > 0
            ? 'startToEnd'
            : 'endToStart'
      // This settle's own token: the report is its own to make, and no other settle's to retire —
      // a spring stopped by a newer settle of the SAME side resolves after it took over.
      const own = { target }
      flight = own
      void spring(to, velocity).then(({ finished }) => {
        // Superseded: a newer settle owns the report now, or a reset landed the row at rest.
        if (flight !== own)
          return
        flight = null
        // Only the spring that landed flies the row off; one stopped on the way reports nothing.
        if (finished && target !== 'back')
          props.onDismiss?.(target)
      })
    },
    /** Lands the row at rest at once, retiring the settle in flight (its late result is inert). */
    reset() {
      flight = null
    },
  }
}
