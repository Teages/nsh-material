/**
 * The drawer panel's motion: the slide from off the leading edge, the overshoot stretch that keeps
 * the scrim off the panel's edge, and the exit bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { createSpringFade, TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { createMotion, effect } from 'nsh'
import { enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

const offscreen = (width: number) => -width

/** The panel's enter: from off the leading edge to rest, at the enter pairing. */
function panelEnter(timing: TimingPairing, width: number): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        offscreen(width),
        0,
      ],
    },
  }
}

/** The panel's exit: back to the off-screen park; the start frame rides `specFromCurrent`. */
function panelExit(timing: TimingPairing, width: number): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        0,
        offscreen(width),
      ],
    },
  }
}

/** The panel's entrance handle; the exit bookkeeping replays it when a re-open interrupts a close. */
export function createDrawerPanelMotion(md: BaseTheme, width: number): Motion {
  return createMotion({
    enter: panelEnter(enterOverlayFrom(md), width),
  })
}

/**
 * The panel's overshoot stretch and the content's exact counter-scale.
 *
 * androidx's horizontalScaleUp/Down: the settle spring overshoots the open position,
 * and a plain translate would leave a strip of scrim at the leading edge. Stretch from
 * the TRAILING edge and counter-scale the content (LTR only; a negative `x` is clamped).
 */
export function drawerStretchScale(panel: Motion, width: number) {
  if (width <= 0)
    return { panel: 1, content: 1 }
  const overflow = panel.translateX.interpolate({
    inputRange: [0, width],
    outputRange: [0, width],
  })
  return {
    panel: overflow.div(width).add(1),
    // w / (w + x), the exact reciprocal: a linear interpolation would leave a
    // fraction of the content stretch in.
    content: overflow.div(overflow.add(width)).mul(-1).add(1),
  }
}

/** Binds the overlay timeline: the scrim fade and the panel slide, with only the latest exit unmounting. */
export function bindDrawerPanelExit(input: {
  panel: Motion
  scrim: ReturnType<typeof createSpringFade>
  md: BaseTheme
  width: number
  /** Whether the drawer shows; `false` runs the exit. */
  open: () => boolean
  /** Reports the finished exit (the overlay unmounts then). */
  onExited: () => void
}): void {
  const { panel, scrim, md, width } = input
  // `exiting` marks an exit in flight (a re-open reverses from the held progress);
  // `seq` makes only the LATEST exit unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (input.open()) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          panel.play(await specFromCurrent(panel, panelEnter(enterOverlayFrom(md), width)))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // Start where the channels really are (a drag or a close mid-enter holds
      // partial progress) instead of jumping.
      await Promise.all([
        panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md), width))),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !input.open())
        input.onExited()
    })()
  })
}
