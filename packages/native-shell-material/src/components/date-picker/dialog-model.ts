/**
 * The Date Picker dialogs' shell model: the open/escape presence both wrappers share, and the scrim +
 * card motion both surfaces mount (with the card's enter/exit specs).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{DatePickerDialog,DateInput}.kt
 */

import type { TimingPairing } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { cleanup, createMotion, effect, Keyboard, keymap, signal } from 'nsh'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'

/** The card's enter: fade in while growing from 80% (the M3 dialog scale-in approximation). */
function cardEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/** The card's exit: the mirror image, shrinking to 90% while fading out. */
function cardExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

export function createDialogPresence(props: {
  open: boolean
  onDismiss?: () => void
}) {
  // Stays mounted until the surface's exit finishes (`onExited`), so a close always animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open, the same path as the scrim tap (the Dialog rule: `when: "always"`).
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return { mounted }
}

export function createDialogMotion(
  props: {
    open: boolean
    onExited: () => void
  },
  md: BaseTheme,
) {
  // One opacity spring on the default-effects token, NOT the enter/exit pairings (which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open reverses from it), `seq` keeps only
  // the LATEST exit able to report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  return { scrim, card }
}
