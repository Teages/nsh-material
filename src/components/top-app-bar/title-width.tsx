/**
 * The top app bar's adaptive-actions title measurer: the title (and subtitle) clipped to one line
 * and laid out invisibly, so the action row can reserve its width. It lays out the header text the
 * visible title cell reported: an element title is placed once, by that cell, and reserves nothing.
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

export function TopAppBarTitleWidth(props: { model: TopAppBarModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ bounds }) => {
        const next = Math.ceil(bounds.size.width)
        if (next !== m.titleWidth())
          m.titleWidth.set(next)
      }}
      style={{
        position: 'absolute',
        opacity: 0,
        left: 0,
        top: 0,
        alignItems: 'flex-start',
        pointerEvents: 'none',
      }}
    >
      {/* The header text the visible title cell reported. An element title is placed once, there:
          no probe builds a second copy of it to measure, and it reserves no width. */}
      {m.titleText() !== undefined
        ? (
            <Text style={[
              m.titleType(m.collapsed()
                ? 'small'
                : m.size()),
              { numberOfLines: 1 },
            ]}
            >
              {m.titleText()}
            </Text>
          )
        : null}
      {m.props.subtitle !== undefined
        ? (
            <Text style={[
              m.subtitleType(m.collapsed()
                ? 'small'
                : m.size()),
              { numberOfLines: 1 },
            ]}
            >
              {m.props.subtitle}
            </Text>
          )
        : null}
    </View>
  )
}
