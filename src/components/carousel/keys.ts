/**
 * The Carousel's keyboard input: Left/Right move the focus (and the selection) between items while the
 * item row owns the focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import { cleanup, effect, keymap } from 'nsh'

/** The reads the binding drives: the row's focus and the model's one-item move. */
export interface CarouselKeyHost {
  focusInside: () => boolean
  moveFocus: (delta: -1 | 1) => void
}

/** Only while an item owns the focus, so arrows never steal the key from the rest of the page. */
export function bindCarouselKeys(host: CarouselKeyHost) {
  effect(() => {
    if (!host.focusInside())
      return
    const unbind = keymap.bind({
      left: () => host.moveFocus(-1),
      right: () => host.moveFocus(1),
    }, { repeat: true })
    cleanup(unbind)
  })
}
