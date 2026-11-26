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

import type { Motion, PanEvent } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { Keyboard } from 'nsh'
import {
  springPresetFrom,
  springTo,
  SWIPE_DISMISS_DISTANCE,
  SWIPE_DISMISS_VELOCITY,
} from '../../foundation/motion'

/** The sheet's pan-end handler bound to the slide's own channel. */
export function bindDrawerPanDismiss(input: {
  panel: Motion
  /** The sheet's width: the dismiss distance is a fraction of it. */
  width: number
  md: BaseTheme
  onDismiss: () => void
}): (e: PanEvent) => void {
  // NOTE: the swipe thresholds are engineering approximations (the spec sets no
  // numbers). Only the CLOSING direction can dismiss (a leftward fling or a drag
  // past the distance walks the scrim-tap path); anything less springs back with
  // the release velocity, and the exit below starts from the channel's current value.
  return (e) => {
    const settle = () =>
      springTo(input.panel.translateX, 0, {
        ...springPresetFrom(input.md, 'defaultSpatial'),
        velocity: e.velocity.x,
      })
    if (e.cancelled)
      return settle()
    const dragged = (e.value?.x ?? 0) < -input.width * SWIPE_DISMISS_DISTANCE
    if (dragged || e.velocity.x < -SWIPE_DISMISS_VELOCITY) {
      Keyboard.dismiss()
      input.onDismiss()
      return
    }
    settle()
  }
}
