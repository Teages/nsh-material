/**
 * The Checkbox's motion specs: the mark's entrance (fastEffects) and the press pop (fastSpatial),
 * read in the calling theme scope.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { SpringPreset } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { springPresetFrom } from '../../foundation/motion'

/** The motion specs in the reading theme scope: entrance (fastEffects), pop (fastSpatial). */
export function checkboxMotion(md: BaseTheme): { check: SpringPreset, pop: SpringPreset } {
  return {
    check: springPresetFrom(md, 'fastEffects'),
    pop: springPresetFrom(md, 'fastSpatial'),
  }
}
