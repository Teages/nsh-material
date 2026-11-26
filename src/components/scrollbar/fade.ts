/**
 * ScrollArea's auto-hide timing: the reveal that shows the bar and arms the idle timer, the write
 * that holds it shown when it never fades, and the teardown of the pending timer and the tween.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { AnimatedValue, Signal } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { easingFrom } from '../../foundation/token/read'

export function createScrollbarFade(opts: {
  /** The bar is held shown. */
  active: Signal<boolean>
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
}) {
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  /** Shows the bar and arms the idle timer; without fading it only shows. */
  const reveal = () => {
    if (!opts.canShow())
      return
    if (idleTimer !== undefined)
      clearTimeout(idleTimer)
    opts.active.set(true)
    if (!opts.fadeEnabled()) {
      opts.fade.set(1)
      return
    }
    opts.fade.set(1)
    idleTimer = setTimeout(() => {
      opts.active.set(false)
      void opts.fade.timing(0, {
        duration: opts.durationMillis(),
        easing: easingFrom(opts.md, 'standard'),
      })
    }, opts.delayMillis())
  }

  /** Holds the bar shown while the content overflows (`fade={false}`). */
  const hold = () => {
    opts.active.set(true)
    opts.fade.set(1)
  }

  /** Clears the pending idle timer and stops the tween. */
  const dispose = () => {
    if (idleTimer !== undefined)
      clearTimeout(idleTimer)
    void opts.fade.stop()
  }

  return { reveal, hold, dispose }
}
