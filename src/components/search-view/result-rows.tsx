/**
 * SearchView's built-in result rows: one list with a single Tab stop, the arrow walk and
 * Enter/Space activation.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchViewModel } from './model'

import { Text, View } from 'nsh'
import { typeStyleFrom } from '../../foundation/token/read'
import { searchViewResultColors } from './data'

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
                focusStyle={{
                  backgroundColor: colors().focus,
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
