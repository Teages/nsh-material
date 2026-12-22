/**
 * `IconButton`: the icon-only actions of MD3 — standard, filled, tonal, outlined and tinted.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { IconButtonStateLayerValues } from './icon-button-colors'
import type { IconButtonTokenContract } from './icon-button-tokens'
import type { IconButtonProps } from './types'

import { computed, platform, signal, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, stateLayerBackground } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom } from '../../foundation/token/read'
import { Tooltip } from '../tooltip'
import { useTooltipDescribedBy } from '../tooltip/description'
import { iconButtonAccessibilityState, iconButtonAccessibleLabel, iconButtonTooltipLabel } from './a11y'
import { iconButtonRestCorner, iconButtonSize } from './data'
import { iconButtonVisualSize } from './geometry'
import { iconButtonColors } from './icon-button-colors'
import { createIconButtonGesture } from './icon-button-gesture'
import {
  iconButtonContentStyle,
  iconButtonFaceStyle,
} from './icon-button-layout'
import { ICON_BUTTON_SIZE_TOKENS, ICON_BUTTON_TOKENS } from './icon-button-tokens'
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
  const shape = () => props.shape ?? 'round'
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

  /** A state layer over the container, as the `hoverStyle`/`focusVisibleStyle` fill. */
  const layer = (row: IconButtonStateLayerValues): string =>
    stateLayerBackground(colors().container, row.color, row.opacity)

  const iconState = computed(() => iconButtonToggleIcon(props))

  const visualSize = () => iconButtonVisualSize(props.style, geo().width, geo().row.container.height())

  const faceStyle = () => iconButtonFaceStyle({
    width: geo().width,
    height: geo().row.container.height(),
    corner: iconButtonRestCorner(geo().row, props.selected, shape()),
    outlineWidth: geo().row.outlined.outline.width(),
    borderColor: colors().outline ?? undefined,
    container: colors().container,
    spring: geo().row.pressed.container.cornerSize.motion.spring(),
    standard: bezierFrom(md, 'standard'),
    android: IS_ANDROID,
    style: props.style,
  })
  /** The clipped layer inside the face: the ink's frame, its radius following the press morph. */
  const contentStyle = () => iconButtonContentStyle({
    corner: state.pressed()
      ? geo().row.pressed.container.shape()
      : iconButtonRestCorner(geo().row, props.selected, shape()),
    spring: geo().row.pressed.container.cornerSize.motion.spring(),
    standard: bezierFrom(md, 'standard'),
    android: IS_ANDROID,
  })
  const tooltipLabel = () => iconButtonTooltipLabel(props)

  /** The control's own view, written by its ref and read by its gesture on the focus edge. */
  const selfNode: { node: ViewRef | undefined } = { node: undefined }

  const gesture = createIconButtonGesture({
    props,
    ripple,
    state,
    tooltipFocused,
    captureRippleLayer: ink.capture,
    selfNode,
  })

  const control = () => {
    const describedBy = useTooltipDescribedBy(() => iconButtonAccessibleLabel(props))
    return (
      <View
        // The control's own node AND the caller's, in one callback: the compiler writes a ref value
        // that is neither a signal nor a function back into `props`, which is read-only, so a bare
        // `ref={props.ref}` would throw — and a spread of it would leave the node unread here. The
        // node is the gesture's: a focus the library moved onto it (a modal's open pass,
        // `focusSilently`) reveals no tooltip.
        ref={(node: ViewRef) => {
          selfNode.node = node
          if (typeof props.ref === 'function')
            props.ref(node)
        }}
        role="button"
        focusable={props.focusable}
        disabled={props.disabled}
        onPress={props.disabled || props.onPress === undefined
          ? undefined
          : ripple.wrapOnPress(props.onPress)}
        accessibilityLabel={iconButtonAccessibleLabel(props)}
        accessibilityDescribedBy={describedBy()}
        accessibilityState={iconButtonAccessibilityState({
          selected: props.selected,
          expanded: props.expanded,
          disabled: props.disabled,
        })}
        hitSlop={hitSlopForTarget(visualSize().width, visualSize().height)}
        testID={props.testID}
        {...gesture}
        class={props.class}
        style={faceStyle()}
        hoverStyle={{
          backgroundColor: layer(colors().hovered),
        }}
        // The focus layer and ring both follow `focus-visible:`: the focus a press
        // leaves behind draws neither cue.
        focusVisibleStyle={{
          backgroundColor: layer(colors().focused),
          ...buttonFocusIndicator(tokens[props.variant ?? 'standard'].focus.indicator),
        }}
        activeStyle={{
          borderRadius: geo().row.pressed.container.shape(),
        }}
      >
        <View
          testID={props.testID != null
            ? `${props.testID}-face`
            : undefined}
          onLayout={ripple.touchProps.onLayout}
          style={contentStyle()}
        >
          {ripple.ink(ink.layer())}
          <RenderIconSlot
            slot={iconState().icon}
            size={geo().row.icon.size()}
            color={colors().content}
            strokeWidth={iconState().strokeWidth}
          />
        </View>
      </View>
    )
  }

  return (
    <If when={tooltipLabel() != null} else={control}>
      <Tooltip
        label={tooltipLabel() ?? ''}
        wrapper="neutral"
        // A surface this control opens (`expanded`) owns the keyboard: no focus reveal while it
        // shows. (`tooltipFocused` is cleared there too — see ./icon-button-gesture.)
        reveal={tooltipFocused() && !props.expanded}
        testID={props.testID
          ? `${props.testID}-tooltip`
          : undefined}
      >
        {control}
      </Tooltip>
    </If>
  )
}
