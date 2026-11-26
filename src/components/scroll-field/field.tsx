/**
 * The scroll field's host: the one `adjustable` element with its a11y surface, its focus/hover state
 * layers, its focus ring, the web ripple's ink and the row stack the wheel mounts around its position.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldGesture } from './gesture'
import type { ScrollFieldSteppers } from './keys'
import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { scrollFieldValueText } from './a11y'
import { IS_ANDROID, scrollFieldFill, scrollFieldStateFill } from './data'
import { DRAG_SLOP } from './gesture'
import { scrollFieldRowWindow } from './layout'
import { renderScrollFieldRow } from './row'

function scrollFieldFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  if (thickness === null)
    return {}
  const color = md.sys.color.secondary()
  return {
    outlineWidth: thickness,
    outlineStyle: 'solid',
    outlineColor: color,
    boxShadow: `0 0 0 ${thickness}px ${color}`,
  }
}

export function ScrollFieldField(props: {
  model: ScrollFieldModel
  gesture: ScrollFieldGesture
  wheel: ScrollFieldWheel
  steppers: ScrollFieldSteppers
}) {
  const md = useMaterialTheme()
  const m = props.model
  const g = props.gesture
  const p = m.props
  /** The state the container's fill resolves for (press rides the ripple, not the layer). */
  const state = () => ({
    enabled: m.enabled(),
    focused: m.focused(),
    hovered: m.hovered(),
  })
  const fill = () => scrollFieldFill(m.overrides(), m.colors(), md, state())
  /** A hover/focus surface: the resting fill under one state layer. */
  const stateFill = (interaction: 'focus' | 'hover') =>
    scrollFieldStateFill(m.overrides(), m.colors(), md, m.enabled(), interaction)

  return (
    <View
      ref={(node) => {
        m.fieldNode.node = node
      }}
      role="adjustable"
      disabled={p.disabled}
      // TODO(nsh): non-pressable views miss Tab focus — remove when adjustable views are keyboard focusable by default.
      focusable={m.enabled()}
      accessibilityLabel={p.accessibilityLabel}
      // TODO(nsh): one spoken value must carry both label and position — remove
      // when the bridges announce the option and numeric range separately.
      accessibilityValue={{
        min: 0,
        max: m.count() - 1,
        now: m.index(),
        text: p.formatValueText
          ? p.formatValueText(m.index(), m.count(), m.labelAt(m.index()))
          : scrollFieldValueText(m.labelAt(m.index()), m.index(), m.count()),
      }}
      // Increment and decrement adapt Compose’s setProgress to nsh adjustable actions.
      accessibilityActions={[
        { name: 'increment' },
        { name: 'decrement' },
      ]}
      onAccessibilityAction={(e) => {
        if (p.disabled)
          return
        if (e.actionName === 'increment')
          props.steppers.step(1)
        else if (e.actionName === 'decrement')
          props.steppers.step(-1)
      }}
      testID={p.testID}
      class={p.class}
      onFocus={() => m.focused.set(true)}
      onBlur={() => {
        m.focused.set(false)
      }}
      onMouseEnter={() => {
        if (m.enabled())
          m.hovered.set(true)
      }}
      onMouseLeave={() => m.hovered.set(false)}
      panActivation={{ activeOffsetY: DRAG_SLOP, failOffsetX: 40 }}
      onStartShouldSetResponder={() => m.enabled()}
      onResponderGrant={g.onResponderGrant}
      onResponderMove={g.onResponderMove}
      onResponderRelease={g.onResponderRelease}
      onResponderTerminate={g.onResponderTerminate}
      onLayout={m.ripple.touchProps.onLayout}
      hoverStyle={{
        backgroundColor: stateFill('hover'),
      }}
      focusStyle={{
        backgroundColor: stateFill('focus'),
      }}
      // TODO(nsh): focus outlines need a shadow fallback on other backends — remove
      // when all backends paint the outline.
      focusVisibleStyle={scrollFieldFocusRing(md)}
      style={[
        {
          width: p.width ?? '100%',
          height: m.boxH(),
          borderRadius: m.radius(),
          backgroundColor: fill(),
          overflow: 'hidden',
        },
        p.style,
      ]}
    >
      {IS_ANDROID
        ? null
        : m.ripple.ink({
            color: md.sys.color.onSurface(),
            opacity: md.sys.state.pressed.stateLayerOpacity(),
          })}
      {scrollFieldRowWindow(m.displayIndex(), m.count(), m.boxH(), m.itemH())
        .map(row => renderScrollFieldRow({
          model: m,
          gesture: g,
          wheel: props.wheel,
          row,
          md,
        }))}
    </View>
  )
}
