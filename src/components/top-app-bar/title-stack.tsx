/**
 * The top app bar's flexible title-stack measurer: the expanded title stack laid out invisibly, so
 * the bar can grow to hold it when the caller's line breaks need more than the token height. It lays
 * out the header text the visible title cell reported: an element title is placed once, by that
 * cell, and is not measured.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { TopAppBarModel } from './model'

import { Text, View } from 'nsh'
import { FLEXIBLE_TITLE_LINES, flexibleTitlePadding } from './layout'

export function TopAppBarTitleStack(props: { model: TopAppBarModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        opacity: 0,
        left: 0,
        right: 0,
        top: 0,
        pointerEvents: 'none',
      }}
    >
      <View
        onLayout={({ bounds }) => {
          const next = Math.ceil(bounds.size.height)
          if (next !== m.titleStackHeight())
            m.titleStackHeight.set(next)
        }}
        style={flexibleTitlePadding(
          m.titleBottomPaddingOf(m.size()),
          m.props.centerAligned === true,
        )}
      >
        {/* The header text the visible title cell reported. An element title is placed once, there:
            no probe builds a second copy of it to measure. */}
        {m.titleText() !== undefined
          ? (
              <Text style={[
                m.titleType(m.size()),
                { numberOfLines: FLEXIBLE_TITLE_LINES },
              ]}
              >
                {m.titleText()}
              </Text>
            )
          : null}
        {m.props.subtitle !== undefined
          ? (
              <Text style={m.subtitleType(m.size())}>
                {m.props.subtitle}
              </Text>
            )
          : null}
      </View>
    </View>
  )
}
