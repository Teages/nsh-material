/**
 * `Fab`'s press host: the drawn container itself, the 48dp touch target on every platform (a small
 * set grows it with `hitSlop`) and the layer its hover/focus/press states paint.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/extended-fab/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { Motion } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FabModel } from './model'
import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { useTooltipDescribedBy } from '../tooltip/description'
import { fabFocusIndicator, fabSysFocusRing, rowShadow } from './colors'
import { FabContents } from './contents'
import { createFabGesture } from './gesture'
import { fabBoxStyle, fabContentStyle } from './layout'

export function FabControl(props: {
  model: FabModel
  md: BaseTheme
  press: Motion
  ripple: RippleApi
}) {
  const model = props.model
  const describedBy = useTooltipDescribedBy(() => model.props.accessibilityLabel ?? model.props.label)
  const gesture = createFabGesture({
    model,
    md: props.md,
    press: props.press,
    ripple: props.ripple,
  })

  const corner = () => cornerRadiusFrom(props.md, model.metrics().shape, model.metrics().height)
  /** The container fill: press outranks hover, and both sit over the resting container row. */
  const background = () => {
    const rows = model.colors()
    if (model.down())
      return model.layer(rows.pressed)
    if (model.hovered())
      return model.layer(rows.hovered)
    return rows.container.color()
  }
  const box = () => fabBoxStyle({
    height: model.metrics().height,
    width: model.metrics().width,
    corner: corner(),
    background: background(),
    shadow: rowShadow(model.colors().container.elevation(), model.colors().container.shadowColor()),
    spring: springFrom(props.md, 'fastEffects'),
    standard: bezierFrom(props.md, 'standard'),
  })
  const content = () => fabContentStyle({
    corner: corner(),
    leadingSpace: model.metrics().leadingSpace,
    trailingSpace: model.metrics().trailingSpace,
    startAligned: model.morphing() && model.labelShown(),
    iconLabelSpace: model.metrics().iconLabelSpace,
  })
  /**
   * The set's own `focus.indicator` rows when it publishes them (only the baseline `surface` set
   * does); every other colorway, and the labeled form whose Extended rows publish none, keeps the
   * sys ring so a keyboard focus is always visible.
   */
  const focusRing = () => {
    const set = fabFocusIndicator(model.colors().focus.indicator)
    return Object.keys(set).length === 0
      ? fabSysFocusRing(props.md)
      : set
  }

  return (
    <View
      accessible
      role="button"
      disabled={model.props.disabled}
      onPress={model.props.disabled || model.props.onPress === undefined
        ? undefined
        : props.ripple.wrapOnPress(model.props.onPress)}
      accessibilityLabel={model.props.accessibilityLabel ?? model.props.label}
      accessibilityDescribedBy={describedBy()}
      accessibilityState={model.props.disabled
        ? { disabled: true }
        : undefined}
      hitSlop={hitSlopForTarget(model.metrics().height, model.metrics().height)}
      testID={model.props.testID}
      {...gesture}
      class={model.props.class}
      style={[
        box(),
        { alignSelf: 'flex-start' as const },
        props.press.style,
        model.props.style,
      ]}
      hoverStyle={{
        // The fill follows the interaction signals above (press outranks hover, including a
        // pointer that arrived with hover); hover keeps the hub FAB's L4 elevation.
        // The hub FAB sets KEEP hover elevation (L3 → L4), unlike buttons.
        ...rowShadow(model.colors().hovered.container.elevation(), model.colors().container.shadowColor()),
      }}
      // The focus layer, its elevation and the ring all follow `focus-visible:`:
      // the focus a press leaves behind draws none of them.
      focusVisibleStyle={{
        backgroundColor: model.layer(model.colors().focused),
        ...rowShadow(model.colors().focused.container.elevation(), model.colors().container.shadowColor()),
        ...focusRing(),
      }}
      activeStyle={{
        backgroundColor: model.layer(model.colors().pressed),
        ...rowShadow(model.colors().pressed.container.elevation(), model.colors().container.shadowColor()),
      }}
      disabledStyle={{
        backgroundColor: model.colors().disabledContainer(),
        // No disabled tokens in the hub sets: shadow dropped per the Button precedent.
        boxShadow: 'none',
      }}
    >
      <View
        testID={model.props.testID != null
          ? `${model.props.testID}-face`
          : undefined}
        style={content()}
      >
        <FabContents model={model} ripple={props.ripple} />
      </View>
    </View>
  )
}
