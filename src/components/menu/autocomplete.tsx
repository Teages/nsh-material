/**
 * The editable exposed dropdown: typing filters the value menu (autocomplete).
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 * - .agents/skills/material-design/tokens/data/text-fields-2.json
 *
 * DESIGN: the field and its anchored menu live in `FieldMenuBox`; `tokenScope="autocomplete"`
 * projects the chosen autocomplete set's menu rows onto the shared Menu namespace (and, on
 * `appearance="baseline"`, its field set onto TextField's) — the field itself is the same
 * Expressive field a sibling `TextField` draws. Built-in `options` rows narrow by
 * `filterMenuOptions` and hide on zero matches; custom `children` own their content
 * (including any empty state) on the same anchored panel.
 */

import type { JSX } from 'nsh'
import type { IconProps } from '../../foundation/icon-slot'
import type { TextFieldAppearance, TextFieldVariant } from '../text-field'
import type {
  AutocompleteFieldMenuScope,
  AutocompleteFieldProps,
  FieldMenuBoxScope,
} from './types'

import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { TextField } from '../text-field'
import { FieldMenuBox, renderFieldSlot } from './field-menu-box'
import { MenuItem } from './item'
import { filterMenuOptions } from './options'

/** The trailing dropdown glyph: the house expand-more, as an icon constructor. */
function EXPAND_MORE_ICON(p: IconProps): JSX.Element {
  return <InternalGlyph name="expand-more" size={p.size} color={p.color} />
}

/** The option-field knobs: the field variant and the Expressive/baseline appearance. */
export interface AutocompleteFieldTokensProps {
  /** `"outlined"` (default) or `"filled"`. */
  variant?: TextFieldVariant
  /**
   * `"expressive"` (default: the field a sibling `TextField` draws; only the menu rows
   * take the autocomplete set) or `"baseline"` (the hub's autocomplete set, field and menu
   * rows).
   */
  appearance?: TextFieldAppearance
}

export type AutocompleteFieldWithTokensProps
  = AutocompleteFieldProps & AutocompleteFieldTokensProps

/** The editable exposed dropdown: typing filters the menu (autocomplete). */
export function AutocompleteField(props: AutocompleteFieldWithTokensProps) {
  const variant = (): TextFieldVariant => props.variant ?? 'outlined'
  const appearance = (): TextFieldAppearance => props.appearance ?? 'expressive'
  const filtered = () => filterMenuOptions(props.options ?? [], props.value)
  const hasChildren = () => 'children' in props
  return (
    <FieldMenuBox
      tokenScope="autocomplete"
      fieldVariant={variant()}
      fieldAppearance={appearance()}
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
            value={props.value}
            variant={variant()}
            appearance={appearance()}
            trailingIcon={EXPAND_MORE_ICON}
            disabled={props.disabled}
            // The field box is now the innermost pressable: the outer combobox no longer hears
            // presses inside the field, and the input's own press reopens a closed menu from
            // an already-focused field.
            onPress={() => box.openMenu()}
            onChange={({ value: next }) => {
              props.onChange(next)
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
      )}
    >
      {(box: FieldMenuBoxScope) => {
        const custom = 'children' in props
          ? props.children
          : undefined
        if (custom !== undefined) {
          const scope: AutocompleteFieldMenuScope = {
            open: box.open,
            close: box.close,
            query: () => props.value,
            selected: () => props.selected,
            select: (value) => {
              if (props.onSelect)
                props.onSelect(value)
              else props.onChange(value)
              box.close()
            },
          }
          return renderFieldSlot(custom, scope)
        }
        return (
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
                  box.close()
                }}
              />
            )}
          </Each>
        )
      }}
    </FieldMenuBox>
  )
}
