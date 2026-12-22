/**
 * `AnimatedFab`: the Expressive shape-morphing FAB.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/Fab*Tokens.kt
 */

import type { FabSpecTokenContract } from './tokens-contracts'
import type { AnimatedFabProps } from './types'

import { createMotion, effect, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { springTo } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { AnimatedFabCanvas } from './animated-fab-canvas'
import { createAnimatedFabModel } from './animated-fab-model'
import { fabSysFocusRing } from './colors'
import { createFabCanvasGesture } from './gesture'
import { fabCanvasFaceStyle } from './layout'
import { fabMotion } from './motion'
import { FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS } from './tokens'
import { FabTooltip } from './tooltip'

/**
 * The Expressive "Animated" FAB: the container draws as a Canvas path and springs
 * between the circle and the 9-sided cookie. The canvas carries the state layer —
 * a view background would fill the cookie's bites.
 */
export function AnimatedFab(props: AnimatedFabProps) {
  const press = createMotion()
  /** The same colorway rows and regular size rows as [[Fab]]. */
  const tokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const md = useMaterialTheme()
  const model = createAnimatedFabModel(props, tokens)
  const gesture = createFabCanvasGesture({ model, md, press })

  effect(() => {
    void springTo(
      model.morph,
      props.shape === 'cookie'
        ? 1
        : 0,
      fabMotion(md).morph,
    )
  })

  const control = (
    <View
      accessible
      role="button"
      disabled={model.props.disabled}
      onPress={model.props.disabled ? undefined : model.props.onPress}
      accessibilityLabel={model.props.accessibilityLabel}
      accessibilityState={model.props.disabled
        ? { disabled: true }
        : undefined}
      testID={model.props.testID}
      {...gesture}
      class={model.props.class}
      style={[
        fabCanvasFaceStyle({
          height: model.size().height,
          width: model.size().width,
          corner: cornerRadiusFrom(md, 'full', model.size().height),
          background: model.shapeBackground(model.colors().container.color()),
          spring: springFrom(md, 'fastEffects'),
          standard: bezierFrom(md, 'standard'),
        }),
        press.style,
        model.props.style,
      ]}
      hoverStyle={{
        backgroundColor: model.shapeBackground(model.layer('hovered')),
        // The canvas draws every state's elevation along the silhouette; the
        // View boxShadow stays off in every state.
        boxShadow: 'none',
      }}
      // The layer and the 3dp secondary ring all follow `focus-visible:`:
      // the focus a press leaves behind draws neither.
      focusVisibleStyle={{
        backgroundColor: model.shapeBackground(model.layer('focused')),
        boxShadow: 'none',
        ...fabSysFocusRing(md),
      }}
      activeStyle={{
        backgroundColor: model.shapeBackground(model.layer('pressed')),
        boxShadow: 'none',
      }}
      disabledStyle={{
        backgroundColor: model.shapeBackground(model.colors().disabledContainer()),
        boxShadow: 'none',
      }}
    >
      <AnimatedFabCanvas model={model} />
      <RenderIconSlot slot={model.props.icon} size={model.size().iconSize} color={model.contentColor()} />
    </View>
  )

  return (
    <FabTooltip
      label={model.tooltipLabel}
      reveal={() => model.focused()}
      testID={props.testID}
    >
      {control}
    </FabTooltip>
  )
}
