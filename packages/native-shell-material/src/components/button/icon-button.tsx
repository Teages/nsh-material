/**
 * `IconButton`: the icon-only actions of MD3 — standard, filled, tonal, outlined and tinted.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/IconButton.kt
 * - .agents/skills/material-3/references/androidx-material3/Ripple.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { IconButtonStateLayerValues } from './icon-button-colors'
import type { IconButtonTokenContract } from './icon-button-tokens'
import type { IconButtonProps } from './types'

import { computed, platform, signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom } from '../../foundation/token/read'
import { Tooltip } from '../tooltip'
import { iconButtonAccessibilityState, iconButtonTooltipLabel } from './a11y'
import { iconButtonRestCorner, iconButtonSize } from './data'
import { iconButtonTouchFrame, iconButtonVisualSize } from './geometry'
import { iconButtonColors } from './icon-button-colors'
import { createIconButtonGesture } from './icon-button-gesture'
import {
  iconButtonFaceStyle,
  iconButtonTouchStyle,
  iconButtonWebFaceStyle,
} from './icon-button-layout'
import { ICON_BUTTON_SIZE_TOKENS, ICON_BUTTON_TOKENS } from './icon-button-tokens'
import { renderIconSlot } from './icons'
import { createInkLayer, createInteractionState } from './interaction'
import { buttonFocusIndicator } from './layout'
import { iconButtonToggleIcon } from './toggle'

const IS_ANDROID = platform.os === 'android'

/** The icon-only actions of MD3: standard, filled, tonal, outlined and tinted. */
export function IconButton(props: IconButtonProps) {
  const ripple = createRipple()

  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)
  const md = useMaterialTheme()

  const geo = computed(() => iconButtonSize(ICON_BUTTON_SIZE_TOKENS[props.size ?? 'sm'], props.width, tokens))
  // The control's own keyboard focus (the neutral wrapper cannot carry it).
  const tooltipFocused = signal(false)
  const state = createInteractionState()
  const colors = computed(() =>
    iconButtonColors(
      props.variant ?? 'standard',
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: state.interaction(),
      },
      tokens,
    ),
  )

  const ink = createInkLayer(() => colors().pressed)

  /** A state layer over the container, as the `hoverStyle`/`focusStyle` fill. */
  const layer = (row: IconButtonStateLayerValues): string =>
    stateLayerBackground(colors().container, row.color, row.opacity)

  const iconState = computed(() => iconButtonToggleIcon(props))

  const visualSize = () => iconButtonVisualSize(props.style, geo().width, geo().row.container.height())

  const faceStyle = () => iconButtonFaceStyle({
    width: geo().width,
    height: geo().row.container.height(),
    corner: iconButtonRestCorner(geo().row, props.selected),
    outlineWidth: geo().row.outlined.outline.width(),
    borderColor: colors().outline ?? undefined,
    container: colors().container,
    spring: geo().row.pressed.container.cornerSize.motion.spring(),
    standard: bezierFrom(md, 'standard'),
    android: IS_ANDROID,
    style: props.style,
  })
  const webFaceState = () => iconButtonWebFaceStyle({
    container: colors().container,
    focusLayer: colors().focused,
    hoverLayer: colors().hovered,
    focused: state.focused(),
    hovered: state.hovered(),
    pressed: state.pressed(),
    pressedCorner: geo().row.pressed.container.shape(),
    // The web face is not the focus stop and cannot carry `focusVisibleStyle`,
    // so the ring follows `focused`.
    ring: buttonFocusIndicator(tokens[props.variant ?? 'standard'].focus.indicator),
  })
  const tooltipLabel = () => iconButtonTooltipLabel(props)

  const gesture = createIconButtonGesture({
    props,
    ripple,
    state,
    tooltipFocused,
    captureRippleLayer: ink.capture,
    visualSize,
  })

  const control = (
    <View
      // The caller's ref as a prop (see Button's ref note): absent when unset.
      {...(props.ref
        ? { ref: props.ref }
        : {})}
      role="button"
      focusable={props.focusable}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? (props.tooltip || undefined)}
      accessibilityState={iconButtonAccessibilityState({
        selected: props.selected,
        expanded: props.expanded,
        disabled: props.disabled,
      })}
      hitSlop={platform.os === 'web'
        ? undefined
        : hitSlopForTarget(geo().width, geo().row.container.height())}
      testID={props.testID}
      {...gesture}
      android={{
        ripple: {
          color: withAlpha(ink.layer().color, ink.layer().opacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={platform.os === 'web'
        ? iconButtonTouchStyle(iconButtonTouchFrame(visualSize().width, visualSize().height))
        : faceStyle()}
      hoverStyle={platform.os === 'web'
        ? undefined
        : {
            backgroundColor: layer(colors().hovered),
          }}
      focusStyle={platform.os === 'web'
        ? undefined
        : {
            backgroundColor: layer(colors().focused),
          }}
      focusVisibleStyle={platform.os === 'web'
        ? undefined
        : buttonFocusIndicator(tokens[props.variant ?? 'standard'].focus.indicator)}
      activeStyle={platform.os === 'web'
        ? undefined
        : {
            borderRadius: geo().row.pressed.container.shape(),
          }}
    >
      {platform.os === 'web'
        ? (
            <View
              onLayout={ripple.touchProps.onLayout}
              style={[
                ...faceStyle(),
                webFaceState(),
              ]}
            >
              {IS_ANDROID
                ? null
                : ripple.ink(ink.layer().color)}
              {renderIconSlot(iconState().icon, geo().row.icon.size(), colors().content, iconState().strokeWidth, iconState().filled)}
            </View>
          )
        : (
            <>
              {IS_ANDROID
                ? null
                : ripple.ink(ink.layer().color)}
              {renderIconSlot(iconState().icon, geo().row.icon.size(), colors().content, iconState().strokeWidth, iconState().filled)}
            </>
          )}
    </View>
  )

  return (
    <If when={tooltipLabel() != null} else={control}>
      <Tooltip
        label={tooltipLabel() ?? ''}
        wrapper="neutral"
        reveal={tooltipFocused()}
        testID={props.testID
          ? `${props.testID}-tooltip`
          : undefined}
      >
        {control}
      </Tooltip>
    </If>
  )
}
