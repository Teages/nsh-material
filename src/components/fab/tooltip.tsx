/**
 * The FAB's tooltip wrap: the caller's label names an icon-only form, on hover and again on focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-design/references/components/floating-action-button/accessibility.md
 * - .agents/skills/material-design/references/components/extended-fab/guidelines.md
 */

import type { JSX } from 'nsh'
import { Tooltip } from '../tooltip'

export function FabTooltip(props: {
  /** The tooltip's text; undefined renders the control bare. */
  label: () => string | undefined
  /** A keyboard focus reveals it again (guidelines: on hover, and again on focus). */
  reveal: () => boolean
  testID?: string
  children: JSX.Element
}) {
  // The icon-only FAB's accessible label is the same string as this tooltip, so the shared
  // description policy leaves `accessibilityDescribedBy` unset (no redundant "Add, Add").
  return (
    <If when={props.label() != null} else={props.children}>
      <Tooltip
        label={props.label() ?? ''}
        wrapper="neutral"
        reveal={props.reveal()}
        style={{ alignSelf: 'flex-start' }}
        testID={props.testID != null
          ? `${props.testID}-tooltip`
          : undefined}
      >
        {props.children}
      </Tooltip>
    </If>
  )
}
