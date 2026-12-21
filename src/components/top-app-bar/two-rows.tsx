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
  const testID = (suffix: string) => m.props.testID
    ? `${m.props.testID}-${suffix}`
    : undefined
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
        {/* The chrome row's small title/subtitle fade in with the collapse fraction
            (androidx TwoRowsTopAppBar topTitleAlpha). Only a string title is mirrored
            here: an element title is placed once, by the visible expanded cell. */}
        <View
          accessibilityElementsHidden={m.topTitleHidden()}
          importantForAccessibility={m.topTitleHidden()
            ? 'no-hide-descendants'
            : 'auto'}
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: m.props.centerAligned
              ? 'center'
              : 'flex-start',
            opacity: m.topTitleAlpha(),
          }}
        >
          {m.collapsedFraction() > 0 && typeof m.props.title === 'string'
            ? (
                <Text
                  role="header"
                  testID={testID('title-top')}
                  style={[
                    m.titleType('small'),
                    {
                      color: m.titleColor(),
                      textAlign: m.props.centerAligned
                        ? 'center'
                        : undefined,
                      numberOfLines: 1,
                    },
                  ]}
                >
                  {m.props.title}
                </Text>
              )
            : null}
          {m.collapsedFraction() > 0 && m.props.subtitle !== undefined
            ? (
                <Text
                  testID={testID('subtitle-top')}
                  style={[
                    m.subtitleType('small'),
                    {
                      color: m.subtitleColor(),
                      textAlign: m.props.centerAligned
                        ? 'center'
                        : undefined,
                      numberOfLines: 1,
                    },
                  ]}
                >
                  {m.props.subtitle}
                </Text>
              )
            : null}
        </View>
        {renderTopAppBarActions(m)}
      </View>
      <View
        accessibilityElementsHidden={m.bottomTitleHidden()}
        importantForAccessibility={m.bottomTitleHidden()
          ? 'no-hide-descendants'
          : 'auto'}
        style={{
          flexGrow: 1,
          flexShrink: 1,
          minHeight: 0,
          overflow: 'hidden',
          opacity: m.bottomTitleAlpha(),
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
            testID={testID('title-bottom')}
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
                testID={testID('subtitle-bottom')}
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
