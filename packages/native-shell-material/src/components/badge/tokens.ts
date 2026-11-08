/**
 * The Badge's component tokens (`md.comp.badge.*`), following the hub's row
 * names (multi-word ids camelCased, `label-text` → `labelText`).
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Badge.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/BadgeTokens.kt
 *
 * Override paths:
 *
 *   md.comp.badge.color
 *   md.comp.badge.shape
 *   md.comp.badge.size
 *   md.comp.badge.large.color
 *   md.comp.badge.large.shape
 *   md.comp.badge.large.size
 *   md.comp.badge.large.label-text.color
 *   md.comp.badge.large.label-text.font
 *   md.comp.badge.large.label-text.line-height
 *   md.comp.badge.large.label-text.size
 *   md.comp.badge.large.label-text.tracking
 *   md.comp.badge.large.label-text.weight
 *   md.comp.badge.large.label-text.type        (the composite TextStyle)
 *
 * The label-text COLUMN rows reference `md.sys.typescale.labelSmall`; the
 * `type` row is COMPOSED from them at read time, so a column override reaches
 * the TextStyle the renderer hands the Text and a direct `type` override wins.
 *
 * The colors are animatable, so those leaves are `AnimatedColor`; the type
 * leaves are plain values.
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
 * The hub's `large.label-text.*` rows, each addressable on its own plus the
 * composite `type` the renderer consumes.
 */
export interface BadgeLabelTextTokenContract {
  color: AnimatedColor
  /** null: no published family column. */
  font: string | null
  lineHeight: number
  size: number
  tracking: number
  weight: NonNullable<TextStyle['fontWeight']>
  type: TextStyle
}

/** A corner row that may also be the pill alias (`corner.full`). */
type BadgeCorner = CornerToken | 'full'

/** `md.comp.badge.*` — the Badge's PUBLIC value contract. */
export interface BadgeTokenContract {
  color: AnimatedColor
  shape: BadgeCorner
  size: number
  large: {
    color: AnimatedColor
    shape: BadgeCorner
    size: number
    labelText: BadgeLabelTextTokenContract
  }
}

/**
 * One field of the canonical `md.sys.typescale.labelSmall` row, read in the
 * scope that consumes the badge (so a themed typescale override reaches the
 * leaf). Each is written separately so the derivation's value type stays the
 * leaf's declared type.
 */
const labelLineHeight = () => derive(md => md.sys.typescale.labelSmall.lineHeight())
const labelSize = () => derive(md => md.sys.typescale.labelSmall.size())
const labelTracking = () => derive(md => md.sys.typescale.labelSmall.tracking())
const labelWeight = () => derive(md => md.sys.typescale.labelSmall.weight())

/**
 * The five hub columns, read from THIS badge's own resolved tree so the
 * `type` aggregate follows a column override in the same scope.
 */
function labelColumns(comp: unknown) {
  return (comp as { large: { labelText: TypeColumnNodes } }).large.labelText
}

/**
 * `md.comp.badge.*` — the Badge's token definitions, CHECKED against the
 * contract above.
 */
export const BADGE_TOKENS: ComponentDefaults<BadgeTokenContract> = {
  color: md => md.sys.color.error,
  shape: 'full',
  size: 6,
  large: {
    color: md => md.sys.color.error,
    shape: 'full',
    size: 16,
    labelText: {
      color: md => md.sys.color.onError,
      // No published family column; the host default face is used.
      font: null,
      lineHeight: labelLineHeight(),
      size: labelSize(),
      tracking: labelTracking(),
      weight: labelWeight(),
      type: derive((md, comp) =>
        textStyleFromColumns(typeStyleFrom(md, 'labelSmall'), labelColumns(comp)),
      ),
    },
  },
}
