/**
 * `Fab`'s press host: on the web the transparent 48dp target that carries the painted face, on the
 * native platforms the one drawn container that is also the touch target.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/extended-fab/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-3/references/androidx-material3/Ripple.kt
 */

import type { Motion } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FabModel } from './model'
import { platform, View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { fabFocusIndicator, rowShadow } from './colors'
import { FabContents } from './contents'
import { fabHostFrame } from './geometry'
import { createFabNativeGesture, createFabWebGesture } from './gesture'
import { fabFaceStyle, fabHostStyle, fabWebPaint } from './layout'

/** Web hit-tests the border box (`elementFromPoint`), so `hitSlop` never grows it. */
const IS_WEB = platform.os === 'web'

export function FabControl(props: {
  model: FabModel
  md: BaseTheme
  press: Motion
  ripple: RippleApi
}) {
  const model = props.model
  const gesture = IS_WEB
    ? createFabWebGesture({
        model,
        md: props.md,
        press: props.press,
        ripple: props.ripple,
      })
    : createFabNativeGesture({
        model,
        md: props.md,
        press: props.press,
        ripple: props.ripple,
      })

  const face = () => fabFaceStyle({
    height: model.metrics().height,
    width: model.metrics().width,
    leadingSpace: model.metrics().leadingSpace,
    trailingSpace: model.metrics().trailingSpace,
    corner: cornerRadiusFrom(props.md, model.metrics().shape, model.metrics().height),
    background: model.colors().container.color(),
    shadow: rowShadow(model.colors().container.elevation(), model.colors().container.shadowColor()),
    startAligned: model.morphing() && model.labelShown(),
    iconLabelSpace: model.metrics().iconLabelSpace,
    spring: springFrom(props.md, 'fastEffects'),
    standard: bezierFrom(props.md, 'standard'),
  })
  const paint = () => fabWebPaint({
    disabled: model.props.disabled === true,
    disabledContainer: model.colors().disabledContainer(),
    background: model.hovered()
      ? model.layer(model.colors().hovered)
      : model.focused()
        ? model.layer(model.colors().focused)
        : undefined,
    shadow: rowShadow(
      model.down()
        ? model.colors().pressed.container.elevation()
        : model.hovered()
          ? model.colors().hovered.container.elevation()
          : model.focused()
            ? model.colors().focused.container.elevation()
            : model.colors().container.elevation(),
      model.colors().container.shadowColor(),
    ),
    // The web face is not the focus stop and cannot carry `focusVisibleStyle`, so the
    // ring follows `focused`; a press never focuses the control.
    ring: model.focused()
      ? fabFocusIndicator(model.colors().focus.indicator)
      : {},
  })
  const contents = <FabContents model={model} ripple={props.ripple} />

  return IS_WEB
    ? (
        <View
          accessible
          role="button"
          disabled={model.props.disabled}
          onPress={model.props.disabled ? undefined : model.props.onPress}
          accessibilityLabel={model.props.accessibilityLabel ?? model.props.label}
          accessibilityState={model.props.disabled
            ? { disabled: true }
            : undefined}
          testID={model.props.testID}
          {...gesture}
          android={{
            ripple: {
              color: model.rippleColor(),
              foreground: true,
            },
          }}
          class={model.props.class}
          style={[
            fabHostStyle(fabHostFrame(model.metrics())),
            props.press.style,
          ]}
        >
          <View
            onLayout={props.ripple.touchProps.onLayout}
            style={[
              face(),
              paint(),
              { pointerEvents: 'none' as const },
              model.props.style,
            ]}
          >
            {contents}
          </View>
        </View>
      )
    : (
        <View
          accessible
          role="button"
          disabled={model.props.disabled}
          onPress={model.props.disabled ? undefined : model.props.onPress}
          accessibilityLabel={model.props.accessibilityLabel ?? model.props.label}
          accessibilityState={model.props.disabled
            ? { disabled: true }
            : undefined}
          hitSlop={hitSlopForTarget(model.metrics().height, model.metrics().height)}
          testID={model.props.testID}
          {...gesture}
          android={{
            ripple: {
              color: model.rippleColor(),
              foreground: true,
            },
          }}
          class={model.props.class}
          style={[
            face(),
            { alignSelf: 'flex-start' as const },
            props.press.style,
            model.props.style,
          ]}
          hoverStyle={{
            backgroundColor: model.layer(model.colors().hovered),
            // The hub FAB sets KEEP hover elevation (L3 → L4), unlike buttons.
            ...rowShadow(model.colors().hovered.container.elevation(), model.colors().container.shadowColor()),
          }}
          focusStyle={{
            backgroundColor: model.layer(model.colors().focused),
            ...rowShadow(model.colors().focused.container.elevation(), model.colors().container.shadowColor()),
          }}
          // The KEYBOARD cue (`focus-visible:`), so the resting/hover faces never
          // ring.
          focusVisibleStyle={fabFocusIndicator(model.colors().focus.indicator)}
          activeStyle={{
            ...rowShadow(model.colors().pressed.container.elevation(), model.colors().container.shadowColor()),
          }}
          disabledStyle={{
            backgroundColor: model.colors().disabledContainer(),
            // No disabled tokens in the hub sets: shadow dropped per the Button precedent.
            boxShadow: 'none',
          }}
        >
          {contents}
        </View>
      )
}
