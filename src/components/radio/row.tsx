/**
 * The labelled radio row: `label` given, the radio becomes ONE 48dp control with the text inside its
 * press target and its accessibility element.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { RadioModel } from './model'
import { Text, View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { typeStyleFrom } from '../../foundation/token/read'
import { RadioGlyph } from './glyph'
import { radioRowPlacement } from './layout'

export function RadioRow(props: { model: RadioModel }) {
  const md = useMaterialTheme()
  const m = props.model
  return (
    <View
      role="radio"
      // The label inside is part of the control, not a second stop.
      accessible
      disabled={m.props.disabled}
      accessibilityState={{ checked: m.props.checked, disabled: m.props.disabled }}
      accessibilityLabel={m.controlName()}
      accessibilityHint={m.props.accessibilityHint}
      testID={m.props.testID}
      // The row is 48dp tall, so it IS the target (no hitSlop needed).
      onPress={() => {
        if (!m.props.disabled)
          m.props.onChange?.()
      }}
      {...m.trackHoverFocus}
      onPressDown={() => {
        if (!m.props.disabled)
          m.pressed.set(true)
      }}
      onPressUp={() => {
        m.pressed.set(false)
      }}
      class={m.props.class
        ? `group/md-radio ${m.props.class}`
        : 'group/md-radio'}
      style={[
        radioRowPlacement({ padded: false }),
        m.props.style,
      ]}
    >
      <RadioGlyph
        selected={m.props.checked}
        iconColor={m.glyphColors().icon}
        layerColor={m.rowLayer()}
        hidden
        disabled={m.props.disabled}
        tokens={m.tokens}
      />
      <Text style={[
        typeStyleFrom(md, 'bodyLarge'),
        { color: m.colors().label },
      ]}
      >
        {/* Through `props`, so a label change stays a live binding. */}
        {m.props.label ?? ''}
      </Text>
    </View>
  )
}
