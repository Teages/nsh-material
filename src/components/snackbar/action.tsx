/**
 * Snackbar's action layer: the text button with its own ripple and state layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SnackbarColors, SnackbarInteraction } from './data'
import type { SnackbarTokenContract } from './tokens'

import { computed, signal, Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { stateLayerBackground } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { IS_ANDROID, snackbarColors } from './data'
import { snackbarActionTarget, snackbarFocusRing } from './layout'

/** The action text button: ripple + own-frame state layers. */
export function SnackbarAction(props: {
  label: string
  onPress: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  nodeRef?: (node: ViewRef) => void
  /** Whether the button is a stop of the Tab order: `false` for a departing row's pill. */
  focusable?: boolean
  testID?: string
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  // NOTE: the engine has no press-cancel callback, but `onPressUp` ends the
  // press (release/move-away/cancel) and leave/blur end the other two states.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): SnackbarInteraction =>
    pressed()
      ? 'pressed'
      : focused()
        ? 'focus'
        : hovered()
          ? 'hover'
          : 'rest'
  const content = computed(() => snackbarColors(props.tokens, interaction()))
  const pressedLayer = () => stateLayerBackground(
    props.colors().container,
    props.tokens.action.pressed.stateLayer.color(),
    props.tokens.action.pressed.stateLayer.opacity(),
  )
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      focusable={props.focusable}
      testID={props.testID}
      onTouchStart={ripple.touchProps.onTouchStart}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={(e) => {
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={ripple.android(props.colors().actionPressed)}
      style={snackbarActionTarget()}
      hoverStyle={{ backgroundColor: props.colors().actionHover }}
      focusStyle={{ backgroundColor: props.colors().actionFocus }}
      focusVisibleStyle={{
        backgroundColor: props.colors().actionFocus,
        ...snackbarFocusRing(md),
      }}
      activeStyle={{
        backgroundColor: pressedLayer(),
      }}
    >
      {/* The pressed ink (non-Android), clipped by this 48dp frame — the frame IS
          the target, not a `hitSlop`, because that clip would cut the slop too. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.colors().actionPressed)}
      {/* label-large. */}
      <Text style={[
        props.tokens.action.labelText.type(),
        { color: content().action },
      ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
