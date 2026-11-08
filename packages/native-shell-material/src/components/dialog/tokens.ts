/**
 * The Dialog family's component tokens: the hub's two dialog sets
 * (`md.comp.dialog` → `comp.dialog.*`, `md.comp.full-screen-dialog` →
 * `comp.fullScreenDialog.*`), each its own registration name and override
 * address, read by its own renderer. Every color leaf references a system role,
 * every elevation row `md.sys.elevation.level*`, every typescale row the hub's
 * five columns with the `type` aggregate derived from them, and every
 * state-layer opacity its `md.sys.state.<state>` row.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-3/references/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 *
 * Override paths (the hub's tables, multi-word ids camelCased):
 *
 * Basic — comp.dialog.* (35 of the hub's 45 rows)
 *   container.{color,elevation,shape}
 *   withIcon.icon.{size,color}
 *   headline.{color,font,size,lineHeight,tracking,weight,type}
 *   supportingText.{color,font,size,lineHeight,tracking,weight,type}
 *   action.labelText.{color,font,size,lineHeight,tracking,weight,type}
 *   action.<hover|focus|pressed>.{labelText.color,stateLayer.color,stateLayer.opacity}
 *   (ANDROIDX EXTENSION) scrim.{color,opacity}
 *
 * Full screen — comp.fullScreenDialog.* (33 of the hub's 56 rows)
 *   container.{color,elevation,shape}
 *   header.container.{height,color,elevation}
 *   header.onScroll.container.{color,elevation}
 *   header.icon.{color,size}
 *   header.headline.{color,font,size,lineHeight,tracking,weight,type}
 *   header.action.labelText.{color,font,size,lineHeight,tracking,weight,type}
 *   header.action.<hover|focus|pressed>.{labelText.color,stateLayer.color,stateLayer.opacity}
 *
 * Unconsumed: `fullScreenDialog.header.onScroll.container.*` has no channel (the
 * API carries no scroll signal).
 *
 * Leaf contracts: colors that land in an animatable View `backgroundColor` or a
 * Text `color` are `AnimatedColor`; the ones a static channel reads (the Icon's
 * Canvas paint, the scrim color composed through `withAlpha`) are `StaticColor`.
 */

import type { TextStyle } from 'nsh'

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

/**
 * The basic set's registration name / override address: `comp.dialog.*`
 * (`md.comp.dialog`).
 */
export const DIALOG_TOKEN_NAME = 'dialog'

/**
 * The full-screen set's registration name / override address:
 * `comp.fullScreenDialog.*` (`md.comp.full-screen-dialog`; the hub's
 * hyphenated multi-word namespace camelCased, the `outlinedSegmentedButton`
 * precedent).
 */
export const FULL_SCREEN_DIALOG_TOKEN_NAME = 'fullScreenDialog'

/**
 * The scrim's androidx opacity (`ScrimTokens.ContainerOpacity` = 0.32f) —
 * published as a leaf so a theme can retune it (no hub row exists).
 */
const SCRIM_OPACITY = 0.32

/** The hub's five TYPOGRAPHY columns plus the aggregate they define. */
export interface DialogTypeRowTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/**
 * One action interaction row: the hub's `label-text.color` plus the two
 * `state-layer.*` leaves. CONSUMED through the action-row projection
 * (../button/action-theme.ts): the hosted text Button selects the state, these
 * rows supply its values.
 */
export interface DialogActionStateTokenContract {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * One action row: the label typography/color plus the three interaction states
 * (consumed through the action-row projection).
 */
export interface DialogActionTokenContract {
  readonly labelText: DialogTypeRowTokenContract & { readonly color: StaticColor }
  readonly hover: DialogActionStateTokenContract
  readonly focus: DialogActionStateTokenContract
  readonly pressed: DialogActionStateTokenContract
}

/** `container.{color,elevation,shape}` — the card's / surface's View slot. */
export interface DialogContainerTokenContract {
  /** The View's `backgroundColor` (animated). */
  readonly color: AnimatedColor
  /** `md.sys.elevation.level*` — consumed through `boxShadow`. */
  readonly elevation: ElevationRow
  /** `md.sys.shape.corner.*` — resolved by `cornerRadius`. */
  readonly shape: CornerToken
}

/**
 * `md.comp.dialog.*` — the Basic dialog's PUBLIC value contract, declared
 * BEFORE the defaults.
 */
export interface DialogTokenContract {
  readonly container: DialogContainerTokenContract
  readonly withIcon: {
    readonly icon: {
      readonly size: number
      /** The named Icon's Canvas paint. */
      readonly color: StaticColor
    }
  }
  readonly headline: DialogTypeRowTokenContract & { readonly color: AnimatedColor }
  readonly supportingText: DialogTypeRowTokenContract & { readonly color: AnimatedColor }
  readonly action: DialogActionTokenContract
  /** ANDROIDX EXTENSION: no hub scrim rows exist. */
  readonly scrim: {
    /**
     * The scrim role, composed with `opacity` through `withAlpha` at read
     * time — a static string channel.
     */
    readonly color: StaticColor
    readonly opacity: number
  }
}

/**
 * `md.comp.full-screen-dialog.*` — the Full-screen dialog's PUBLIC value
 * contract.
 */
export interface FullScreenDialogTokenContract {
  readonly container: DialogContainerTokenContract
  readonly header: {
    readonly container: {
      readonly height: number
      /** The header bar's View `backgroundColor` (animated). */
      readonly color: AnimatedColor
      /** `md.sys.elevation.level0` — read through `boxShadow` (no shadow). */
      readonly elevation: ElevationRow
    }
    /** No channel: the API has no scroll signal. */
    readonly onScroll: {
      readonly container: {
        readonly color: AnimatedColor
        readonly elevation: ElevationRow
      }
    }
    readonly icon: {
      /** The close Icon's Canvas paint. */
      readonly color: StaticColor
      readonly size: number
    }
    readonly headline: DialogTypeRowTokenContract & { readonly color: AnimatedColor }
    readonly action: DialogActionTokenContract
  }
}

/**
 * The column pickers: one per hub typography row, addressing the row inside
 * the component tree the aggregate is derived in.
 */
const HEADLINE_COLUMNS = columnsAt('headline')
const SUPPORTING_TEXT_COLUMNS = columnsAt('supportingText')
const ACTION_LABEL_COLUMNS = columnsAt('action', 'labelText')
const FULL_SCREEN_HEADLINE_COLUMNS = columnsAt('header', 'headline')
const FULL_SCREEN_ACTION_LABEL_COLUMNS = columnsAt('header', 'action', 'labelText')

/**
 * One action interaction row (`action.<state>.*`): primary label + primary
 * state layer at the sys state opacity — the values the action-row projection
 * feeds the hosted text Button.
 */
function actionState(
  kind: 'hover' | 'focus' | 'pressed',
): ComponentDefaults<DialogActionStateTokenContract> {
  return {
    labelText: {
      color: colorRef('primary'),
    },
    stateLayer: {
      color: colorRef('primary'),
      opacity: md => md.sys.state[kind].stateLayerOpacity,
    },
  }
}

/**
 * One action group: the label-large TYPOGRAPHY row + its color, then the
 * three interaction rows.
 */
function actionTokens(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DialogActionTokenContract> {
  return {
    // action.label-text.color = primary.
    labelText: {
      color: colorRef('primary'),
      ...typescaleColumns('labelLarge', pick),
    },
    hover: actionState('hover'),
    focus: actionState('focus'),
    pressed: actionState('pressed'),
  }
}

/**
 * `md.comp.dialog.*` — the Basic dialog's token definitions, CHECKED against
 * the contract above.
 */
export const DIALOG_TOKENS: ComponentDefaults<DialogTokenContract> = {
  container: {
    // md.comp.dialog.container.color = surface-container-high.
    color: colorRef('surfaceContainerHigh'),
    // md.comp.dialog.container.elevation = md.sys.elevation.level3.
    elevation: md => md.sys.elevation.level3,
    // md.comp.dialog.container.shape = md.sys.shape.corner.extra-large.
    shape: 'extraLarge',
  },
  withIcon: {
    icon: {
      // md.comp.dialog.with-icon.icon.size = 24dp (the measurements' 'Icon
      // size | 24dp' row agrees).
      size: 24,
      // md.comp.dialog.with-icon.icon.color = secondary.
      color: colorRef('secondary'),
    },
  },
  headline: {
    // md.comp.dialog.headline.color = on-surface.
    color: colorRef('onSurface'),
    // md.comp.dialog.headline.* = md.sys.typescale.headline-small.
    ...typescaleColumns('headlineSmall', HEADLINE_COLUMNS),
  },
  supportingText: {
    // md.comp.dialog.supporting-text.color = on-surface-variant.
    color: colorRef('onSurfaceVariant'),
    // md.comp.dialog.supporting-text.* = md.sys.typescale.body-medium.
    ...typescaleColumns('bodyMedium', SUPPORTING_TEXT_COLUMNS),
  },
  // md.comp.dialog.action.* — label-large primary + the three interaction
  // rows (primary label, primary layer at the sys opacities).
  action: actionTokens(ACTION_LABEL_COLUMNS),
  // The dialog sets publish no scrim rows; androidx ScrimTokens pins
  // md.sys.color.scrim at ContainerOpacity 0.32 (the navigation-drawer rule).
  scrim: {
    color: colorRef('scrim'),
    opacity: SCRIM_OPACITY,
  },
}

/**
 * `md.comp.full-screen-dialog.*` — the Full-screen dialog's token
 * definitions, CHECKED against the contract above.
 */
export const FULL_SCREEN_DIALOG_TOKENS: ComponentDefaults<FullScreenDialogTokenContract> = {
  container: {
    // md.comp.full-screen-dialog.container.color = surface.
    color: colorRef('surface'),
    // md.comp.full-screen-dialog.container.elevation = md.sys.elevation.level0.
    elevation: md => md.sys.elevation.level0,
    // md.comp.full-screen-dialog.container.shape = md.sys.shape.corner.none
    // (the measurements' 'Container shape | 0dp corner radius').
    shape: 'none',
  },
  header: {
    container: {
      // md.comp.full-screen-dialog.header.container.height = 56dp.
      height: 56,
      // md.comp.full-screen-dialog.header.container.color = surface.
      color: colorRef('surface'),
      // md.comp.full-screen-dialog.header.container.elevation =
      // md.sys.elevation.level0.
      elevation: md => md.sys.elevation.level0,
    },
    onScroll: {
      container: {
        // md.comp.full-screen-dialog.header.on-scroll.container.color =
        // surface-container. No scroll signal in the API → transcribed.
        color: colorRef('surfaceContainer'),
        // md.comp.full-screen-dialog.header.on-scroll.container.elevation =
        // md.sys.elevation.level2. Same gap → transcribed.
        elevation: md => md.sys.elevation.level2,
      },
    },
    icon: {
      // md.comp.full-screen-dialog.header.icon.color = on-surface.
      color: colorRef('onSurface'),
      // md.comp.full-screen-dialog.header.icon.size = 24dp.
      size: 24,
    },
    headline: {
      // md.comp.full-screen-dialog.header.headline.color = on-surface.
      color: colorRef('onSurface'),
      // md.comp.full-screen-dialog.header.headline.* =
      // md.sys.typescale.title-large.
      ...typescaleColumns('titleLarge', FULL_SCREEN_HEADLINE_COLUMNS),
    },
    // md.comp.full-screen-dialog.header.action.* — label-large primary + the
    // three interaction rows (unconsumed: the header Button owns them).
    action: actionTokens(FULL_SCREEN_ACTION_LABEL_COLUMNS),
  },
}
