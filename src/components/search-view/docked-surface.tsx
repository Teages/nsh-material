/**
 * SearchView's docked surface: the scrim, the centred popup column and the two popup anatomies
 * (the embedded bar over its results frame, or the divided header inside one frame).
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { Motion } from 'nsh'
import type { SearchViewModel } from './model'

import { safeArea, View } from 'nsh'
import { SearchBarHeader } from './bar-header'
import {
  searchDockedContainerRadius,
  searchDockedResultsRadius,
  searchViewScrimTint,
} from './data'
import { SearchDividedHeader } from './divided-header'
import { SearchViewDivider } from './divider'
import { SearchDockedFrame } from './docked-frame'
import {
  SEARCH_DOCKED_MIN_TOP_INSET,
  searchDockedColumnBox,
  searchDockedStageBox,
  searchFillBox,
  searchScrimBox,
} from './layout'
import { SearchResults } from './results'

export function SearchDockedSurface(props: { model: SearchViewModel, surface: Motion }) {
  const m = props.model
  const { tokens, md } = m
  return (
    <View
      testID={m.testIDOf('surface')}
      class={m.props.class}
      style={[
        searchFillBox(),
        m.props.style,
      ]}
    >
      {/* NOTE: A focusable scrim would put a full-screen stop before the popup.
          The named back button serves keyboard and assistive technology users. */}
      <View
        testID={m.testIDOf('scrim')}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={m.props.onClose}
        style={searchScrimBox(searchViewScrimTint(tokens))}
      />
      <View
        style={{
          ...searchDockedStageBox(Math.max(safeArea().top, SEARCH_DOCKED_MIN_TOP_INSET)),
          ...props.surface.style,
        }}
      >
        <View style={searchDockedColumnBox()}>
          <If
            when={m.contained()}
            else={(
              <SearchDockedFrame
                model={m}
                radius={searchDockedContainerRadius(md, tokens)}
              >
                <View style={{ flexDirection: 'column', flexShrink: 1 }}>
                  <SearchDividedHeader model={m} />
                  <SearchViewDivider model={m} />
                  <SearchResults model={m} fill={false} />
                </View>
              </SearchDockedFrame>
            )}
          >
            <View style={{ flexDirection: 'column' }}>
              <SearchBarHeader model={m} />
              <View style={{
                height: tokens.contained.docked.barResults.gap(),
              }}
              />
              <SearchDockedFrame
                model={m}
                radius={searchDockedResultsRadius(md, tokens)}
              >
                <SearchResults model={m} fill={false} />
              </SearchDockedFrame>
            </View>
          </If>
        </View>
      </View>
    </View>
  )
}
