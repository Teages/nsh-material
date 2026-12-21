/**
 * The top app bar's two-row phase: the chrome row on top at the small height, the expanded title
 * stack (the `header` text, or the caller's element title) bottom-arranged below.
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
import { renderTopAppBarActions } from './actions'
import { FLEXIBLE_TITLE_LINES, flexibleTitlePadding } from './layout'
import { renderTopAppBarLeading } from './leading'
import { renderTopAppBarTitle } from './title'

export function TopAppBarTwoRows(props: { model: TopAppBarModel }) {
  const m = props.model
  return (
    // The two-row phase: the chrome row on top at the small height, the expanded
    // title stack bottom-arranged below with the fit-clamped padding.
    <View style={{ flex: 1, flexDirection: 'column' }}>
      <View
        style={{
          height: m.chromeHeight(),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: m.leadingSpace(),
          paddingRight: m.trailingSpace(),
        }}
      >
        {renderTopAppBarLeading(m)}
        <View style={{ flex: 1 }} />
        {renderTopAppBarActions(m)}
      </View>
      <View
        style={{
          flexGrow: 1,
          flexShrink: 0,
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: m.props.centerAligned
            ? 'center'
            : 'stretch',
          ...flexibleTitlePadding(
            m.titleBottomPaddingOf(m.size()),
            m.props.centerAligned === true,
          ),
        }}
      >
        {/* An element title is the caller's own content, in the title's place. */}
        {renderTopAppBarTitle(m, title => (
          <Text
            role="header"
            style={[
              m.titleType(m.size()),
              {
                color: m.titleColor(),
                textAlign: m.props.centerAligned
                  ? 'center'
                  : undefined,
                numberOfLines: FLEXIBLE_TITLE_LINES,
              },
            ]}
          >
            {title}
          </Text>
        ))}
        {m.props.subtitle !== undefined
          ? (
              <Text
                style={[
                  m.subtitleType(m.size()),
                  {
                    color: m.subtitleColor(),
                    textAlign: m.props.centerAligned
                      ? 'center'
                      : undefined,
                  },
                ]}
              >
                {m.props.subtitle}
              </Text>
            )
          : null}
      </View>
    </View>
  )
}
