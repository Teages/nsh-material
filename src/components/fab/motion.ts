/**
 * The FAB family's motion: the press squash and silhouette-morph springs, and the controlled
 * expansion's layout animation.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { LayoutAnimationConfig } from 'nsh'
import type { SpringPreset } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { springPresetFrom } from '../../foundation/motion'
import { springLayout } from '../../foundation/style'
import { springFrom } from '../../foundation/token/read'

/** The FAB's two motion springs: the press squash and the silhouette morph. */
export function fabMotion(md: BaseTheme): { press: SpringPreset, morph: SpringPreset } {
  return {
    press: springPresetFrom(md, 'fastSpatial'),
    morph: springPresetFrom(md, 'defaultSpatial'),
  }
}

/**
 * The width morph of a controlled extended FAB. Only the frame updates: the
 * label stays mounted until its own fade ends, so a delete-phase ghost cannot
 * sit on the shrinking container.
 */
export function fabExpandLayoutSpring(md: BaseTheme): LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
  }
}
