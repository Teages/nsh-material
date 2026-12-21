/**
 * The trigger↔pill association shared by plain Tooltip, RichTooltip and the controls their
 * `"neutral"` wrapper lets through (`Button`, `IconButton`, `Fab`).
 *
 * The tooltip pill's view is named by the trigger's `accessibilityDescribedBy`, so a screen reader
 * reads the tooltip text after the trigger's name while the pill is mounted. When the tooltip text
 * is identical to the trigger's own accessible name (after trimming), the association is skipped:
 * describing `"Add"` with `"Add"` would be announced as `"Add, Add"`. Any supplementary tooltip
 * text (or a trigger with no name of its own) is associated.
 *
 * References:
 * - .agents/skills/nsh-development/source-code/website/docs/accessibility.md (§An element that
 *   describes another)
 * - .agents/skills/material-design/references/components/tooltips/accessibility.md
 */

import type { ViewRef } from 'nsh'
import { context } from 'nsh'

/** What a tooltip's neutral child controls read to describe themselves with the mounted pill. */
export interface TooltipDescription {
  /** The text the pill carries (plain `label`, rich `announcement`). */
  text: () => string
  /** The mounted pill's view while it describes a neutral trigger; null otherwise. */
  pill: () => ViewRef | null
}

/** Provided around a tooltip wrapper's children; `pill` is only non-null for neutral wrappers. */
export const tooltipDescriptionScope = context<TooltipDescription | undefined>(undefined)

/**
 * Whether `text` adds anything to `triggerLabel`: an empty tooltip never describes, and an exact
 * (trimmed) match with the trigger's own accessible name is dropped to avoid redundant speech.
 */
export function tooltipAddsDescription(text: string, triggerLabel: string | undefined): boolean {
  const description = text.trim()
  if (description === '')
    return false
  return triggerLabel === undefined || triggerLabel.trim() !== description
}

/**
 * The reactive `accessibilityDescribedBy` accessor for a trigger: the pill while it adds
 * information and is mounted, else null. Read the scope in the component body (under the tooltip
 * provider) and call the returned accessor where the prop is bound.
 */
export function useTooltipDescribedBy(
  triggerLabel: () => string | undefined,
): () => ViewRef | null {
  const scope = tooltipDescriptionScope()
  return () => {
    if (scope === undefined || !tooltipAddsDescription(scope.text(), triggerLabel()))
      return null
    return scope.pill()
  }
}
