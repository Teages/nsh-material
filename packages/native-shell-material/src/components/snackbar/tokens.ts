/**
 * The Snackbar's component tokens (`md.comp.snackbar.*`), named as the spec
 * spells them (multi-word ids camelCased).
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/SnackbarTokens.kt
 *
 * Override paths:
 *
 *   md.comp.snackbar.container.{color,shadowColor,elevation,shape}
 *   md.comp.snackbar.withSingleLine.container.height
 *   md.comp.snackbar.withTwoLines.container.height
 *   md.comp.snackbar.action.labelText.{type,color,font,lineHeight,size,tracking,weight}
 *   md.comp.snackbar.icon.{color,size}
 *   md.comp.snackbar.supportingText.{type,color,font,lineHeight,size,tracking,weight}
 *   md.comp.snackbar.action.<hover|focus|pressed>.{labelText.color,stateLayer.{color,opacity}}
 *   md.comp.snackbar.icon.<hover|focus|pressed>.{stateLayer.{color,opacity},icon.color}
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

/** One interaction row of the action (label color + state layer). */
export interface SnackbarActionStateTokenContract {
  labelText: { color: AnimatedColor }
  stateLayer: { color: StaticColor, opacity: number }
}

/** One interaction row of the close icon. */
export interface SnackbarIconStateTokenContract {
  /** The icon's own per-state color (all rows inverse-on-surface today). */
  icon: { color: StaticColor }
  stateLayer: { color: StaticColor, opacity: number }
}

/** The hub's `label-text.*` / `supporting-text.*` type rows. */
export interface SnackbarTextTokenContract {
  color: AnimatedColor
  /** null: no published family column (the base carries the ref slot). */
  font: string | null
  lineHeight: number
  size: number
  tracking: number
  weight: NonNullable<TextStyle['fontWeight']>
  type: TextStyle
}

/** `md.comp.snackbar.*` — the Snackbar's PUBLIC value contract. */
export interface SnackbarTokenContract {
  container: {
    color: StaticColor
    shadowColor: StaticColor
    elevation: ElevationRow
    shape: CornerToken
  }
  withSingleLine: { container: { height: number } }
  withTwoLines: { container: { height: number } }
  action: {
    labelText: SnackbarTextTokenContract
    hover: SnackbarActionStateTokenContract
    focus: SnackbarActionStateTokenContract
    pressed: SnackbarActionStateTokenContract
  }
  icon: {
    color: StaticColor
    size: number
    hover: SnackbarIconStateTokenContract
    focus: SnackbarIconStateTokenContract
    pressed: SnackbarIconStateTokenContract
  }
  supportingText: SnackbarTextTokenContract
}

/**
 * The seven `*.label-text.*` / `*.supporting-text.*` rows for one type
 * role. `columns` selects this row from the component's own resolved tree, so
 * the `type` aggregate is built from the SAME nodes the renderer can override
 * one at a time.
 */
function textRow(
  role: TypeRole,
  color: 'inversePrimary' | 'inverseOnSurface',
  columns: (comp: unknown) => TypeColumnNodes,
): ComponentDefaults<SnackbarTextTokenContract> {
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

/** The action row's columns inside `comp.snackbar.*`. */
function actionColumns(comp: unknown) {
  return (comp as { action: { labelText: TypeColumnNodes } }).action.labelText
}
/** The supporting-text row's columns inside `comp.snackbar.*`. */
function supportingColumns(comp: unknown) {
  return (comp as { supportingText: TypeColumnNodes }).supportingText
}

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/**
 * One action interaction row (the label stays inverse-primary; the layer
 * carries the sys opacity row).
 */
function actionState(state: keyof typeof STATE_KEY): ComponentDefaults<SnackbarActionStateTokenContract> {
  return {
    labelText: {
      color: md => md.sys.color.inversePrimary,
    },
    stateLayer: {
      color: md => md.sys.color.inversePrimary,
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/** One icon interaction row. */
function iconState(state: keyof typeof STATE_KEY): ComponentDefaults<SnackbarIconStateTokenContract> {
  return {
    icon: {
      color: md => md.sys.color.inverseOnSurface,
    },
    stateLayer: {
      color: md => md.sys.color.inverseOnSurface,
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/**
 * `md.comp.snackbar.*` — the Snackbar's token definitions, CHECKED against
 * the contract above.
 */
export const SNACKBAR_TOKENS: ComponentDefaults<SnackbarTokenContract> = {
  container: {
    // STATIC: the hover/focus composites blend the state layers INTO this
    // fill (stateLayerBackground), so it cannot animate.
    color: md => md.sys.color.inverseSurface,
    // md.sys.color.shadow (neutral tone 0, #000000 — the rgb the elevation
    // strings bake in).
    shadowColor: md => md.sys.color.shadow,
    elevation: (md: BaseTheme) => md.sys.elevation.level3,
    shape: 'extraSmall',
  },
  withSingleLine: {
    container: { height: 48 },
  },
  withTwoLines: {
    container: { height: 68 },
  },
  action: {
    labelText: textRow('labelLarge', 'inversePrimary', actionColumns),
    hover: actionState('hover'),
    focus: actionState('focus'),
    pressed: actionState('pressed'),
  },
  icon: {
    color: md => md.sys.color.inverseOnSurface,
    size: 24,
    hover: iconState('hover'),
    focus: iconState('focus'),
    pressed: iconState('pressed'),
  },
  supportingText: textRow('bodyMedium', 'inverseOnSurface', supportingColumns),
}
