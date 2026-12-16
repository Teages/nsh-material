/**
 * The rich tooltip's text block: the optional subhead line and, beneath it, the supporting body line
 * or the caller's `content` (read once where it is placed).
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { JSX } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RichTooltipTokenContract } from './tokens'

import { Text } from 'nsh'

/** androidx `HeightFromSubheadToTextFirstLine` (24dp baseline) minus the title-small line box. */
const SUBHEAD_GAP = 4

/**
 * The line under the headline: the caller's `content`, else the body text, else nothing. The 4dp
 * gap is the text line's own; the caller's content brings its spacing.
 */
function renderSupporting(props: {
  headline?: string
  content?: JSX.Element
  text?: string
  tokens: ComponentTokenTree<RichTooltipTokenContract>
}): JSX.Element | null {
  const content = props.content
  if (content !== undefined)
    return content
  if (props.text == null)
    return null
  return (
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
  )
}

/** The headline, and the body line under it; the line's top gap exists only under a headline. */
export function RichTooltipPillText(props: {
  headline?: string
  text?: string
  /** The caller's body, in place of the `text` line (a plain value here: its reader built it). */
  content?: JSX.Element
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
      {renderSupporting(props)}
    </>
  )
}
