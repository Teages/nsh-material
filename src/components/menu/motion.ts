/**
 * Menu's panel motion: the entrance that grows from 90% about the anchor-touching edge,
 * its reversed exit, and the exit bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { MenuModel } from './model'

import { createMotion, effect } from 'nsh'
import { enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

/** The panel's enter: fades in while growing from 90% about the anchor-touching edge. */
function panelEnter(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.9, 1],
    },
  }
}

/** The panel's exit: the entrance reversed. */
function panelExit(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/** The panel's entrance handle: the surface binds it, the exit bookkeeping plays it both ways. */
export function createMenuPanelMotion(md: BaseTheme): Motion {
  return createMotion({
    enter: panelEnter(enterOverlayFrom(md)),
  })
}

export function bindMenuPanelExit(model: MenuModel) {
  const { panel, md, props } = model
  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open reverses from the
  // held progress); `seq` invalidates stale exits — only the LATEST may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          panel.play(await specFromCurrent(panel, panelEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md))))
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })
}
