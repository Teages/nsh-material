/**
 * The selection check's motion: the springing scale and the fade the leading slot paints from.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'

import { createAnimatedValue, effect } from 'nsh'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'

/** The check's scale and opacity, driven by the chip's selection. */
export function createChipCheck(md: BaseTheme, selected: () => boolean) {
  // Selection-check motion: resident, springs in on select (fast effects), fades out over the exit
  // pairing; a chip mounted already selected does not play the entrance.
  const scale = createAnimatedValue(selected()
    ? 1
    : 0)
  const opacity = createAnimatedValue(selected()
    ? 1
    : 0)
  effect(() => {
    if (selected()) {
      void springTo(scale, 1, springPresetFrom(md, 'fastEffects'))
      opacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      void timingTo(scale, 0, exitOverlayFrom(md))
      opacity.timing(0, exitOverlayFrom(md))
    }
  })
  return { scale, opacity }
}
