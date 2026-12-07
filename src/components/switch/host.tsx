/**
 * The Switch's press host: the one `switch` control with its a11y surface, state styles and hit
 * target, composing the track.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { createSwitchGesture } from './gesture'
import { switchHostFrame } from './layout'
import { SwitchTrack } from './track'

/** The control: the track and every handler the gesture layer supplies. */
export function SwitchHost(props: { model: SwitchModel }) {
  const m = props.model
  const gesture = createSwitchGesture(m)

  return (
    <View
      role="switch"
      disabled={m.props.disabled}
      {...gesture.panHandlers}
      onPress={m.props.disabled
        ? undefined
        : m.ripple.wrapOnPress(m.press)}
      accessibilityState={{ checked: !!m.props.checked, disabled: !!m.props.disabled }}
      accessibilityLabel={m.props.accessibilityLabel ?? 'Switch'}
      hitSlop={hitSlopForTarget(m.trackWidth(), m.trackHeight())}
      testID={m.props.testID}
      onTouchStart={gesture.onTouchStart}
      onMouseMove={gesture.onMouseMove}
      onMouseLeave={gesture.onMouseLeave}
      onPressDown={gesture.onPressDown}
      onPressUp={gesture.onPressUp}
      onLayout={m.ripple.touchProps.onLayout}
      onFocus={gesture.onFocus}
      onBlur={gesture.onBlur}
      class={m.props.class}
      style={[
        switchHostFrame({
          width: m.trackWidth(),
          height: m.trackHeight(),
          radius: m.trackRadius(),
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
      // The KEYBOARD cue (`focus-visible:`), so the resting/hover faces never ring.
      focusVisibleStyle={m.focusIndicator()}
    >
      <SwitchTrack model={m} />
    </View>
  )
}
