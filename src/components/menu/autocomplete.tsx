/**
 * The editable exposed dropdown: typing filters the value menu (autocomplete).
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { AutocompleteFieldProps } from './types'

import { signal, View } from 'nsh'
import { TextField } from '../text-field'
import { fieldMenuWidth } from './geometry'
import { MenuItem } from './item'
import { Menu } from './menu'
import { filterMenuOptions } from './options'

/** The editable exposed dropdown: typing filters the menu (autocomplete). */
export function AutocompleteField(props: AutocompleteFieldProps) {
  const open = signal(false)
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const filtered = () => filterMenuOptions(props.options, props.value)
  // Zero matches close the panel instead of leaving an empty shell.
  const shown = () => open() && filtered().length > 0
  return (
    <View
      ref={node => (host = node)}
      onLayout={({ bounds }) => anchorWidth.set(bounds.size.width)}
      class={`relative self-stretch ${props.class ?? ''}`}
      style={props.style}
    >
      <View
        role="combobox"
        accessibilityLabel={props.label}
        accessibilityState={{
          expanded: shown(),
        }}
        testID={props.testID}
        onPress={() => {
          if (!props.disabled)
            open.set(true)
        }}
      >
        <TextField
          label={props.label}
          placeholder={props.placeholder}
          value={props.value}
          trailingIcon="expand-more"
          disabled={props.disabled}
          onChange={({ value: next }) => {
            props.onChange(next)
            if (!props.disabled)
              open.set(true)
          }}
          onFocusChange={(focused) => {
            if (focused && !props.disabled)
              open.set(true)
          }}
          testID={props.testID != null
            ? `${props.testID}-field`
            : undefined}
        />
      </View>
      <Menu
        anchor={host}
        open={shown()}
        onDismiss={() => open.set(false)}
        // The editable field keeps the focus while it filters (`focusOnOpen`).
        focusOnOpen={false}
        style={fieldMenuWidth(anchorWidth()) == null
          ? undefined
          : {
              width: fieldMenuWidth(anchorWidth()),
            }}
        testID={props.menuTestID ?? (props.testID
          ? `${props.testID}-menu`
          : undefined)}
      >
        <Each of={filtered()} key={option => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              // The caller's committed value is the one checked radio; the query commits nothing.
              selected={option() === props.selected}
              testID={props.testID != null
                ? `${props.testID}-opt-${index()}`
                : undefined}
              onPress={() => {
                if (props.onSelect)
                  props.onSelect(option())
                else props.onChange(option())
                open.set(false)
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}
