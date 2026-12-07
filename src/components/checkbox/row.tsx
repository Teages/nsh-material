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
import { checkboxCircleFrame, checkboxFocusRingStyle, checkboxRowFrame } from './layout'

/** The hub makes the label part of the target, so the row is ONE control. */
export function CheckboxRow(props: { model: CheckboxModel }) {
  const m = props.model
  const hoverFocus = createCheckboxHoverFocus(m)
  const press = createCheckboxRowPress(m)
  /**
   * The ring's inline rows: the row's `focus-visible` class opens the outline, and a disabled row
   * draws none. NOTE: no `outlineStyle` here, so the class is the only switch.
   */
  const ring = () => (m.props.disabled
    ? null
    : checkboxFocusRingStyle(m.focusRing()))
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
      class={m.props.class
        ? `group/md-checkbox ${m.props.class}`
        : 'group/md-checkbox'}
      style={[
        checkboxRowFrame(),
        m.props.style,
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        class={ring() === null
          ? 'outline-none'
          : 'outline-none group-focus-visible/md-checkbox:outline-solid'}
        style={[
          checkboxCircleFrame(m.layerSize(), m.layerShape()),
          {
            backgroundColor: m.rowLayer(),
            // The projected circle is no focus stop: the row's group/md-checkbox turns the
            // outline solid on focus-visible.
            ...(ring() ?? {}),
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
