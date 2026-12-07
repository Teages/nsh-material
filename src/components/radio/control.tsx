/**
 * The bare radio's rendered layer: the press host (role radio, the drawn 40dp circle grown to the
 * 48dp target by `hitSlop`) with its state layers, the ripple ink and the glyph.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { RadioGesture } from './gesture'
import type { RadioModel } from './model'
import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { RadioGlyph } from './glyph'
import { radioHostStyle, radioInkClip } from './layout'

export function RadioControl(props: { model: RadioModel, gesture: RadioGesture }) {
  const md = useMaterialTheme()
  const m = props.model
  const g = props.gesture

  const visual = () => m.tokens.stateLayer.size()
  const circleRadius = () => cornerRadiusFrom(md, 'full', visual())
  const hostStyle = () => radioHostStyle({
    visual: visual(),
    radius: circleRadius(),
  })

  return (
    <View
      role="radio"
      disabled={m.props.disabled}
      accessibilityState={{ checked: m.props.checked, disabled: m.props.disabled }}
      accessibilityLabel={m.controlName()}
      accessibilityHint={m.props.accessibilityHint}
      testID={m.props.testID}
      hitSlop={hitSlopForTarget(visual(), visual())}
      onPress={m.props.disabled
        ? undefined
        : g.ripple.wrapOnPress(() => m.props.onChange?.())}
      onTouchStart={g.onTouchStart}
      {...m.trackHoverFocus}
      onPressDown={g.onPressDown}
      onPressUp={g.onPressUp}
      onLayout={g.ripple.touchProps.onLayout}
      class={m.props.class
        ? `group/md-radio ${m.props.class}`
        : 'group/md-radio'}
      style={[
        hostStyle(),
        m.props.style,
      ]}
      hoverStyle={{ backgroundColor: m.colors().hoverLayer }}
    >
      {/* The pressed ink, clipped to the circle here: the host itself must not clip,
          or a web `hitSlop` would be cut with it. */}
      {g.ripple.ink(m.colors().pressed, radioInkClip(circleRadius()))}
      <RadioGlyph
        selected={m.props.checked}
        iconColor={m.glyphColors().icon}
        layerColor={undefined}
        hidden={false}
        disabled={m.props.disabled}
        tokens={m.tokens}
      />
    </View>
  )
}
