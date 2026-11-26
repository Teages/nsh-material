/**
 * The Snackbar's component tokens (`md.comp.snackbar.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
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

/** One interaction row of the action. */
export interface SnackbarActionStateTokenContract {
  labelText: { color: AnimatedColor }
  stateLayer: { color: StaticColor, opacity: number }
}

/** One interaction row of the close icon. */
export interface SnackbarIconStateTokenContract {
  icon: { color: StaticColor }
  stateLayer: { color: StaticColor, opacity: number }
}

/** The hub's `label-text.*` / `supporting-text.*` type rows. */
export interface SnackbarTextTokenContract {
  color: AnimatedColor
  /** `null` = host default face. */
  font: string | null
  lineHeight: number
  size: number
  tracking: number
  weight: NonNullable<TextStyle['fontWeight']>
  type: TextStyle
}

/** `md.comp.snackbar.*` — the Snackbar's public value contract. */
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

/** The type rows for one role; `columns` selects them from the component's own tree. */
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

function actionColumns(comp: unknown) {
  return (comp as { action: { labelText: TypeColumnNodes } }).action.labelText
}
function supportingColumns(comp: unknown) {
  return (comp as { supportingText: TypeColumnNodes }).supportingText
}

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/** One action interaction row: inverse-primary label, layer at the sys opacity. */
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

export const SNACKBAR_TOKENS: ComponentDefaults<SnackbarTokenContract> = {
  container: {
    // STATIC: the state layers blend INTO this fill, so it cannot animate.
    color: md => md.sys.color.inverseSurface,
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
