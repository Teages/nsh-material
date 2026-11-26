/**
 * The search bar's measuring slot: the clamp the pill sits in, reporting the width the pill's
 * budget is computed from.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { JSX } from 'nsh'
import type { SearchBarModel } from './model'

import { View } from 'nsh'

export interface SearchBarMeasureProps {
  model: SearchBarModel
  /** Layout classes for the slot (the caller's `class` lands here while the width is clamped). */
  class?: string
  children: JSX.Element
}

export function SearchBarMeasure(props: SearchBarMeasureProps) {
  const m = props.model
  return (
    <View
      class={props.class}
      style={{
        alignItems: 'center',
        alignSelf: 'stretch',
        justifyContent: 'center',
        minWidth: 0,
      }}
      onLayout={({ bounds }) => {
        const next = bounds.size.width
        if (next !== m.slotWidth())
          m.slotWidth.set(next)
      }}
    >
      {props.children}
    </View>
  )
}
