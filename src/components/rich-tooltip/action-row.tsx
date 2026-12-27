/**
 * The rich tooltip's action text button: ripple plus own-frame state layers over the pill.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RichTooltipActionInteraction, RichTooltipActionLayers } from './data'
import type { RichTooltipTokenContract } from './tokens'

import { signal, Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { richTooltipActionLabelColor, richTooltipFocusRing } from './data'
import { ACTION_MIN_HEIGHT } from './layout'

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
      onPress={ripple.wrapOnPress(props.onPress)}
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
        // NOTE: no `overflow: hidden` here — a host that clips cuts its own web
        // `hitSlop`; the ink draws in its own clipped overlay below.
      }}
      hoverStyle={{ backgroundColor: props.layers().hover }}
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither.
      focusVisibleStyle={{
        backgroundColor: props.layers().focus,
        ...richTooltipFocusRing(md),
      }}
    >
      {/* The pressed ink, clipped by its own overlay. */}
      {ripple.ink(props.layers().pressed, {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: cornerRadiusFrom(md, 'full', ACTION_MIN_HEIGHT),
        overflow: 'hidden',
        pointerEvents: 'none',
      })}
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
