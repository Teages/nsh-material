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

import type { JSX } from 'nsh'
import type { IconProps } from '../../foundation/icon-slot'
import type {
  FieldMenuBoxScope,
  MultiAutocompleteFieldMenuScope,
  MultiAutocompleteFieldProps,
} from './types'

import { signal, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { Chip } from '../chip'
import { TextField } from '../text-field'
import { FieldMenuBox, renderFieldSlot } from './field-menu-box'
import { MenuItem } from './item'
import { filterMenuOptions } from './options'

/** The trailing dropdown glyph: the house expand-more, as an icon constructor. */
function EXPAND_MORE_ICON(p: IconProps): JSX.Element {
  return <InternalGlyph name="expand-more" size={p.size} color={p.color} />
}

/** The multi-select autocomplete: chips for the selection, a filter field, and a menu. */
export function MultiAutocompleteField(props: MultiAutocompleteFieldProps) {
  const internalQuery = signal('')
  const query = () => (props.query !== undefined
    ? props.query
    : internalQuery())
  const setQuery = (next: string) => {
    if (props.query === undefined)
      internalQuery.set(next)
    props.onQueryChange?.(next)
  }
  const filtered = () => filterMenuOptions(props.options ?? [], query())
  const hasChildren = () => 'children' in props
  const toggle = (option: string) => {
    const current = props.values
    props.onChange(
      current.includes(option)
        ? current.filter(value => value !== option)
        : [...current, option],
    )
  }
  return (
    <FieldMenuBox
      tokenScope="none"
      open={props.open}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
      // Zero matches close the built-in panel instead of leaving an empty shell.
      panelOpen={hasChildren()
        ? true
        : filtered().length > 0}
      focusOnOpen={false}
      menu={props.menu}
      menuTestID={props.menuTestID ?? (props.testID
        ? `${props.testID}-menu`
        : undefined)}
      class={props.class}
      style={props.style}
      trigger={(box: FieldMenuBoxScope) => (
        <>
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
              expanded: box.expanded(),
            }}
            testID={props.testID}
            onPress={() => box.openMenu()}
          >
            <TextField
              label={props.label}
              placeholder={props.placeholder}
              leadingIcon={props.leadingIcon}
              supportingText={props.supportingText}
              error={props.error}
              density={props.density}
              inputRef={props.inputRef}
              value={query()}
              variant={props.variant}
              appearance={props.appearance}
              trailingIcon={EXPAND_MORE_ICON}
              disabled={props.disabled}
              // The field box is now the innermost pressable: the outer combobox no longer hears
              // presses inside the field, and the input's own press reopens a closed menu from
              // an already-focused field.
              onPress={() => box.openMenu()}
              onChange={({ value: next }) => {
                setQuery(next)
                if (!props.disabled)
                  box.openMenu()
              }}
              onFocusChange={(focused) => {
                if (focused)
                  box.openMenu()
              }}
              testID={props.testID != null
                ? `${props.testID}-field`
                : undefined}
            />
          </View>
        </>
      )}
    >
      {(box: FieldMenuBoxScope) => {
        const custom = 'children' in props
          ? props.children
          : undefined
        if (custom !== undefined) {
          const scope: MultiAutocompleteFieldMenuScope = {
            open: box.open,
            close: box.close,
            query,
            setQuery,
            clearQuery: () => setQuery(''),
            values: () => props.values,
            toggle,
          }
          return renderFieldSlot(custom, scope)
        }
        return (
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
        )
      }}
    </FieldMenuBox>
  )
}
