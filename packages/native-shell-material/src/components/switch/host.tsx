/**
 * The Switch's press host: the one `switch` control with its a11y surface, state styles and hit box,
 * composing the track and the web focus ring.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { createSwitchGesture } from './gesture'
import { switchHostFrame } from './layout'
import { SwitchFocusRing } from './ring'
import { SwitchTrack } from './track'

/** The control: the track, the ring and every handler the gesture layer supplies. */
export function SwitchHost(props: { model: SwitchModel }) {
  const m = props.model
  const gesture = createSwitchGesture(m)

  return (
    <View
      role="switch"
      disabled={m.props.disabled}
      {...gesture.panHandlers}
      onPress={m.press}
      accessibilityState={{ checked: !!m.props.checked, disabled: !!m.props.disabled }}
      accessibilityLabel={m.props.accessibilityLabel ?? 'Switch'}
      hitSlop={m.outset() > 0
        ? undefined
        : hitSlopForTarget(m.trackWidth(), m.trackHeight())}
      testID={m.props.testID}
      onTouchStart={gesture.onTouchStart}
      onMouseMove={gesture.onMouseMove}
      onMouseLeave={gesture.onMouseLeave}
      onPressDown={gesture.onPressDown}
      onPressUp={gesture.onPressUp}
      onLayout={m.outset() > 0
        ? undefined
        : m.ripple.touchProps.onLayout}
      onFocus={gesture.onFocus}
      onBlur={gesture.onBlur}
      android={{
        ripple: {
          color: m.pressedInk(),
          foreground: true,
        },
      }}
      class={m.props.class}
      style={[
        switchHostFrame({
          width: m.trackWidth(),
          height: m.trackHeight(),
          outset: m.outset(),
          disabled: !!m.props.disabled,
        }),
        m.props.style,
      ]}
      // No whole-track hover/focus blend: the layer is the circle on the handle.
      hoverStyle={m.props.disabled
        ? undefined
        : { cursor: 'pointer' }}
      activeStyle={m.props.disabled
        ? undefined
        : { cursor: 'pointer' }}
      // Web draws the ring on the visual face below: the host there is the hit box.
      focusVisibleStyle={m.outset() > 0
        ? undefined
        : m.focusIndicator()}
    >
      <SwitchTrack model={m} />
      <If when={m.outset() > 0 && m.focused() && !m.props.disabled}>
        <SwitchFocusRing model={m} />
      </If>
    </View>
  )
}
