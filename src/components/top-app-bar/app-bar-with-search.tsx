/**
 * The integrated search app bar: top app bar chrome (navigation slot, actions, safe-area insets,
 * scroll behavior and overflow) around a contained SearchBar with horizontal alignment and a
 * bounded or adaptive width policy.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/specs.md
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 *   (AppBarWithSearch, AppBarWithSearchImpl, SearchBarWidth)
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 */

import type { TopAppBarTokenContract } from './tokens'

import type { AppBarWithSearchProps, TopAppBarProps } from './types'
import { safeArea, signal, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SearchBar } from '../search-bar'
import { searchBarAlignmentJustify, searchBarAppBarWidth } from '../search-bar/layout'
import { renderTopAppBarActions } from './actions'
import { renderTopAppBarLeading } from './leading'
import { createTopAppBarModel } from './model'
import { appBarScrollInterpolate, bindTopAppBarScroll } from './scroll'
import { TOP_APP_BAR_TOKEN_NAME, TOP_APP_BAR_TOKENS } from './tokens'

/** androidx AppBarWithSearchVerticalPadding. */
const SEARCH_VERTICAL_PADDING = 4

/** Renders the integrated search app bar (navigation + SearchBar + actions). */
export function AppBarWithSearch(props: AppBarWithSearchProps) {
  const tokens = useCompTokens<TopAppBarTokenContract>(
    TOP_APP_BAR_TOKEN_NAME,
    TOP_APP_BAR_TOKENS,
  )
  const md = useMaterialTheme()

  // The single-row search app bar reuses the TopAppBar chrome model with a
  // small bar: navigation/action buttons, overflow and scroll fill/height.
  const barProps: TopAppBarProps = {
    get title() { return '' },
    get size() { return 'small' as const },
    get leading() { return props.leading },
    get onLeadingPress() { return props.onLeadingPress },
    get leadingAccessibilityLabel() { return props.leadingAccessibilityLabel },
    get leadingTestID() { return props.leadingTestID },
    get actions() { return props.actions },
    get actionLabels() { return props.actionLabels },
    get onActionPress() { return props.onActionPress },
    get adaptiveActions() { return props.adaptiveActions },
    get maxVisibleActions() { return props.maxVisibleActions },
    get scrollBehavior() { return props.scrollBehavior },
    get scrollOffset() { return props.scrollOffset },
    get scrollValue() { return props.scrollValue },
    get collapseOnScroll() { return false },
    get testID() { return props.testID },
  }
  const model = createTopAppBarModel(barProps, tokens, md)
  bindTopAppBarScroll(model, md)

  /** The inner search span's measured width (the middle Box weight(1f)). */
  const searchSpanWidth = signal(0)
  const searchScrollBackground = appBarScrollInterpolate(
    barProps,
    tokens.search.container.color(),
    tokens.search.onScroll.container.color(),
  )
  const searchContainerFill = () => searchScrollBackground ?? (model.elevated()
    ? tokens.search.onScroll.container.color()
    : tokens.search.container.color())
  const searchTestID = props.searchTestID
    ?? (props.testID !== undefined
      ? `${props.testID}-search`
      : undefined)

  return (
    <View
      testID={props.testID}
      class={props.class}
      onLayout={({ bounds }) => {
        model.barWidth.set(bounds.size.width)
        props.onLayout?.({ bounds })
      }}
      style={[
        {
          width: '100%',
          flexShrink: 0,
          backgroundColor: model.containerFill(),
          ...model.scrollTransition(),
          boxShadow: model.containerShadow(),
          borderRadius: model.cornerRadius(),
          paddingTop: props.insets === 'none'
            ? 0
            : safeArea().top,
          paddingLeft: props.insets === 'none'
            ? 0
            : safeArea().left,
          paddingRight: props.insets === 'none'
            ? 0
            : safeArea().right,
        },
        props.style,
      ]}
    >
      <View
        style={{
          height: model.barHeight(),
          flexDirection: 'row',
          alignItems: 'center',
          overflow: model.barHeight() < tokens.small.container.height()
            ? 'hidden'
            : 'visible',
        }}
      >
        {props.leading !== undefined
          ? (
              <View style={{
                flexShrink: 0,
                paddingLeft: tokens.leadingSpace(),
              }}
              >
                {renderTopAppBarLeading(model)}
              </View>
            )
          : null}
        {/* The middle Box weight(1f): 8dp horizontal / 4dp vertical padding, then
            the search bar aligned inside the measured span. */}
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: tokens.search.leadingSpace(),
            paddingRight: tokens.search.trailingSpace(),
            paddingTop: SEARCH_VERTICAL_PADDING,
            paddingBottom: SEARCH_VERTICAL_PADDING,
          }}
        >
          <View
            onLayout={({ bounds }) => {
              const next = bounds.size.width
              if (next !== searchSpanWidth())
                searchSpanWidth.set(next)
            }}
            style={{
              flex: 1,
              minWidth: 0,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: searchBarAlignmentJustify(props.searchBarAlignment),
            }}
          >
            <View
              style={{
                width: searchSpanWidth() > 0
                  ? searchBarAppBarWidth({
                      available: searchSpanWidth(),
                      mode: props.searchBarWidth,
                      maxWidth: props.searchBarMaxWidth,
                    })
                  : '100%',
                maxWidth: '100%',
                flexShrink: 0,
              }}
            >
              <SearchBar
                value={props.value}
                onChange={props.onChange}
                placeholder={props.placeholder}
                trailingIcon={props.trailingIcon}
                onTrailingIconPress={props.onTrailingIconPress}
                trailingIconLabel={props.trailingIconLabel}
                trailingActions={props.trailingActions}
                disabled={props.disabled}
                inputRef={props.inputRef}
                focusOnClear={props.focusOnClear}
                autoFocus={props.autoFocus}
                onKeyDown={props.onKeyDown}
                onKeyPress={props.onKeyPress}
                avatar={props.avatar}
                onSubmit={props.onSubmit}
                onFocusChange={props.onFocusChange}
                accessibilityLabel={props.accessibilityLabel}
                constrainWidth={false}
                containerColor={searchContainerFill()}
                labelColor={tokens.search.label.color()}
                style={{
                  width: '100%',
                  marginLeft: 0,
                  marginRight: 0,
                }}
                testID={searchTestID}
              />
            </View>
          </View>
        </View>
        {model.actionList().length > 0
          ? (
              <View style={{
                flexShrink: 0,
                paddingRight: tokens.trailingSpace(),
              }}
              >
                {renderTopAppBarActions(model)}
              </View>
            )
          : null}
      </View>
    </View>
  )
}
