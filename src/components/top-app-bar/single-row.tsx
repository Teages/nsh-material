/**
 * The top app bar's single-row phase: the leading slot, the title cell (the `header` text, or the
 * caller's element title) and the trailing actions on the small chrome height — one row.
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
import { singleRowTitlePadding } from './layout'
import { renderTopAppBarLeading } from './leading'
import { renderTopAppBarTitle } from './title'

export function TopAppBarSingleRow(props: { model: TopAppBarModel }) {
  const m = props.model
  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        // md.comp.app-bar.leading-space / trailing-space.
        paddingLeft: m.leadingSpace(),
        paddingRight: m.trailingSpace(),
      }}
    >
      {renderTopAppBarLeading(m)}
      <View
        style={{
          flexGrow: 1,
          flexShrink: m.props.adaptiveActions
            ? 0
            : 1,
          minWidth: m.props.adaptiveActions
            ? m.titleReserve()
            : undefined,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: m.props.centerAligned
            ? 'center'
            : 'stretch',
          // The title's own 4dp horizontal padding, plus the 12dp inset only when no
          // leading icon fills it (androidx TopAppBarTitleInset). The title centers
          // within the leading↔actions span — androidx centers across the full bar.
          ...singleRowTitlePadding(m.props.leading !== undefined),
        }}
      >
        {/* Collapsed uses the SMALL set's styles; the expanded flexible phase uses
            the size's own. Small/collapsed titles clamp to 1 line, flexible titles
            wrap freely (hub: don't wrap small, don't truncate). An element title is
            the caller's own content, in the title's place. */}
        {renderTopAppBarTitle(m, title => (
          <Text
            role="header"
            style={[
              m.titleType(m.collapsed()
                ? 'small'
                : m.size()),
              {
                color: m.titleColor(),
                textAlign: m.props.centerAligned
                  ? 'center'
                  : undefined,
                numberOfLines: m.collapsed() || (m.props.size ?? 'small') === 'small'
                  ? 1
                  : undefined,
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
                  m.subtitleType(m.collapsed()
                    ? 'small'
                    : m.size()),
                  {
                    color: m.subtitleColor(),
                    textAlign: m.props.centerAligned
                      ? 'center'
                      : undefined,
                    numberOfLines: m.collapsed() || (m.props.size ?? 'small') === 'small'
                      ? 1
                      : undefined,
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
  )
}
