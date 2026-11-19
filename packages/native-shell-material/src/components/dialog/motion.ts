/**
 * Dialog's motion layer: the card's grow-from-80% entrance and shrink-to-90% exit, the scrim's one
 * opacity spring, the full-screen surface's fade, and the exit bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DialogModel, FullScreenDialogModel } from './model'

import { createMotion, effect } from 'nsh'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

/** The card's enter: fade in while growing from 80% (no source publishes a number). */
function cardEnter(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/** The mirror-image exit: shrink to 90% (the exit never returns to 80%). */
function cardExit(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/**
 * NOTE: the hub's container-transform entry cannot be expressed here (no
 * shared-element source), and a scale would read as camera zoom.
 */
function surfaceEnter(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
    },
  }
}

/** The mirror-image exit fade. */
function surfaceExit(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
    },
  }
}

/** The card's entrance handle: the surface binds it, the exit bookkeeping plays it both ways. */
export function createDialogCardMotion(md: BaseTheme): Motion {
  return createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })
}

// Scrim: one opacity spring on the default-effects token (androidx's
// ScrimAlphaAnimation; not the enter/exit pairings, which snap an opacity).
export function createDialogScrimMotion(md: BaseTheme) {
  return createSpringFade('defaultEffects', md)
}

/** The full-screen surface's entrance handle. */
export function createFullScreenSurfaceMotion(md: BaseTheme): Motion {
  return createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
  })
}

export function bindDialogExit(model: DialogModel) {
  const { card, scrim, md, props } = model
  // `exiting` marks an exit in flight; `seq` invalidates stale exits so only
  // the LATEST may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        // The re-enter reverses from the held progress, not the spec's first frame.
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // The exit starts where the channels really are: a close during the
      // enter reverses the held progress instead of jumping to rest.
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })
}

export function bindFullScreenExit(model: FullScreenDialogModel) {
  const { surface, md, props } = model
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          surface.play(await specFromCurrent(surface, surfaceEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await surface.play(await specFromCurrent(surface, surfaceExit(exitOverlayFrom(md))))
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })
}
