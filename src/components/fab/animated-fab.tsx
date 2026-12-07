/**
 * `AnimatedFab`: the Expressive shape-morphing FAB.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/Fab*Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FabSpecTokenContract } from './tokens-contracts'
import type { AnimatedFabProps } from './types'

import { createMotion, effect, View } from 'nsh'
import { springTo } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { AnimatedFabCanvas } from './animated-fab-canvas'
import { createAnimatedFabModel } from './animated-fab-model'
import { rowShadow } from './colors'
import { createFabCanvasGesture } from './gesture'
import { renderIconSlot } from './icon-slot'
import { fabCanvasFaceStyle } from './layout'
import { fabMotion } from './motion'
import { FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS } from './tokens'
import { FabTooltip } from './tooltip'

/**
 * NOTE: only the baseline `surface` colorway publishes `focus.indicator` rows, so every colorway
 * draws the expressive ring from the sys rows (the regular Fab's `fabFocusIndicator` reads its set).
 */
function animatedFabFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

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
          shadow: rowShadow(model.colors().container.elevation(), model.colors().container.shadowColor()),
          spring: springFrom(md, 'fastEffects'),
          standard: bezierFrom(md, 'standard'),
        }),
        press.style,
        model.props.style,
      ]}
      hoverStyle={{
        backgroundColor: model.shapeBackground(model.layer('hovered')),
        ...rowShadow(model.colors().hovered.container.elevation(), model.colors().container.shadowColor()),
      }}
      // The layer, its elevation and the 3dp secondary ring all follow `focus-visible:`:
      // the focus a press leaves behind draws none of them.
      focusVisibleStyle={{
        backgroundColor: model.shapeBackground(model.layer('focused')),
        ...rowShadow(model.colors().focused.container.elevation(), model.colors().container.shadowColor()),
        ...animatedFabFocusRing(md),
      }}
      activeStyle={{
        backgroundColor: model.shapeBackground(model.layer('pressed')),
        ...rowShadow(model.colors().pressed.container.elevation(), model.colors().container.shadowColor()),
      }}
      disabledStyle={{
        backgroundColor: model.shapeBackground(model.colors().disabledContainer()),
        boxShadow: 'none',
      }}
    >
      <AnimatedFabCanvas model={model} />
      {renderIconSlot(model.props.icon, model.size().iconSize, model.contentColor())}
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
