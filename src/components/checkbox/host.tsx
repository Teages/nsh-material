/**
 * The Checkbox's unlabelled press host: the 40dp state-layer circle that is also the control, on
 * every platform, grown to the 48dp target by `hitSlop`.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CheckboxModel } from './model'
import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { CheckboxBox } from './box'
import { createCheckboxHoverFocus, createCheckboxPress } from './gesture'
import { checkboxCircleFrame, checkboxFocusIndicator, checkboxInkFrame } from './layout'

/** The one-control circle around the box. */
export function CheckboxHost(props: { model: CheckboxModel }) {
  const m = props.model
  const hoverFocus = createCheckboxHoverFocus(m)
  const press = createCheckboxPress(m)
  const layerColor = m.layerColor()

  return (
    <View
      role="checkbox"
      disabled={m.props.disabled}
      accessibilityState={m.controlState()}
      accessibilityLabel={m.controlName()}
      accessibilityHint={m.controlHint()}
      hitSlop={hitSlopForTarget(m.layerSize(), m.layerSize())}
      testID={m.props.testID}
      onPress={m.props.disabled
        ? undefined
        : m.ripple.wrapOnPress(m.toggle)}
      onTouchStart={press.onTouchStart}
      {...hoverFocus}
      onPressDown={press.onPressDown}
      onPressUp={press.onPressUp}
      onLayout={m.ripple.touchProps.onLayout}
      class={m.props.class}
      style={[
        checkboxCircleFrame(m.layerSize(), m.layerShape()),
        m.props.style,
      ]}
      hoverStyle={{ backgroundColor: layerColor }}
      // No focus layer: the hub's checkbox states figure rings the focused box alone. The
      // ring is the keyboard's cue, so it follows `focus-visible:` (the focus a press
      // leaves behind draws none).
      focusVisibleStyle={checkboxFocusIndicator(m.focusRing())}
    >
      {/* The ink carries its own shaped clip (`checkboxInkFrame`), so the host
          needs none: a host that clips would cut its own web `hitSlop`. */}
      {m.ripple.ink(m.inkLayer(), checkboxInkFrame(m.layerShape()))}
      <CheckboxBox model={m} />
    </View>
  )
}
