/**
 * The Checkbox's unlabelled press host: the 40dp state-layer circle that is also the control, or
 * the web's transparent 48dp hit box with the circle inside it.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CheckboxModel } from './model'
import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { CheckboxBox } from './box'
import { checkboxTouchFrame } from './geometry'
import { createCheckboxHoverFocus, createCheckboxPress } from './gesture'
import { checkboxCircleFrame, checkboxFocusIndicator, checkboxInkFrame, checkboxWebHostFrame } from './layout'

/** The one-control circle (native) or hit box (web) around the box. */
export function CheckboxHost(props: { model: CheckboxModel }) {
  const m = props.model
  const hoverFocus = createCheckboxHoverFocus(m)
  const press = createCheckboxPress(m)
  const webFrame = checkboxTouchFrame(m.layerSize())
  const layerColor = m.layerColor()

  return (
    <View
      role="checkbox"
      disabled={m.props.disabled}
      accessibilityState={m.controlState()}
      accessibilityLabel={m.controlName()}
      accessibilityHint={m.controlHint()}
      hitSlop={webFrame
        ? undefined
        : hitSlopForTarget(m.layerSize(), m.layerSize())}
      testID={m.props.testID}
      onPress={m.props.disabled ? undefined : m.toggle}
      onTouchStart={press.onTouchStart}
      {...hoverFocus}
      onPressDown={press.onPressDown}
      onPressUp={press.onPressUp}
      onLayout={webFrame
        ? undefined
        : m.ripple.touchProps.onLayout}
      android={m.ripple.android({
        color: m.pressedLayer(),
        opacity: m.pressedLayerOpacity(),
      })}
      class={m.props.class}
      style={[
        webFrame
          ? checkboxWebHostFrame(webFrame)
          : {
              ...checkboxCircleFrame(m.layerSize(), m.layerShape()),
              // Clips the native ripple; the ring is an outline outside this border.
              overflow: 'hidden' as const,
            },
        m.props.style,
      ]}
      hoverStyle={webFrame
        ? undefined
        : { backgroundColor: layerColor }}
      focusStyle={webFrame
        ? undefined
        : { backgroundColor: layerColor }}
      // Under the web frame the root is only the hit box; the circle inside carries it.
      focusVisibleStyle={webFrame
        ? undefined
        : checkboxFocusIndicator(m.focusRing())}
    >
      {webFrame
        ? (
            <View
              onLayout={m.ripple.touchProps.onLayout}
              style={{
                ...checkboxCircleFrame(m.layerSize(), m.layerShape()),
                pointerEvents: 'none',
                backgroundColor: m.focused() || m.hovered()
                  ? layerColor
                  : undefined,
                // A projected frame, not a stop: the `focused` gate stands in.
                ...(m.focused() && !m.props.disabled
                  ? checkboxFocusIndicator(m.focusRing())
                  : { outlineStyle: 'none' as const }),
              }}
            >
              {m.ripple.ink(m.pressedLayer(), checkboxInkFrame(m.layerShape()))}
              <CheckboxBox model={m} />
            </View>
          )
        : (
            <>
              {m.ripple.ink(m.pressedLayer(), checkboxInkFrame(m.layerShape()))}
              <CheckboxBox model={m} />
            </>
          )}
    </View>
  )
}
