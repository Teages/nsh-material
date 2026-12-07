/**
 * SearchView's built-in result rows: one list with a single Tab stop, the arrow walk and
 * Enter/Space activation.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SearchViewModel } from './model'

import { Text, View } from 'nsh'
import { typeStyleFrom } from '../../foundation/token/read'
import { searchViewResultColors } from './data'

/**
 * NOTE: no search `focus.indicator` row exists; the ring reads the sys rows. A result row
 * follows the list component's row (search specs: "Use the list component to add content"),
 * so it takes the inner offset rather than the icon buttons' outer one.
 */
function searchResultFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.innerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

export function SearchResultRows(props: { model: SearchViewModel }) {
  const m = props.model
  const { md } = m
  const colors = () => searchViewResultColors(md)
  return (
    <If when={(m.props.resultItems?.length ?? 0) > 0}>
      <View
        role="list"
        testID={m.testIDOf('result-list')}
      >
        <Each of={m.props.resultItems ?? []} key={item => item.id}>
          {(item, index) => {
            const rovingItem = m.resultHandoff.itemProps(index())
            return (
              <View
                role="button"
                accessibilityLabel={item().label}
                focusable={m.resultRoving.isStop(index())}
                ref={rovingItem.ref}
                onFocus={() => rovingItem.onFocus()}
                onBlur={() => rovingItem.onBlur()}
                onPress={item().onPress}
                testID={m.testIDOf(`result-${item().id}`)}
                style={{
                  minHeight: 48,
                  justifyContent: 'center',
                  paddingLeft: 16,
                  paddingRight: 16,
                }}
                hoverStyle={{
                  backgroundColor: colors().hover,
                }}
                // The focus layer and ring both follow `focus-visible:`: the focus a
                // press leaves behind draws neither.
                focusVisibleStyle={{
                  backgroundColor: colors().focus,
                  ...searchResultFocusRing(md),
                }}
              >
                <Text style={[
                  typeStyleFrom(md, 'bodyLarge'),
                  {
                    color: colors().text,
                  },
                ]}
                >
                  {item().label}
                </Text>
              </View>
            )
          }}
        </Each>
      </View>
    </If>
  )
}
