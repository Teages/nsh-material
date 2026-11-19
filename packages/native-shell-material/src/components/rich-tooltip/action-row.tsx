/**
 * The rich tooltip's action text button: ripple plus own-frame state layers over the pill.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RichTooltipActionInteraction, RichTooltipActionLayers } from './data'
import type { RichTooltipTokenContract } from './tokens'

import { platform, signal, Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { richTooltipActionLabelColor } from './data'
import { ACTION_MIN_HEIGHT } from './layout'

const IS_ANDROID = platform.os === 'android'

/** No action padding row in either source; androidx delegates to the TextButton default (12). */
const ACTION_PADDING_H = 12

/** The action text button: ripple + own-frame state layers over the pill, 36dp min height. */
export function RichTooltipActionRow(props: {
  label: string
  onPress: () => void
  tokens: ComponentTokenTree<RichTooltipTokenContract>
  layers: () => RichTooltipActionLayers
  onFocus: () => void
  onBlur: () => void
  testID?: string
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const interaction = signal<RichTooltipActionInteraction>({ hover: false, focus: false, pressed: false })
  const setInteraction = (patch: Partial<RichTooltipActionInteraction>) =>
    interaction.update(s => ({
      ...s,
      ...patch,
    }))
  const labelColor = () => richTooltipActionLabelColor(props.tokens, interaction())
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      // The 48dp accessibility target comes from the invisible hit slop, not the 36dp visible row.
      hitSlop={hitSlopForTarget(ACTION_MIN_HEIGHT, ACTION_MIN_HEIGHT)}
      testID={props.testID}
      onPress={props.onPress}
      onTouchStart={ripple.touchProps.onTouchStart}
      onMouseEnter={() => setInteraction({ hover: true })}
      onMouseLeave={() => {
        setInteraction({ hover: false })
      }}
      onFocus={() => {
        setInteraction({ focus: true })
        props.onFocus()
      }}
      onBlur={() => {
        setInteraction({ focus: false })
        props.onBlur()
      }}
      onPressDown={(e) => {
        ripple.touchProps.onPressDown(e)
        setInteraction({ pressed: true })
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp()
        setInteraction({ pressed: false })
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: props.layers().ripple, foreground: true },
      }}
      style={{
        minHeight: ACTION_MIN_HEIGHT,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: ACTION_PADDING_H,
        paddingRight: ACTION_PADDING_H,
        // corner-full on the 36dp min side; no hub action-shape row.
        borderRadius: cornerRadiusFrom(md, 'full', ACTION_MIN_HEIGHT),
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: props.layers().hover }}
      focusStyle={{ backgroundColor: props.layers().focus }}
    >
      {/* The pressed ink (non-Android), clipped by this view's `overflow: hidden`. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.tokens.action.pressed.stateLayer.color())}
      <Text style={[
        props.tokens.action.labelText.type(),
        {
          color: labelColor(),
        },
      ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
