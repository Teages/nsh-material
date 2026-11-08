/**
 * The rich Tooltip's component tokens (`md.comp.rich-tooltip.*` →
 * `comp.richTooltip.*`): all 34 publishable hub rows — the four container rows,
 * the three typography groups (each with its five columns and their composed
 * `type` aggregate) and the action's per-state rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Tooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/RichTooltipTokens.kt
 *
 * The 35th row, `container.surface-tint-layer.color`, is hub-DEPRECATED and
 * deliberately not published — surfaces use the container role directly, so a
 * `surfaceTintLayer` leaf would paint nothing.
 *
 * `container.shadow-color` references `md.sys.color.shadow`; the component
 * re-tints the elevation row from it through `shadowWithColor`. Each `type`
 * aggregate is composed from its column leaves at read time (a column override
 * reaches the Text; a direct `type` override still wins), and `font` is `null`
 * because this repo's sys typescale rows carry no font family.
 *
 * Override paths:
 *
 *   md.comp.richTooltip.container.{color,elevation,shadowColor,shape}
 *   md.comp.richTooltip.subhead.{color,font,lineHeight,size,tracking,weight,type}
 *   md.comp.richTooltip.supportingText.{color,font,lineHeight,size,tracking,weight,type}
 *   md.comp.richTooltip.action.labelText.{color,font,lineHeight,size,tracking,weight,type}
 *   md.comp.richTooltip.action.<hover|focus|pressed>.
 *       {labelText.color,stateLayer.{color,opacity}}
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

/** The hub's `label-text.*` / `subhead.*` / `supporting-text.*` type rows. */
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
 * The seven `*.label-text.*` / `subhead.*` / `supporting-text.*` rows for one
 * type role. `columns` selects this row from the component's own resolved
 * tree, so the `type` aggregate is built from the SAME nodes a theme can
 * override one at a time.
 */
function textRow(
  role: TypeRole,
  color: 'onSurfaceVariant' | 'primary',
  columns: (comp: unknown) => TypeColumnNodes,
): ComponentDefaults<RichTooltipTextTokenContract> {
  return {
    // STATIC role reference, resolved in the scope that reads the row.
    color: md => md.sys.color[color],
    // No published family column; the aggregate's base carries the ref slot.
    font: null,
    lineHeight: derive(md => md.sys.typescale[role].lineHeight()),
    size: derive(md => md.sys.typescale[role].size()),
    tracking: derive(md => md.sys.typescale[role].tracking()),
    weight: derive(md => md.sys.typescale[role].weight()),
    // The hub's TYPOGRAPHY row: its own five columns, read back from this
    // component's tree.
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, role), columns(comp)),
    ),
  }
}

/** The subhead row's columns inside `comp.richTooltip.*`. */
function subheadColumns(comp: unknown) {
  return (comp as { subhead: TypeColumnNodes }).subhead
}
/** The supporting-text row's columns inside `comp.richTooltip.*`. */
function supportingColumns(comp: unknown) {
  return (comp as { supportingText: TypeColumnNodes }).supportingText
}
/** The action label row's columns inside `comp.richTooltip.*`. */
function actionColumns(comp: unknown) {
  return (comp as { action: { labelText: TypeColumnNodes } }).action.labelText
}

/**
 * One action interaction row (the label stays primary in every state; the
 * layer carries the sys opacity row).
 */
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
    // Static: the hover/focus composites blend the state layers INTO this fill.
    color: md => md.sys.color.surfaceContainer,
    // The whole level2 row (dp + boxShadow) so the component can re-tint it.
    elevation: (md: BaseTheme) => md.sys.elevation.level2,
    shadowColor: md => md.sys.color.shadow,
    shape: 'medium',
  },
  subhead: textRow('titleSmall', 'onSurfaceVariant', subheadColumns),
  supportingText: textRow('bodyMedium', 'onSurfaceVariant', supportingColumns),
  action: {
    // label-large, primary; the per-state label rows stay separate leaves.
    labelText: textRow('labelLarge', 'primary', actionColumns),
    hover: actionState('hover'),
    focus: actionState('focus'),
    pressed: actionState('pressed'),
  },
}
