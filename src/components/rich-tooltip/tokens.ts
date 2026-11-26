/**
 * The rich Tooltip's component tokens (`md.comp.rich-tooltip.*` → `comp.richTooltip.*`): the
 * container rows, the three typography groups and the action's per-state rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 *
 * NOTE: `container.surface-tint-layer.color` is hub-deprecated and deliberately not published —
 * surfaces use the container role directly, so the leaf would paint nothing.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** One hub `label-text.*` / `subhead.*` / `supporting-text.*` type row. */
export interface RichTooltipTextTokenContract {
  color: AnimatedColor
  /** null: no published family column (the base carries the ref slot). */
  font: string | null
  lineHeight: number
  size: number
  tracking: number
  weight: NonNullable<TextStyle['fontWeight']>
  type: TextStyle
}

/** One interaction row of the action (label color + state layer). */
export interface RichTooltipActionStateTokenContract {
  labelText: { color: AnimatedColor }
  stateLayer: { color: StaticColor, opacity: number }
}

/** `md.comp.rich-tooltip.*` — the rich Tooltip's PUBLIC value contract. */
export interface RichTooltipTokenContract {
  container: {
    color: StaticColor
    elevation: ElevationRow
    shadowColor: StaticColor
    shape: CornerToken
  }
  subhead: RichTooltipTextTokenContract
  supportingText: RichTooltipTextTokenContract
  action: {
    labelText: RichTooltipTextTokenContract
    hover: RichTooltipActionStateTokenContract
    focus: RichTooltipActionStateTokenContract
    pressed: RichTooltipActionStateTokenContract
  }
}

/**
 * One type role's hub row; `columns` selects it from the component's own resolved tree, so the
 * `type` aggregate is built from the same nodes a theme can override one at a time.
 */
function textRow(
  role: TypeRole,
  color: 'onSurfaceVariant' | 'primary',
  columns: (comp: unknown) => TypeColumnNodes,
): ComponentDefaults<RichTooltipTextTokenContract> {
  return {
    color: md => md.sys.color[color],
    font: null,
    lineHeight: derive(md => md.sys.typescale[role].lineHeight()),
    size: derive(md => md.sys.typescale[role].size()),
    tracking: derive(md => md.sys.typescale[role].tracking()),
    weight: derive(md => md.sys.typescale[role].weight()),
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, role), columns(comp)),
    ),
  }
}

function subheadColumns(comp: unknown) {
  return (comp as { subhead: TypeColumnNodes }).subhead
}
function supportingColumns(comp: unknown) {
  return (comp as { supportingText: TypeColumnNodes }).supportingText
}
function actionColumns(comp: unknown) {
  return (comp as { action: { labelText: TypeColumnNodes } }).action.labelText
}

/** One action interaction row: the label color plus the sys state-layer opacity. */
function actionState(
  state: 'hover' | 'focus' | 'pressed',
): ComponentDefaults<RichTooltipActionStateTokenContract> {
  return {
    labelText: {
      color: md => md.sys.color.primary,
    },
    stateLayer: {
      color: md => md.sys.color.primary,
      opacity: md => md.sys.state[state].stateLayerOpacity,
    },
  }
}

/** `md.comp.rich-tooltip.*` — the rich Tooltip's token definitions. */
export const RICH_TOOLTIP_TOKENS: ComponentDefaults<RichTooltipTokenContract> = {
  container: {
    color: md => md.sys.color.surfaceContainer,
    elevation: (md: BaseTheme) => md.sys.elevation.level2,
    shadowColor: md => md.sys.color.shadow,
    shape: 'medium',
  },
  subhead: textRow('titleSmall', 'onSurfaceVariant', subheadColumns),
  supportingText: textRow('bodyMedium', 'onSurfaceVariant', supportingColumns),
  action: {
    labelText: textRow('labelLarge', 'primary', actionColumns),
    hover: actionState('hover'),
    focus: actionState('focus'),
    pressed: actionState('pressed'),
  },
}
