/**
 * The exposed dropdown: a read-only field whose trailing icon opens a value menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 * - .agents/skills/material-design/tokens/data/text-fields-2.json
 *
 * DESIGN: the field and its anchored menu live in `FieldMenuBox`; `tokenScope="select"`
 * projects the chosen select set onto the shared TextField and Menu namespaces. The
 * built-in `options` rows and custom `children` compose on the same anchored panel.
 */

import type { JSX } from 'nsh'
import type { IconProps } from '../../foundation/icon-slot'
import type { TextFieldAppearance, TextFieldVariant } from '../text-field'
import type {
  ExposedDropdownMenuScope,
  ExposedDropdownProps,
  FieldMenuBoxScope,
} from './types'

import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { TextField } from '../text-field'
import { FieldMenuBox, renderFieldSlot } from './field-menu-box'
import { MenuItem } from './item'

/** The trailing dropdown glyph: the house expand-more, as an icon constructor. */
function EXPAND_MORE_ICON(p: IconProps): JSX.Element {
  return <InternalGlyph name="expand-more" size={p.size} color={p.color} />
}

/** The option-field knobs: the field variant and the baseline/Expressive appearance. */
export interface ExposedDropdownTokensProps {
  /** `"outlined"` (default) or `"filled"`. */
  variant?: TextFieldVariant
  /**
   * `"baseline"` (default, the hub's select sets) or `"expressive"` (the
   * shared Expressive field; only the menu rows are projected then).
   */
  appearance?: TextFieldAppearance
}

export type ExposedDropdownWithTokensProps
  = ExposedDropdownProps & ExposedDropdownTokensProps

/** The exposed dropdown: a read-only field + a value menu. */
export function ExposedDropdown(props: ExposedDropdownWithTokensProps) {
  const variant = (): TextFieldVariant => props.variant ?? 'outlined'
  const appearance = (): TextFieldAppearance => props.appearance ?? 'baseline'
  return (
    <FieldMenuBox
      tokenScope="select"
      fieldVariant={variant()}
      fieldAppearance={appearance()}
      open={props.open}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
      menu={props.menu}
      menuTestID={props.menuTestID ?? (props.testID
        ? `${props.testID}-menu`
        : undefined)}
      class={props.class}
      style={props.style}
      trigger={(box: FieldMenuBoxScope) => (
        // The trigger is the text-field family's own read-only field: the framework
        // Input's `readonly` channel keeps it focusable and selectable while rejecting
        // typing and paste. It is NOT simulated with a no-op onChange — the native text
        // buffer would keep typed characters when the controlled value does not change.
        <View
          role="combobox"
          accessibilityLabel={props.label}
          // A combobox reports whether its list is showing (ARIA requires aria-expanded).
          accessibilityState={{
            expanded: box.expanded(),
          }}
          disabled={props.disabled}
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
            readOnly
            disabled={props.disabled}
            trailingIcon={EXPAND_MORE_ICON}
            onFocusChange={(focused) => {
              if (focused)
                box.openMenu()
            }}
            testID={props.testID}
          />
        </View>
      )}
    >
      {(box: FieldMenuBoxScope) => {
        const custom = 'children' in props
          ? props.children
          : undefined
        if (custom !== undefined) {
          const scope: ExposedDropdownMenuScope = {
            open: box.open,
            close: box.close,
            value: () => props.value,
            select: (value) => {
              props.onChange?.(value)
              box.close()
            },
          }
          return renderFieldSlot(custom, scope)
        }
        return (
          <Each of={props.options ?? []} key={option => option}>
            {(option, index) => (
              <MenuItem
                label={option()}
                selected={option() === props.value}
                testID={props.testID != null
                  ? `${props.testID}-opt-${index()}`
                  : undefined}
                onPress={() => {
                  props.onChange?.(option())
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
