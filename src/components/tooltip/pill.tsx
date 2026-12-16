/**
 * The plain tooltip's surface: the label pill in its container color, its optional caret, and the
 * fade that mounts it fresh per show and reports its own exit.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { TooltipTokenContract } from './tokens'
import type { TooltipPillProps } from './types'

import { announce, effect, Text, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { TooltipCaret } from './caret'
import { TOOLTIP_MIN_HEIGHT, tooltipPillFrame } from './data'
import { tooltipPillPlacement } from './layout'
import { TOOLTIP_TOKENS } from './tokens'

/** The label pill, mounted fresh per show so every appearance fades in. */
export function TooltipPill(props: TooltipPillProps) {
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /** The plain Tooltip's own `md.comp.plain-tooltip.*` rows, bound to the nearest theme. */
  const tokens = useCompTokens<TooltipTokenContract>('plainTooltip', TOOLTIP_TOKENS)
  // Portaled, the surrounding Overlay owns the frame: no anchor-relative class, no gap.
  const placement = () => tooltipPillPlacement(props.caret, {
    portaled: props.portaled,
    align: 'center',
    halfHeight: TOOLTIP_MIN_HEIGHT / 2,
  })
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // UNIMPLEMENTED(role, nsh): no `tooltip` role exists, so the pill carries the label and the
      // show edge announces it — with `pointerEvents: "none"` that is the only channel.
      announce(props.label)
      return
    }
    const s = seq.n
    void (async () => {
      await pill.fadeOut()
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    <View
      accessibilityLabel={props.label}
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      // `whitespace-nowrap` (inherited by the label Text) makes the pill's width resolve to the label.
      class={`${placement().class} whitespace-nowrap`}
      style={[
        pill.style,
        placement().style,
        tooltipPillFrame(md, tokens),
        {
          pointerEvents: 'none',
          backgroundColor: tokens.container.color(),
        },
      ]}
    >
      {props.caret != null
        ? (
            <TooltipCaret
              placement={props.caret}
              color={tokens.container.color()}
              onLayout={props.caretOnLayout}
              testID={props.testID
                ? `${props.testID}-caret`
                : undefined}
            />
          )
        : null}
      {/* Hiding the Text keeps the pill one accessibility stop on Android, where a labelled view
          and its child Text would otherwise be read twice. */}
      <Text
        accessibilityElementsHidden
        style={[
          tokens.supportingText.type(),
          {
            color: tokens.supportingText.color(),
          },
        ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
