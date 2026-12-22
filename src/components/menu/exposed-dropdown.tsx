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
 * DESIGN: the hub publishes the select as its own sets
 * (`comp.filledSelect.*` / `comp.outlinedSelect.*`), each nesting a
 * `text-field.*` group and a `menu.*` group. The field and the menu are the
 * shared TextField and Menu components, which read `comp.*TextField.*` and
 * `comp.menu.*` respectively, so this component binds both select sets
 * unconditionally and wraps its tree in ONE theme scope that projects the
 * chosen set's resolved rows onto those namespaces: `autocompleteMenuOverrides`
 * always, `autocompleteFieldOverrides` only on the baseline appearance (the
 * Expressive field reads the shared `comp.textFields.*` set instead).
 * `appearance` defaults to `"baseline"` because the hub publishes only baseline
 * select sets; `variant` defaults to `"outlined"`.
 */

import type { ViewRef } from 'nsh'
import type { TextFieldAppearance, TextFieldVariant } from '../text-field'
import type {
  FilledSelectTokenContract,
  OutlinedSelectTokenContract,
} from './tokens-autocomplete'
import type { ExposedDropdownProps } from './types'

import { signal, View } from 'nsh'
import { extendComponents } from '../../foundation/theme/extend'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MaterialThemeProvider, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { TextField } from '../text-field'
import { fieldMenuWidth } from './geometry'
import { MenuItem } from './item'
import { Menu } from './menu'
import {
  autocompleteFieldOverrides,
  autocompleteMenuOverrides,
  FILLED_SELECT_TOKEN_NAME,
  FILLED_SELECT_TOKENS,
  OUTLINED_SELECT_TOKEN_NAME,
  OUTLINED_SELECT_TOKENS,
} from './tokens-autocomplete'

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
  // Both select sets are bound unconditionally; the variant picks in expressions.
  const filled = useCompTokens<FilledSelectTokenContract>(
    FILLED_SELECT_TOKEN_NAME,
    FILLED_SELECT_TOKENS,
  )
  const outlined = useCompTokens<OutlinedSelectTokenContract>(
    OUTLINED_SELECT_TOKEN_NAME,
    OUTLINED_SELECT_TOKENS,
  )
  const source = useMaterialThemeSource()
  const open = signal(false)
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const options = () => props.options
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
        {/* The trigger is the text-field family's own read-only field: the framework
        Input's `readonly` channel keeps it focusable and selectable while rejecting
        typing and paste. It is NOT simulated with a no-op onChange — the native text
        buffer would keep typed characters when the controlled value does not change. */}
        <View
          role="combobox"
          accessibilityLabel={props.label}
          // A combobox reports whether its list is showing (ARIA requires aria-expanded).
          accessibilityState={{
            expanded: open(),
          }}
          disabled={props.disabled}
          onPress={() => {
            if (!props.disabled)
              open.set(true)
          }}
        >
          <TextField
            label={props.label}
            value={props.value}
            variant={variant()}
            appearance={appearance()}
            readOnly
            disabled={props.disabled}
            trailingIcon="expand-more"
            onFocusChange={(focused) => {
              if (focused && !props.disabled)
                open.set(true)
            }}
            testID={props.testID}
          />
        </View>
        <Menu
          anchor={host}
          open={open()}
          onDismiss={() => open.set(false)}
          style={fieldMenuWidth(anchorWidth()) == null
            ? undefined
            : {
                width: fieldMenuWidth(anchorWidth()),
              }}
          testID={props.menuTestID ?? (props.testID
            ? `${props.testID}-menu`
            : undefined)}
        >
          <Each of={options()} key={option => option}>
            {(option, index) => (
              <MenuItem
                label={option()}
                selected={option() === props.value}
                testID={props.testID != null
                  ? `${props.testID}-opt-${index()}`
                  : undefined}
                onPress={() => {
                  props.onChange(option())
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
