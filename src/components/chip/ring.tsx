/**
 * The chip's focus ring on the web: the projected frame the hit box cannot carry.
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
import { chipInsetFrame } from './layout'

export function ChipFocusRing(props: { model: ChipModel }) {
  const m = props.model
  return (
    <View
      style={{
        ...chipInsetFrame(m.outset(), m.shape().radius),
        pointerEvents: 'none',
        // A projected frame, not a stop: it cannot carry `focusVisibleStyle`, so the
        // row's `focused` gate stands in (on the web `onFocus` IS the keyboard's focus).
        ...m.focusRing(),
      }}
    />
  )
}
