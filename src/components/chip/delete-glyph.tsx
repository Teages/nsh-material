/**
 * The chip's remove-only ✕: a visual glyph inside the chip body, which owns the action.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipModel } from './model'
import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { chipGlyphBox } from './layout'

export function ChipDeleteGlyph(props: { model: ChipModel }) {
  const m = props.model
  return (
    <View
      testID={m.props.testID
        ? `${m.props.testID}-delete`
        : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={chipGlyphBox(m.iconSize())}
    >
      <InternalGlyph name="close" size={m.iconSize()} color={m.colors().trailingIcon} />
    </View>
  )
}
