/**
 * One radio group row: the `role="radio"` row with its own state layers, its roving-focus stop and
 * the never-dimming label.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { RovingFocus } from '../../foundation/roving-focus'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RadioTokenContract } from './tokens'
import type { RadioGroupOption, RadioGroupProps } from './types'
import { Text, View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { typeStyleFrom } from '../../foundation/token/read'
import { RadioGlyph } from './glyph'
import { radioRowPlacement } from './layout'
import { createRadioRowModel } from './model'

export function RadioGroupRow(props: {
  /** This row's option, read live through the group's `Each` accessor. */
  option: () => RadioGroupOption
  /** This row's position in the group. */
  index: () => number
  /** The group's props: the selected id, the change event and the test id prefix. */
  group: RadioGroupProps
  /** The group's ONE Tab stop and its arrow keys (`foundation/roving-focus`). */
  roving: RovingFocus
  /** The group's token tree (one context lookup, bound by RadioGroup). */
  tokens: ComponentTokenTree<RadioTokenContract>
}) {
  const md = useMaterialTheme()
  const option = props.option
  const group = props.group
  const roving = props.roving
  // Per-row state — runs once per row; rows persist across selection changes, so the signals and the
  // dot's animated values live for the row's lifetime.
  const model = createRadioRowModel(
    {
      selected: () => group.value === option().id,
      disabled: () => option().disabled === true,
    },
    props.tokens,
  )
  const disabled = () => model.state.disabled()

  // The row's roving-focus callbacks, composed with its own focus signal.
  const rovingItem = roving.itemProps(props.index())

  return (
    <View
      role="radio"
      ref={rovingItem.ref}
      focusable={roving.isStop(props.index())}
      // The label inside it is part of the control, not a second stop.
      accessible
      disabled={disabled()}
      accessibilityState={{
        checked: model.state.selected(),
        disabled: disabled(),
      }}
      accessibilityLabel={option().label}
      testID={group.testID
        ? `${group.testID}-${option().id}`
        : option().id}
      onPress={() => {
        // Single-select, no deselect: an already-selected row is a no-op.
        if (disabled() || model.state.selected())
          return
        group.onChange?.(option().id)
      }}
      onMouseEnter={() => model.hovered.set(true)}
      onMouseLeave={() => model.hovered.set(false)}
      onFocus={() => {
        model.focused.set(true)
        rovingItem.onFocus()
      }}
      onBlur={() => {
        model.focused.set(false)
        rovingItem.onBlur()
      }}
      onPressDown={() => {
        if (!disabled())
          model.pressed.set(true)
      }}
      onPressUp={() => {
        model.pressed.set(false)
      }}
      class="group/md-radio"
      style={radioRowPlacement({ padded: true })}
    >
      <RadioGlyph
        selected={model.state.selected()}
        iconColor={model.colors().icon}
        layerColor={model.layerColor()}
        hidden
        disabled={disabled()}
        tokens={props.tokens}
      />
      {/* The adjacent label: on-surface, never dimming (the hub's label rule). */}
      <Text style={[
        typeStyleFrom(md, 'bodyLarge'),
        { color: model.colors().label },
      ]}
      >
        {option().label}
      </Text>
    </View>
  )
}
