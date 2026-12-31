/**
 * ScrollArea's auto-hide timing: the reveal that shows the bar and arms the idle timer, the
 * hold and the release of the interactive bar (a hover or a press shows it with no timer and lets
 * it fade once over), the write that keeps it shown when it never fades, and the teardown of the
 * pending timer and the tween.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { AnimatedValue } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { easingFrom } from '../../foundation/token/read'

export function createScrollbarFade(opts: {
  /** The overlay's opacity, tweened out by the idle timer. */
  fade: AnimatedValue
  /** The bar may draw at all (`showScrollbar !== false`). */
  canShow: () => boolean
  /** The bar fades after scrolling (`fade !== false`). */
  fadeEnabled: () => boolean
  /** Idle time before fading, in milliseconds. */
  delayMillis: () => number
  /** Fade duration in milliseconds. */
  durationMillis: () => number
  md: BaseTheme
  /** Reports a scroll reveal (called from the scroll handler, never an effect). */
  onReveal: () => void
  /** Reports the idle timer fading the bar out (called from the timer callback). */
  onFadeOut: () => void
}) {
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  const clearIdleTimer = () => {
    if (idleTimer !== undefined)
      clearTimeout(idleTimer)
    idleTimer = undefined
  }

  /** The idle delay ran out: the bar is no longer shown and tweens out. */
  const fadeOut = () => {
    opts.onFadeOut()
    void opts.fade.timing(0, {
      duration: opts.durationMillis(),
      easing: easingFrom(opts.md, 'standard'),
    })
  }

  /**
   * Shows the bar and holds it there with no idle timer, cancelling a fade-out that was
   * pending or under way — what a hover or a press on the interactive bar does.
   */
  const show = () => {
    if (!opts.canShow())
      return false
    clearIdleTimer()
    void opts.fade.stop()
    opts.fade.set(1)
    return true
  }

  /**
   * Arms the idle timer (a fade-out already pending starts over); nothing when the bar never
   * fades or cannot show — what the interactive bar's hover or press ending does.
   */
  const release = () => {
    if (!opts.canShow() || !opts.fadeEnabled())
      return
    clearIdleTimer()
    idleTimer = setTimeout(fadeOut, opts.delayMillis())
  }

  /** Shows the bar and arms the idle timer; without fading it only shows. */
  const reveal = () => {
    if (!show())
      return
    opts.onReveal()
    release()
  }

  /** Holds the bar shown while the content overflows (`fade={false}`). */
  const hold = () => {
    opts.fade.set(1)
  }

  /** Clears the pending idle timer and stops the tween. */
  const dispose = () => {
    clearIdleTimer()
    void opts.fade.stop()
  }

  return { reveal, hold, show, release, dispose }
}
