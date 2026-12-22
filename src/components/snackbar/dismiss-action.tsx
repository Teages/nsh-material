/**
 * Snackbar's close layer: the 24dp glyph in a 48dp target with its own state layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SnackbarColors, SnackbarInteraction } from './data'
import type { SnackbarTokenContract } from './tokens'

import { computed, signal, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { createRipple } from '../../foundation/ripple'
import { stateLayerBackground } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { snackbarColors } from './data'
import { snackbarFocusRing, snackbarIconTarget } from './layout'

/** The close affordance: a 24dp glyph in a 48dp target with its own state layers. */
export function SnackbarDismissAction(props: {
  onPress: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  /** Whether the close affordance is a stop of the Tab order: `false` for a departing row's pill. */
  focusable?: boolean
  testID?: string
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const size = props.tokens.icon.size()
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
    props.tokens.icon.pressed.stateLayer.color(),
    props.tokens.icon.pressed.stateLayer.opacity(),
  )
  return (
    <View
      role="button"
      accessibilityLabel="Dismiss"
      onPress={ripple.wrapOnPress(props.onPress)}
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
      style={snackbarIconTarget()}
      hoverStyle={{ backgroundColor: props.colors().iconHover }}
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither.
      focusVisibleStyle={{
        backgroundColor: props.colors().iconFocus,
        ...snackbarFocusRing(md),
      }}
      activeStyle={{
        backgroundColor: pressedLayer(),
      }}
    >
      {ripple.ink(props.colors().iconPressed)}
      <InternalGlyph name="close" size={size} color={content().icon} />
    </View>
  )
}
