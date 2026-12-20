/**
 * The modal drawer's pan-to-dismiss gesture: a leftward fling or a drag past the distance walks the
 * scrim-tap path, and anything less springs back with the release velocity.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { PanEvent } from 'nsh'
import type { DrawerSlide } from './motion'

import { Keyboard } from 'nsh'
import { SWIPE_DISMISS_DISTANCE, SWIPE_DISMISS_VELOCITY } from '../../foundation/motion'

/** The panel's pan-end handler, bound to the slide's own channel. */
export function bindDrawerPanDismiss(input: {
  panel: DrawerSlide
  /** The sheet's width: the dismiss distance is a fraction of it. */
  width: number
  /** Whether the drawer shows: the exit owns the channel once it does not. */
  open: () => boolean
  onDismiss: () => void
}): (e: PanEvent) => void {
  // NOTE: the swipe thresholds are engineering approximations (the spec sets no
  // numbers). Only the CLOSING direction can dismiss (a leftward fling or a drag
  // past the distance walks the scrim-tap path); anything less springs back with
  // the release velocity. A dismissing fling hands that velocity to the exit, which
  // then starts from where the channel was released instead of jumping.
  return (e) => {
    const velocity = Number.isFinite(e.velocity.x)
      ? e.velocity.x
      : undefined
    if (!input.open())
      return
    const dragged = (e.value?.x ?? 0) < -input.width * SWIPE_DISMISS_DISTANCE
    if (!e.cancelled && (dragged || (velocity ?? 0) < -SWIPE_DISMISS_VELOCITY)) {
      if (velocity !== undefined)
        input.panel.fling(velocity)
      Keyboard.dismiss()
      input.onDismiss()
      // A caller that kept the drawer open (no `onDismiss`, or a refused one) gets the
      // panel back from where it was released — at rest speed: the fling pointed away.
      if (input.open())
        input.panel.settle()
      return
    }
    void input.panel.settle(velocity)
  }
}
