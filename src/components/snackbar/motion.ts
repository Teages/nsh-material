/**
 * Snackbar's motion: the alpha spring plus the rise/fall spring, and the exit bookkeeping that
 * reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SnackbarPillProps } from './types'

import { Animated, createMotion, effect } from 'nsh'
import { springTo } from '../../foundation/motion'
import { springConfigFrom } from '../../foundation/token/read'

/**
 * NOTE: the hub publishes no displacement, so this travel stands in for
 * androidx's 0.8→1 scale (a scale needs a shared transform origin an
 * absolutely-positioned pill does not have).
 */
const SLIDE = 64

/**
 * The snackbar's motion: an alpha spring (fastEffects) and a rise/fall spring
 * (fastSpatial), one spec per channel both ways, so an interrupted close/open
 * continues from the current value and velocity. `atRest`: born on screen (the
 * host's DEPARTING snapshots) and only ever exits.
 */
export function createSnackbarMotion(
  opts: { atRest?: boolean, md: BaseTheme },
) {
  const spec = (name: 'fastEffects' | 'fastSpatial') =>
    springConfigFrom(opts.md, name)
  const pill = createMotion({
    initial: {
      opacity: opts.atRest ? 1 : 0,
      translateY: opts.atRest ? 0 : SLIDE,
    },
  })
  return {
    style: pill.style,
    enter(): void {
      Animated.spring(pill.opacity, {
        toValue: 1,
        ...spec('fastEffects'),
      }).start()
      void springTo(pill.translateY, 0, spec('fastSpatial'))
    },
    exit(): Promise<boolean> {
      return Promise.all([
        Animated.spring(pill.opacity, {
          toValue: 0,
          ...spec('fastEffects'),
        }).start(),
        springTo(pill.translateY, SLIDE, spec('fastSpatial')),
      ]).then(([{ finished: faded }, { finished: dropped }]) => faded && dropped)
    },
  }
}

/** The pill's entrance handle (the pill creates it, this plays it both ways). */
export type SnackbarMotion = ReturnType<typeof createSnackbarMotion>

/** Plays the entrance on open and the exit on close; only the latest exit reports the unmount. */
export function bindSnackbarPillExit(props: SnackbarPillProps, motion: SnackbarMotion) {
  // Only the LATEST exit may unmount; a re-open mid-exit re-targets the springs.
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      motion.enter()
      return
    }
    const s = seq.n
    void (async () => {
      await motion.exit()
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })
}
