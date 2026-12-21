/**
 * The Carousel's keyboard input: Left/Right move the focus (and the selection) between items on a
 * horizontal carousel, Up/Down on a vertical one, while the item row owns the focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselOrientation } from './types'

import { cleanup, effect, keymap } from 'nsh'

/** The reads the binding drives: the row's focus, its axis and the model's one-item move. */
export interface CarouselKeyHost {
  focusInside: () => boolean
  moveFocus: (delta: -1 | 1) => void
  orientation: () => CarouselOrientation
}

/** Only while an item owns the focus, so arrows never steal the key from the rest of the page. */
export function bindCarouselKeys(host: CarouselKeyHost) {
  effect(() => {
    if (!host.focusInside())
      return
    const vertical = host.orientation() === 'vertical'
    const unbind = keymap.bind(vertical
      ? {
          up: () => host.moveFocus(-1),
          down: () => host.moveFocus(1),
        }
      : {
          left: () => host.moveFocus(-1),
          right: () => host.moveFocus(1),
        }, { repeat: true })
    cleanup(unbind)
  })
}
