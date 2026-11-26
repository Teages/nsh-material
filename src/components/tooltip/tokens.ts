/**
 * The plain Tooltip's component tokens (`md.comp.plain-tooltip.*` → `comp.plainTooltip.*`): the
 * container's color and shape and the supporting text's color plus its five type columns and the
 * composed `type` aggregate.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 *
 * NOTE: no source publishes the measurements as rows (24dp height, 8/4 padding, 40dp min width), so
 * they are renderer constants in ./data.ts.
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
