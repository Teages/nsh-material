/**
 * SearchView's surface motion: the fade-and-rise entrance, its reversed exit, and the exit
 * bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SearchViewModel } from './model'

import { createMotion, effect } from 'nsh'
import { enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

const SURFACE_RISE = -8

// NOTE: Without shared geometry from the entry bar, the view approximates expansion with a fade and short slide.
function surfaceEnter(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      translateY: [SURFACE_RISE, 0],
    },
  }
}

function surfaceExit(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      translateY: [0, SURFACE_RISE],
    },
  }
}

// TODO(nsh): Parallel springs can time out and discard a press-triggered mount
// — remove the keyframed workaround when those springs can start within the mount budget.
export function createSearchSurfaceMotion(md: BaseTheme): Motion {
  return createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
  })
}

export function bindSearchSurfaceExit(model: SearchViewModel, surface: Motion) {
  const { props, md } = model
  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open reverses from the held
  // progress); `seq` invalidates stale exits — only the LATEST may report the unmount.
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
