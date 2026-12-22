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
 * DESIGN: the hub publishes the autocomplete as its own sets
 * (`comp.filledAutocomplete.*` / `comp.outlinedAutocomplete.*`), each nesting
 * a `text-field.*` group and a `menu.*` group. The field and the menu are the
 * shared TextField and Menu components, which read `comp.*TextField.*` and
 * `comp.menu.*` respectively, so this component binds both option-field sets
 * unconditionally and wraps its tree in ONE theme scope that projects the
 * chosen set's resolved rows onto those namespaces:
 * `autocompleteMenuOverrides` always, `autocompleteFieldOverrides` only on the
 * baseline appearance (the Expressive field reads the shared
 * `comp.textFields.*` set instead). `appearance` defaults to `"baseline"`
 * because the hub publishes only baseline autocomplete sets; `variant` defaults
 * to `"outlined"`.
 */

import type { ViewRef } from 'nsh'
import type { TextFieldAppearance, TextFieldVariant } from '../text-field'
import type {
  FilledAutocompleteTokenContract,
  OutlinedAutocompleteTokenContract,
} from './tokens-autocomplete'
import type { AutocompleteFieldProps } from './types'

import { signal, View } from 'nsh'
import { extendComponents } from '../../foundation/theme/extend'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MaterialThemeProvider, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { TextField } from '../text-field'
import { fieldMenuWidth } from './geometry'
import { MenuItem } from './item'
import { Menu } from './menu'
import { filterMenuOptions } from './options'
import {
  autocompleteFieldOverrides,
  autocompleteMenuOverrides,
  FILLED_AUTOCOMPLETE_TOKEN_NAME,
  FILLED_AUTOCOMPLETE_TOKENS,
  OUTLINED_AUTOCOMPLETE_TOKEN_NAME,
  OUTLINED_AUTOCOMPLETE_TOKENS,
} from './tokens-autocomplete'

/** The option-field knobs: the field variant and the baseline/Expressive appearance. */
export interface AutocompleteFieldTokensProps {
  /** `"outlined"` (default) or `"filled"`. */
  variant?: TextFieldVariant
  /**
   * `"baseline"` (default, the hub's autocomplete sets) or `"expressive"`
   * (the shared Expressive field; only the menu rows are projected then).
   */
  appearance?: TextFieldAppearance
}

export type AutocompleteFieldWithTokensProps
  = AutocompleteFieldProps & AutocompleteFieldTokensProps

/** The editable exposed dropdown: typing filters the menu (autocomplete). */
export function AutocompleteField(props: AutocompleteFieldWithTokensProps) {
  // Both option-field sets are bound unconditionally; the variant picks in expressions.
  const filled = useCompTokens<FilledAutocompleteTokenContract>(
    FILLED_AUTOCOMPLETE_TOKEN_NAME,
    FILLED_AUTOCOMPLETE_TOKENS,
  )
  const outlined = useCompTokens<OutlinedAutocompleteTokenContract>(
    OUTLINED_AUTOCOMPLETE_TOKEN_NAME,
    OUTLINED_AUTOCOMPLETE_TOKENS,
  )
  const source = useMaterialThemeSource()
  const open = signal(false)
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const filtered = () => filterMenuOptions(props.options, props.value)
  // Zero matches close the panel instead of leaving an empty shell.
  const shown = () => open() && filtered().length > 0
  const variant = (): TextFieldVariant => props.variant ?? 'outlined'
  const appearance = (): TextFieldAppearance => props.appearance ?? 'baseline'
  const tokens = () => (variant() === 'filled'
    ? filled
    : outlined)
  const overrides = () => ({
    ...autocompleteMenuOverrides(tokens()),
    ...(appearance() === 'baseline'
      ? autocompleteFieldOverrides(tokens(), variant())
      : {}),
  })
  return (
    <MaterialThemeProvider
      reference={source.reference()}
      system={source.system()}
      components={extendComponents(source.components(), overrides())}
    >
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
            variant={variant()}
            appearance={appearance()}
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
    </MaterialThemeProvider>
  )
}
