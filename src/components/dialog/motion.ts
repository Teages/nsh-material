/**
 * Dialog's full-screen variant's motion layer: the surface's fade and the exit bookkeeping that
 * reports the unmount (the basic card's transition is `../../foundation/modal-transition`).
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FullScreenDialogModel } from './model'

import { createMotion, effect } from 'nsh'
import { enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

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

/** The full-screen surface's entrance handle. */
export function createFullScreenSurfaceMotion(md: BaseTheme): Motion {
  return createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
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
