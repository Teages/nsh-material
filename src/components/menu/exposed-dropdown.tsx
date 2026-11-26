/**
 * The exposed dropdown: a read-only field whose trailing icon opens a value menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ExposedDropdownProps } from './types'

import { signal, View } from 'nsh'
import { TextField } from '../text-field'
import { fieldMenuWidth } from './geometry'
import { MenuItem } from './item'
import { Menu } from './menu'

/** The exposed dropdown: a read-only field + a value menu. */
export function ExposedDropdown(props: ExposedDropdownProps) {
  const open = signal(false)
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const options = () => props.options
  return (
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
  )
}
