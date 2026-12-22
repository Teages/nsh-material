/**
 * The plain tooltip's surface: the label pill in its container color, sized by its `md.comp
 * .plain-tooltip.*` layout rows, its optional caret, and the fade that mounts it fresh per show and
 * reports its own exit.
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
import { tooltipPillFrame } from './data'
import { tooltipPillPlacement } from './layout'
import { TOOLTIP_TOKENS } from './tokens'

/** The label pill, mounted fresh per show so every appearance fades in. */
export function TooltipPill(props: TooltipPillProps) {
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /** The plain Tooltip's own `md.comp.plain-tooltip.*` rows, bound to the nearest theme. */
  const tokens = useCompTokens<TooltipTokenContract>('plainTooltip', TOOLTIP_TOKENS)
  // Portaled, the surrounding Overlay owns the frame: no anchor-relative class, no gap. The caret
  // frame's gap and half height are the token rows (`gap.trigger-tooltip`, `min-height`).
  const placement = () => tooltipPillPlacement(props.caret, {
    portaled: props.portaled,
    align: 'center',
    halfHeight: tokens.minHeight() / 2,
    gap: tokens.gap.triggerTooltip(),
  })
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // UNIMPLEMENTED(role, nsh): no `tooltip` role exists, so the show edge still announces the
      // label; the trigger's `accessibilityDescribedBy` also names this hidden pill while it is
      // mounted (a hidden named target still describes, per nsh's relation text).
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
      ref={node => props.onPillRef?.(node)}
      accessibilityLabel={props.label}
      // The pill is a transient visual surface, never an accessibility stop: a shown tooltip must
      // not duplicate its anchor's name in the tree (issues/side-sheets.md #1).
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      // A portaled pill takes its width from the Overlay's room: a long label wraps inside the
      // margin instead of running past the window — and inside the published `max-width` row when
      // the window is wider still (the frame in ./data applies the caps). The in-anchor caret pill
      // keeps `whitespace-nowrap` so its width resolves to the label instead of the anchor's width;
      // its label is one short line.
      class={`${placement().class}${props.portaled
        ? ''
        : ' whitespace-nowrap'}`}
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
      {/* Hiding the Text keeps Android from reading a labelled view and its child Text twice if the
          pill is exposed again (the upstream tooltip-role follow-up). */}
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
