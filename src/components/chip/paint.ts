/**
 * Chip's colour composition: the hover/focus state-layer fill over the container and the
 * pressed ink's own alpha.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import { blend, withAlpha } from '../../foundation/style'

/**
 * The flat layer composite for hover/focus: a null container gets the layer colour at alpha, an
 * opaque one a pre-blended background.
 */
export function chipLayerBackground(container: string | null, layer: string, alpha: number): string {
  return container === null
    ? withAlpha(layer, alpha)
    : blend(container, layer, alpha)
}
