/**
 * The search bar's input field: the host text field carrying the controlled query, the pill's focus
 * signal, the return-key submit and the caller's ref.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FilledTextFieldTokens.kt
 */

import type { InputRef } from 'nsh'
import type { SearchBarModel } from './model'

import { View } from 'nsh'
import { Input } from 'nsh/base'

export function SearchBarInput(props: { model: SearchBarModel }) {
  const m = props.model
  const p = m.props
  const label = p.accessibilityLabel ?? p.placeholder
  return (
    // NOTE: The search role carries its own name on the node with the role;
    // nsh's Input moves its label to the native field, leaving the wrapper's
    // searchbox role unnamed on web.
    <View
      role="search"
      accessibilityLabel={label}
      style={{
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <Input
        value={p.value}
        onChange={p.onChange}
        placeholder={p.placeholder}
        returnKeyType="search"
        autoFocus={p.autoFocus}
        // TODO(nsh): Disabled inputs can still receive focus — remove the
        // readonly guard when disabled blocks edits even on a focused input.
        disabled={p.disabled}
        readonly={p.disabled}
        caret={!p.disabled}
        accessibilityLabel={label}
        onFocus={() => {
          m.focused.set(true)
          p.onFocusChange?.(true)
        }}
        onBlur={() => {
          m.focused.set(false)
          p.onFocusChange?.(false)
        }}
        onSubmit={e => p.onSubmit?.(e.text)}
        onKeyDown={p.onKeyDown}
        onKeyPress={p.onKeyPress}
        ref={(node: InputRef) => {
          m.input.node = node
          p.inputRef?.(node)
        }}
        testID={p.testID != null
          ? `${p.testID}-input`
          : undefined}
        style={[
          m.inputType(),
          {
            flex: 1,
            minWidth: 0,
            color: m.inputTextColor(),
            placeholderColor: m.placeholderColor(),
          },
        ]}
      />
    </View>
  )
}
