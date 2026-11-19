/**
 * The modal range picker's shell state: the open/escape presence both surfaces mount and the scrim +
 * card motion the card plays, with the card's enter/exit specs.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DateRangePickerDialogProps } from './dialog-types'

import { cleanup, createMotion, effect, Keyboard, keymap, signal } from 'nsh'
import {
  createSpringFade,
  enterOverlayFrom,
  exitOverlayFrom,
  specFromCurrent,
} from '../../foundation/motion'

/** The card's enter: fade in while growing from 80% (the M3 dialog scale-in approximation). */
function cardEnter(timing: import('../../foundation/motion').TimingPairing): import('nsh').MotionSpec {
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
function cardExit(timing: import('../../foundation/motion').TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/** The mounted surface's props: the dialog's own plus the draft and the unmount report. */
export type RangeDialogSurfaceProps = DateRangePickerDialogProps & {
  draft: import('nsh').Signal<{ start?: string, end?: string }>
  onExited: () => void
}

export function createRangeDialogPresence(props: {
  open: boolean
  onDismiss?: () => void
}) {
  // Mounts while shown and stays mounted through the exit animation (the Dialog/ModalSurface pattern).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path: the scrim press, the native attempts (via `onDismissAttempt`) and the button.
  const dismiss = signal<() => void>(() => {})
  dismiss.set(() => {
    Keyboard.dismiss()
    props.onDismiss?.()
  })

  // Escape is the one native attempt a focused text field swallows (the
  // audited Escape-while-editing rule), so the family keeps a
  // focus-independent binding while the dialog shows.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', () => dismiss()(), { when: 'always' })
    cleanup(unbind)
  })

  return { mounted, dismiss }
}

export function createRangeDialogMotion(
  props: {
    open: boolean
    onExited: () => void
  },
  md: BaseTheme,
) {
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Only the LATEST exit may report the unmount, and only while still closed.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn()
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
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  return { scrim, card }
}
