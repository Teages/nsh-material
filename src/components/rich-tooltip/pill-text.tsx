/**
 * The rich tooltip's text block: the optional subhead line and the supporting body line beneath it.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RichTooltipTokenContract } from './tokens'

import { Text } from 'nsh'

/** androidx `HeightFromSubheadToTextFirstLine` (24dp baseline) minus the title-small line box. */
const SUBHEAD_GAP = 4

/** The headline and body lines; the body's top gap exists only under a headline. */
export function RichTooltipPillText(props: {
  headline?: string
  text: string
  tokens: ComponentTokenTree<RichTooltipTokenContract>
}) {
  return (
    <>
      {props.headline != null
        ? (
            <Text style={[
              props.tokens.subhead.type(),
              {
                color: props.tokens.subhead.color(),
              },
            ]}
            >
              {props.headline}
            </Text>
          )
        : null}
      <Text
        style={[
          props.tokens.supportingText.type(),
          {
            color: props.tokens.supportingText.color(),
            ...(props.headline != null
              ? { marginTop: SUBHEAD_GAP }
              : {}),
          },
        ]}
      >
        {props.text}
      </Text>
    </>
  )
}
