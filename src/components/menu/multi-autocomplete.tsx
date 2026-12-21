/**
 * The multi-select autocomplete: removable input chips for the selection, a filter field
 * and a checkbox menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { MultiAutocompleteFieldProps } from './types'

import { signal, View } from 'nsh'
import { Chip } from '../chip'
import { TextField } from '../text-field'
import { fieldMenuWidth } from './geometry'
import { MenuItem } from './item'
import { Menu } from './menu'
import { filterMenuOptions } from './options'

/** The multi-select autocomplete: chips for the selection, a filter field, and a menu. */
export function MultiAutocompleteField(props: MultiAutocompleteFieldProps) {
  const open = signal(false)
  const query = signal('')
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const filtered = () => filterMenuOptions(props.options, query())
  // Zero matches close the panel instead of leaving an empty shell.
  const shown = () => open() && filtered().length > 0
  const toggle = (option: string) => {
    const current = props.values
    props.onChange(
      current.includes(option)
        ? current.filter(value => value !== option)
        : [...current, option],
    )
  }
  return (
    <View
      ref={node => (host = node)}
      onLayout={({ bounds }) => anchorWidth.set(bounds.size.width)}
      class={`relative self-stretch ${props.class ?? ''}`}
      style={props.style}
    >
      {props.values.length > 0
        ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                columnGap: 8,
                rowGap: 8,
                marginBottom: 8,
              }}
            >
              <Each of={props.values} key={value => value}>
                {(value, index) => (
                  <Chip
                    variant="input"
                    selected
                    label={value()}
                    onDelete={() => toggle(value())}
                    disabled={props.disabled}
                    testID={props.testID != null
                      ? `${props.testID}-chip-${index()}`
                      : undefined}
                  />
                )}
              </Each>
            </View>
          )
        : null}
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
          value={query()}
          trailingIcon="expand-more"
          disabled={props.disabled}
          onChange={({ value: next }) => {
            query.set(next)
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
              selected={props.values.includes(option())}
              // A multi-select menu: each row is a checkbox, not a radio.
              selectMode="multiple"
              testID={props.testID != null
                ? `${props.testID}-opt-${index()}`
                : undefined}
              onPress={() => toggle(option())}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}
