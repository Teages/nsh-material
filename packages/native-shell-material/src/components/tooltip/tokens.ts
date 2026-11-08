/**
 * The plain Tooltip's component tokens (`md.comp.plain-tooltip.*` →
 * `comp.plainTooltip.*`): all nine hub rows — the container's color and shape
 * and the supporting text's color plus its five type columns and their `type`
 * aggregate.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Tooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/PlainTooltipTokens.kt
 *
 * The `type` aggregate is composed from the five column leaves at read time, so
 * a column override reaches the exact TextStyle the pill's Text gets (a direct
 * `type` override still wins). `supporting-text.font` is `null`: this repo's
 * sys typescale rows carry no font family, so the host default face applies.
 * The measurements no source publishes as rows (the 24dp container height, the
 * 8/4 padding, androidx's 40dp min width and the recorded 200dp max width) are
 * renderer constants in ./index.tsx.
 *
 * Override paths:
 *
 *   md.comp.plainTooltip.container.{color,shape}
 *   md.comp.plainTooltip.supportingText.{color,font,lineHeight,size,tracking,weight,type}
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

/**
 * The hub's `supporting-text.*` rows, each addressable on its own plus the
 * composite `type` the renderer consumes.
 */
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

/**
 * The five hub columns, read from THIS tooltip's own resolved tree so the
 * `type` aggregate follows a column override in the same scope.
 */
function supportingColumns(comp: unknown) {
  return (comp as { supportingText: TypeColumnNodes }).supportingText
}

/**
 * One field of the canonical `md.sys.typescale.bodySmall` row, read in the
 * scope that consumes the tooltip (so a themed typescale override reaches the
 * leaf). Each is written separately so the derivation's value type stays the
 * leaf's declared type.
 */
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
