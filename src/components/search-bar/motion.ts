/**
 * The search bar's morph spring projected as a layout animation.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { LayoutAnimationConfig } from 'nsh'
import type { SpringSpec } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { springTransition } from '../../foundation/style'
import { bezierFrom } from '../../foundation/token/read'

// TODO(nsh): Animated values and style transitions cannot drive margins
// — remove the LayoutAnimation projection when nsh can animate them directly.
export function morphLayoutSpring(
  md: BaseTheme,
  spec: SpringSpec,
): LayoutAnimationConfig {
  const projected = springTransition(spec, bezierFrom(md, 'standard'))
  return {
    duration: Number(projected.transitionDuration),
    update: { type: 'spring', springDamping: spec.damping },
  }
}
