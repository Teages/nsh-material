/**
 * SearchView's divided header: the flat row with the back affordance, the family's own Input and
 * the caller's trailing slot (or the default clear action).
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { IconProps } from '../../foundation/icon-slot'
import type { SearchViewModel } from './model'

import { View } from 'nsh'
import { Input } from 'nsh/base'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { SearchActionTarget } from './action-target'
import { SearchBackAffordance } from './back-affordance'
import { searchHeaderRowBox, searchTrailingSlotBox } from './layout'

/** The clear affordance: the house close glyph, as an icon constructor. */
function CLOSE_ICON(p: IconProps): JSX.Element {
  return <InternalGlyph name="close" size={p.size} color={p.color} />
}

export function SearchDividedHeader(props: { model: SearchViewModel }) {
  const m = props.model
  const { tokens, barTokens } = m
  return (
    <View
      testID={m.testIDOf('bar')}
      // The row is the field's press target: a press on its padding lands the caret in the query
      // input. It is neither a focus stop nor an element (the Input inside is both), and
      // `focusable={false}` keeps a press from blurring a focused input.
      accessible={false}
      focusable={false}
      onPress={() => m.nodes.field?.focus()}
      style={[
        searchHeaderRowBox({
          height: m.headerHeight(),
          leadingSpace: tokens.leadingSpace(),
          trailingSpace: tokens.trailingSpace(),
        }),
        { cursor: 'text' },
      ]}
    >
      <SearchBackAffordance model={m} />
      <View style={{
        width: tokens.leadingIcon.leadingIconLabelSpace(),
      }}
      />
      <View
        role="search"
        accessibilityLabel={m.props.accessibilityLabel ?? m.props.placeholder}
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Input
          ref={(node) => {
            m.nodes.field = node
          }}
          value={m.props.query}
          onChange={m.props.onChange}
          placeholder={m.props.placeholder}
          returnKeyType="search"
          accessibilityLabel={m.props.accessibilityLabel ?? m.props.placeholder}
          onFocus={() => m.props.onFocusChange?.(true)}
          onBlur={() => m.props.onFocusChange?.(false)}
          onSubmit={e => m.props.onSubmit?.(e.text)}
          testID={m.testIDOf('input')}
          style={[
            tokens.header.inputText.type(),
            {
              flex: 1,
              minWidth: 0,
              color: tokens.header.inputText.color(),
              placeholderColor: tokens.header.supportingText.color(),
            },
          ]}
        />
      </View>
      <View style={{
        width: tokens.trailingIcon.labelTrailingIconSpace(),
      }}
      />
      <If
        when={m.props.trailing != null}
        else={(
          <If when={m.props.query !== ''}>
            <SearchActionTarget
              icon={CLOSE_ICON}
              iconSize={barTokens.icon.size()}
              color={tokens.header.trailingIcon.color()}
              accessibilityLabel="Clear search"
              onPress={() => m.props.onChange?.({ value: '' })}
              testID={m.testIDOf('clear')}
            />
          </If>
        )}
      >
        <View
          testID={m.testIDOf('trailing')}
          style={searchTrailingSlotBox()}
        >
          {m.props.trailing}
        </View>
      </If>
    </View>
  )
}
