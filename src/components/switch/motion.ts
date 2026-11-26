/**
 * The Switch's motion specs: the toggle slide (fastSpatial) and the icon crossfade (fastEffects), read
 * in the calling theme scope.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SpringPreset } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { springPresetFrom } from '../../foundation/motion'

/** The motion specs in the reading theme scope: the toggle slide (fastSpatial), icon crossfade (fastEffects). */
export function switchMotion(md: BaseTheme): { toggle: SpringPreset, icon: SpringPreset } {
  return {
    toggle: springPresetFrom(md, 'fastSpatial'),
    icon: springPresetFrom(md, 'fastEffects'),
  }
}
