/**
 * The Side sheet's motion layer: the modal panel's slide from past the trailing edge, the scrim's
 * one opacity spring, and the exit bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { createMotion, effect } from 'nsh'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

/** The modal sheet's off-screen park: its full width past the trailing edge. */
const offscreen = (width: number) => width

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

/** The panel's entrance handle: the exit bookkeeping plays the same channel both ways. */
export function createSideSheetPanelMotion(md: BaseTheme, width: number): Motion {
  return createMotion({
    enter: panelEnter(enterOverlayFrom(md), width),
  })
}

// Scrim: one opacity spring on the default-effects token (androidx's
// ScrimAlphaAnimation; not the enter/exit pairings, which snap an opacity).
export function createSideSheetScrimMotion(md: BaseTheme) {
  return createSpringFade('defaultEffects', md)
}

/** What the exit bookkeeping reads: the surface's reads, both handles and the unmount report. */
export interface SideSheetExitInput {
  md: BaseTheme
  open: () => boolean
  /** An accessor: an exit uses the current width (the entrance kept the mounted one). */
  width: () => number
  panel: Motion
  scrim: ReturnType<typeof createSideSheetScrimMotion>
  onExited: () => void
}

export function bindSideSheetExit(input: SideSheetExitInput) {
  const { md, open, width, panel, scrim, onExited } = input
  // A re-open mid-exit reverses from the held progress; `seq` lets only the
  // LATEST exit report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (open()) {
      seq.n++
      scrim.fadeIn()
      if (exiting) {
        exiting = false
        void (async () => {
          panel.play(await specFromCurrent(panel, panelEnter(enterOverlayFrom(md), width())))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md), width()))),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !open())
        onExited()
    })()
  })
}
