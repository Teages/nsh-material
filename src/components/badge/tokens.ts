/**
 * The Badge's component tokens (`md.comp.badge.*`), following the hub's row names
 * (`label-text` → `labelText`).
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Badge.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/BadgeTokens.kt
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

type BadgeCorner = CornerToken | 'full'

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

const labelLineHeight = () => derive(md => md.sys.typescale.labelSmall.lineHeight())
const labelSize = () => derive(md => md.sys.typescale.labelSmall.size())
const labelTracking = () => derive(md => md.sys.typescale.labelSmall.tracking())
const labelWeight = () => derive(md => md.sys.typescale.labelSmall.weight())

function labelColumns(comp: unknown) {
  return (comp as { large: { labelText: TypeColumnNodes } }).large.labelText
}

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
