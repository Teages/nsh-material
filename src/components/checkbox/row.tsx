/**
 * The Checkbox's labelled row: ONE 48dp control, the 40dp circle with the box inside it, and the
 * label after it.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CheckboxModel } from './model'
import { Text, View } from 'nsh'
import { CheckboxBox } from './box'
import { createCheckboxHoverFocus, createCheckboxRowPress } from './gesture'
import { checkboxCircleFrame, checkboxFocusIndicator, checkboxRowFrame } from './layout'

/** The hub makes the label part of the target, so the row is ONE control. */
export function CheckboxRow(props: { model: CheckboxModel }) {
  const m = props.model
  const hoverFocus = createCheckboxHoverFocus(m)
  const press = createCheckboxRowPress(m)
  return (
    <View
      role="checkbox"
      // The label inside is part of the control, not a second stop.
      accessible
      disabled={m.props.disabled}
      accessibilityState={m.controlState()}
      accessibilityLabel={m.controlName()}
      accessibilityHint={m.controlHint()}
      testID={m.props.testID}
      onPress={m.props.disabled ? undefined : m.toggle}
      {...hoverFocus}
      onPressDown={press.onPressDown}
      onPressUp={press.onPressUp}
      class={m.props.class}
      style={[
        checkboxRowFrame(),
        m.props.style,
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          checkboxCircleFrame(m.layerSize(), m.layerShape()),
          {
            backgroundColor: m.rowLayer(),
            // A projected frame, not a stop: it cannot carry
            // `focusVisibleStyle`, so the control's `focused` gate stands in.
            // FIXME(nsh): that gate lets a press's focus draw the ring too, which is the
            // keyboard's cue only. Move it to `focusVisibleStyle` once a frame that is no
            // focus stop can read focus-visible (`group-focus-visible:` /
            // `focusVisibleWithinStyle`).
            ...(m.focused() && !m.props.disabled
              // eslint-disable-next-line no-restricted-syntax -- the projected circle is no focus stop, so the ring cannot live in `focusVisibleStyle`
              ? checkboxFocusIndicator(m.focusRing())
              : { outlineStyle: 'none' as const }),
          },
        ]}
      >
        <CheckboxBox model={m} />
      </View>
      <Text style={[
        m.labelTypeStyle(),
        // The hub fixes the adjacent label at on-surface in every state.
        {
          color: m.labelColor(),
        },
      ]}
      >
        {/* Through `props`, so a label change stays a live binding. */}
        {m.props.label ?? ''}
      </Text>
    </View>
  )
}
