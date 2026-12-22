/**
 * The plain Tooltip's component tokens (`md.comp.plain-tooltip.*` → `comp.plainTooltip.*`): the
 * container's color and shape, the hub "Layout" group (the pill's frame floor and caps, its gap
 * from the anchor and its padding) and the supporting text's color plus its five type columns and
 * the composed `type` aggregate.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md (§Tokens & specs)
 * - .agents/skills/material-design/tokens/data/tooltips.json (`md.comp.plain-tooltip.*`, "Layout")
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 *
 * The seven layout rows ARE published (the hub's "Layout" group; androidx `PlainTooltipTokens`):
 * the three aliased ones (`gap.trigger-tooltip`, `padding.vertical`, `padding.horizontal`) keep
 * their `md.sys.measurement.*` reference, the four sizes are literals in both sources.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** The hub's `supporting-text.*` rows plus the composite `type` the renderer consumes. */
export interface TooltipSupportingTextTokenContract {
  color: AnimatedColor
  /** null: no published family column. */
  font: string | null
  lineHeight: number
  size: number
  tracking: number
  weight: NonNullable<TextStyle['fontWeight']>
  type: TextStyle
}

/** `md.comp.plain-tooltip.*` — the plain Tooltip's PUBLIC value contract. */
export interface TooltipTokenContract {
  container: {
    color: AnimatedColor
    shape: CornerToken
  }
  /** `md.comp.plain-tooltip.min-height` (androidx `TooltipMinHeight`, 24dp): the pill's floor. */
  minHeight: number
  /** `md.comp.plain-tooltip.max-height` (56dp): the pill's cap — three body-small lines. */
  maxHeight: number
  /** `md.comp.plain-tooltip.min-width` (androidx `TooltipMinWidth`, 40dp). */
  minWidth: number
  /** `md.comp.plain-tooltip.max-width` (320dp): a longer label wraps inside it. */
  maxWidth: number
  gap: {
    /** `md.comp.plain-tooltip.gap.trigger-tooltip` (androidx `GapTrigger`): the pill's gap from its anchor. */
    triggerTooltip: number
  }
  padding: {
    /** `md.comp.plain-tooltip.padding.vertical` (androidx `PaddingVertical`). */
    vertical: number
    /** `md.comp.plain-tooltip.padding.horizontal` (androidx `PaddingHorizontal`). */
    horizontal: number
  }
  supportingText: TooltipSupportingTextTokenContract
}

function supportingColumns(comp: unknown) {
  return (comp as { supportingText: TypeColumnNodes }).supportingText
}

// Written per field so each derivation keeps the leaf's declared value type.
const lineHeight = () => derive(md => md.sys.typescale.bodySmall.lineHeight())
const size = () => derive(md => md.sys.typescale.bodySmall.size())
const tracking = () => derive(md => md.sys.typescale.bodySmall.tracking())
const weight = () => derive(md => md.sys.typescale.bodySmall.weight())

/** `md.comp.plain-tooltip.*` — the plain Tooltip's token definitions. */
export const TOOLTIP_TOKENS: ComponentDefaults<TooltipTokenContract> = {
  container: {
    color: md => md.sys.color.inverseSurface,
    shape: 'extraSmall',
  },
  minHeight: 24,
  maxHeight: 56,
  minWidth: 40,
  maxWidth: 320,
  gap: {
    triggerTooltip: md => md.sys.measurement.space50,
  },
  padding: {
    vertical: md => md.sys.measurement.space50,
    horizontal: md => md.sys.measurement.space100,
  },
  supportingText: {
    color: md => md.sys.color.inverseOnSurface,
    // No published family column; the aggregate's base carries the ref slot.
    font: null,
    lineHeight: lineHeight(),
    size: size(),
    tracking: tracking(),
    weight: weight(),
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, 'bodySmall'), supportingColumns(comp)),
    ),
  },
}
