/**
 * The navigation rail's motion: the variant change's width layout animation, the overlay panel's
 * slide from the start edge, and the exit bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { LayoutAnimationConfig, Motion, MotionSpec } from 'nsh'
import type { createSpringFade, TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { createMotion, effect } from 'nsh'
import { enterOverlayFrom, exitOverlayFrom } from '../../foundation/motion'
import { springLayout } from '../../foundation/style'
import { springFrom } from '../../foundation/token/read'

/** The width is a layout frame (fast-spatial); the labels that come and go fade (fast-effects). */
export function railWidthLayout(md: BaseTheme): LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
  const fade = springLayout(springFrom(md, 'fastEffects'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
    create: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
    delete: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
  }
}

/** The overlay's slide-in from off the start edge (the rail docks at `left: 0`, so the park is the negative width). */
function railPanelEnter(timing: TimingPairing, width: number): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        -width,
        0,
      ],
    },
  }
}

/** The overlay's slide-out from `from` (a re-show may have left the channel part-way; 0 = the resting dock). */
function railPanelExit(timing: TimingPairing, width: number, from = 0): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        from,
        -width,
      ],
    },
  }
}

/** The overlay panel's entrance handle; the exit bookkeeping replays it when a re-show interrupts a close. */
export function createRailPanelMotion(md: BaseTheme, width: number): Motion {
  return createMotion({
    enter: railPanelEnter(enterOverlayFrom(md), width),
  })
}

/** Binds the overlay timeline: the scrim fade and the panel slide, with only the latest exit unmounting. */
export function bindRailPanelExit(input: {
  panel: Motion
  scrim: ReturnType<typeof createSpringFade>
  md: BaseTheme
  /** The widest container row: the panel parks fully off the start edge. */
  width: number
  /** The presentation phase: `true` shows the rail, `false` runs the exit. */
  shown: () => boolean
  /** Reports the finished exit (the presenter unmounts then). */
  onExited: () => void
}): void {
  const { panel, scrim, md, width } = input
  // `exiting` marks an exit in flight; `seq` makes only the LATEST exit unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (input.shown()) {
      seq.n++
      scrim.fadeIn()
      if (exiting) {
        exiting = false
        void panel.play(railPanelEnter(enterOverlayFrom(md), width))
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // Start the slide where the channel really is (0 for a plain close).
      const from = await panel.translateX.getValue()
      await Promise.all([
        panel.play(railPanelExit(exitOverlayFrom(md), width, from)),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !input.shown())
        input.onExited()
    })()
  })
}
