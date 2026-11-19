/**
 * The time dialog's card timeline: the grow-from-80% enter, the shrink-to-90% exit and the motion
 * handle the overlay's exit bookkeeping plays both ways.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { createMotion } from 'nsh'
import { enterOverlayFrom } from '../../foundation/motion'

/**
 * The card's enter: fades in while growing from 80%. Neither source tokenizes
 * dialog motion.
 */
export function cardEnter(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/** The card's exit: the mirror image (it never returns to the enter scale's 80%). */
export function cardExit(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/** The card's entrance handle: the overlay binds it, the exit bookkeeping plays it both ways. */
export function createTimePickerCardMotion(md: BaseTheme): Motion {
  return createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })
}
