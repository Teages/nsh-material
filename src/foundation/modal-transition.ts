/**
 * The centred modal surface's transition: the card's grow-from-80% entrance and shrink-to-90% exit,
 * the scrim's one opacity spring, and the exit bookkeeping that reports the unmount once both have
 * finished while the surface is still closed.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/guidelines.md (enter and exit transition)
 * - .agents/skills/material-design/references/styles/motion/transitions/{transition-patterns,applying-transitions}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 */

import type { Motion, MotionSpec } from 'nsh'
import type { TimingPairing } from './motion'
import type { BaseTheme } from './token/material-theme'

import { createMotion, effect } from 'nsh'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from './motion'

/**
 * The card's scale pair: no source publishes a number, and the exit stops at
 * 90% instead of returning to the entrance's 80%.
 */
const CARD_ENTER_SCALE = 0.8
const CARD_EXIT_SCALE = 0.9

function cardEnter(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [CARD_ENTER_SCALE, 1],
    },
  }
}

function cardExit(timing: TimingPairing): MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, CARD_EXIT_SCALE],
    },
  }
}

export interface CentredModalTransitionInput {
  /** The surface's open state, read where the exit effect runs: a reopen reverses from the held frame. */
  open: () => boolean
  /** The family's unmount report: once per exit that finishes while the surface is still closed. */
  onExited: () => void
}

/** The card and scrim handles the two layers bind, with the exit bookkeeping already bound. */
export interface CentredModalTransition {
  card: Motion
  scrim: ReturnType<typeof createSpringFade>
}

export function createCentredModalTransition(
  md: BaseTheme,
  input: CentredModalTransitionInput,
): CentredModalTransition {
  // One opacity spring on the default-effects token, NOT the enter/exit pairings (which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // `exiting` marks an exit in flight (a reopen reverses from it); `seq` keeps only
  // the LATEST exit able to report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (input.open()) {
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
      // Both finish before the unmount: a close during the enter reverses the held
      // progress instead of jumping to rest, and the scrim never unmounts mid-fade.
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !input.open())
        input.onExited()
    })()
  })

  return { card, scrim }
}
