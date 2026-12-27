/**
 * `Button`: the filled, tonal, elevated, outlined and text actions, with their toggle rows, the
 * loading slot and the leading/trailing icon slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ToggleButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 */

import type { ButtonStateLayer } from './colors'
import type { ButtonTokenContract } from './tokens'
import type { ButtonProps } from './types'

import { computed, platform, Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, stateLayerBackground } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom } from '../../foundation/token/read'
import { CircularProgress } from '../progress'
import { useTooltipDescribedBy } from '../tooltip/description'
import { buttonAccessibilityState } from './a11y'
import { buttonColors, buttonContainerBackground } from './colors'
import { pressedCorner, restCorner } from './data'
import { createButtonGesture } from './gesture'
import { createInkLayer, createInteractionState } from './interaction'
import { buttonFocusIndicator, buttonInkFaceStyle, buttonLabelStyle, buttonRootStyle } from './layout'
import { LoadingSlot } from './loading-slot'
import { toggleIconState } from './toggle'
import { BUTTON_SIZE_TOKENS, BUTTON_TOKENS } from './tokens'

const IS_ANDROID = platform.os === 'android'

/** The primary action buttons of MD3: filled, tonal, elevated, outlined and text. */
export function Button(props: ButtonProps) {
  const variant = props.variant ?? 'filled'
  // specs.md Configurations: size defaults to Small (40dp) for M3 and Expressive.
  const size = props.size ?? 'sm'
  const shape = props.shape ?? 'round'
  const ripple = createRipple()
  /**
   * NOTE: nsh looks a context up once, so the tokens bind in the body; the
   * component's own defaults keep an unregistered button rendering.
   */
  const tokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const md = useMaterialTheme()
  const sz = tokens[BUTTON_SIZE_TOKENS[size]]
  const state = createInteractionState()

  // FIXME(nsh): state.interaction() treats any focus as focused, swapping label and
  // Canvas/Image icon tokens on pointer focus too. Needs a JS focus-visible flag/event
  // from nsh (group-focus-visible/ cannot tint Canvas/Image icons or override reactive
  // inline token styles).
  const colors = computed(() =>
    buttonColors(
      props.variant ?? 'filled',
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
  const layer = (row: ButtonStateLayer): string =>
    stateLayerBackground(colors().container, row.color, row.opacity)

  const engaged = () =>
    props.selected !== undefined
    && tokens[props.variant ?? 'filled'].toggle.on()

  const leadingIcon = computed(() =>
    toggleIconState({
      icon: props.icon,
      selectedIcon: props.selectedIcon,
      selected: engaged() && props.selected === true,
    }),
  )
  const gesture = createButtonGesture({
    props,
    ripple,
    state,
    captureRippleLayer: ink.capture,
  })
  const describedBy = useTooltipDescribedBy(() => props.accessibilityLabel ?? props.label)

  // NOTE: ARIA's button role supports no checked state, so an engaged toggle
  // reports `pressed` (aria-pressed) rather than `checked`. The expression stays
  // inline because a body const would freeze across the undefined→false edge.

  return (
    <View
      // NOTE: spread, never `ref={props.ref}` — the compiler writes a ref value
      // back into the read-only props proxy and the write throws.
      {...(props.ref
        ? { ref: props.ref }
        : {})}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescribedBy={describedBy()}
      disabled={props.disabled}
      onPress={props.loading || props.disabled || props.onPress === undefined
        ? undefined
        : ripple.wrapOnPress(props.onPress)}
      accessibilityState={buttonAccessibilityState({
        engaged: engaged(),
        selected: props.selected,
        loading: props.loading,
        disabled: props.disabled,
      })}
      hitSlop={hitSlopForTarget(sz.container.height(), sz.container.height())}
      testID={props.testID}
      {...gesture}
      class={props.class}
      style={buttonRootStyle({
        height: sz.container.height(),
        leadingSpace: sz.leadingSpace(),
        trailingSpace: sz.trailingSpace(),
        iconLabelSpace: sz.iconLabelSpace(),
        corner: restCorner(sz, shape, engaged() && props.selected === true),
        outlineWidth: sz.outlined.outline.width(),
        outlined: variant === 'outlined' && Boolean(colors().outline),
        borderColor: colors().outline ?? undefined,
        background: buttonContainerBackground(colors(), {
          disabled: props.disabled,
          loading: props.loading,
          pressed: state.pressed(),
          hovered: state.hovered(),
        }),
        boxShadow: colors().elevation.boxShadow,
        transparent: colors().container === null,
        fullWidth: props.fullWidth,
        spring: sz.pressed.container.cornerSize.motion.spring(),
        standard: bezierFrom(md, 'standard'),
        android: IS_ANDROID,
        style: props.style,
      })}
      hoverStyle={{
        backgroundColor: layer(colors().hovered),
      }}
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither cue.
      focusVisibleStyle={{
        backgroundColor: layer(colors().focused),
        ...buttonFocusIndicator(tokens[props.variant ?? 'filled'].focus.indicator),
      }}
      activeStyle={{
        borderRadius: pressedCorner(sz),
      }}
      disabledStyle={{
        boxShadow: 'none',
      }}
    >
      {ripple.ink(ink.layer(), buttonInkFaceStyle({
        corner: state.pressed()
          ? pressedCorner(sz)
          : restCorner(sz, shape, engaged() && props.selected === true),
        spring: sz.pressed.container.cornerSize.motion.spring(),
        standard: bezierFrom(md, 'standard'),
        android: IS_ANDROID,
      }))}
      {props.loading
        ? (
            <LoadingSlot
              icon={leadingIcon().icon}
              size={sz.icon.size()}
              color={colors().icon}
              strokeWidth={leadingIcon().strokeWidth}
              spinner={(
                <CircularProgress
                  size={18}
                  strokeWidth={2.5}
                  color={colors().pressed.color}
                />
              )}
            />
          )
        : (
            <RenderIconSlot
              slot={leadingIcon().icon}
              size={sz.icon.size()}
              color={colors().icon}
              strokeWidth={leadingIcon().strokeWidth}
            />
          )}
      {props.children
        ?? (props.label != null
          ? (
              <Text style={buttonLabelStyle({
                type: sz.labelText(),
                color: colors().labelText,
                spring: sz.pressed.container.cornerSize.motion.spring(),
                standard: bezierFrom(md, 'standard'),
              })}
              >{props.label}
              </Text>
            )
          : null)}
      <RenderIconSlot slot={props.trailingIcon} size={sz.icon.size()} color={colors().icon} />
    </View>
  )
}
