/**
 * The Dialog family's component tokens: the hub's two sets (`comp.dialog.*`
 * and `comp.fullScreenDialog.*`), each its own registration name and override
 * address, read by its own renderer.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 *
 * ANDROIDX EXTENSION: neither dialog set publishes scrim rows; the basic set
 * carries `scrim.{color,opacity}` from ScrimTokens (0.32). The full-screen
 * `header.onScroll.container.*` rows are transcribed but unconsumed (the API
 * carries no scroll signal).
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

/** The basic set's registration name / override address: `comp.dialog.*`. */
export const DIALOG_TOKEN_NAME = 'dialog'

/** The full-screen set's registration name / override address: `comp.fullScreenDialog.*`. */
export const FULL_SCREEN_DIALOG_TOKEN_NAME = 'fullScreenDialog'

/** androidx `ScrimTokens.ContainerOpacity`; published as a leaf (no hub row exists). */
const SCRIM_OPACITY = 0.32

/** The hub's five TYPOGRAPHY columns plus the aggregate they define. */
export interface DialogTypeRowTokenContract {
  /** `null` = host default face. */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/**
 * One action interaction row: `label-text.color` plus the two `state-layer.*`
 * leaves, consumed through the action-row projection (../button/action-theme.ts).
 */
export interface DialogActionStateTokenContract {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/** One action row: the label typography/color plus the three interaction states. */
export interface DialogActionTokenContract {
  readonly labelText: DialogTypeRowTokenContract & { readonly color: StaticColor }
  readonly hover: DialogActionStateTokenContract
  readonly focus: DialogActionStateTokenContract
  readonly pressed: DialogActionStateTokenContract
}

/** `container.{color,elevation,shape}` — the card's / surface's View slot. */
export interface DialogContainerTokenContract {
  readonly color: AnimatedColor
  readonly elevation: ElevationRow
  readonly shape: CornerToken
}

/** `md.comp.dialog.*` — the basic dialog's public value contract. */
export interface DialogTokenContract {
  readonly container: DialogContainerTokenContract
  readonly withIcon: {
    readonly icon: {
      readonly size: number
      readonly color: StaticColor
    }
  }
  readonly headline: DialogTypeRowTokenContract & { readonly color: AnimatedColor }
  readonly supportingText: DialogTypeRowTokenContract & { readonly color: AnimatedColor }
  readonly action: DialogActionTokenContract
  /** ANDROIDX EXTENSION: no hub scrim rows exist. */
  readonly scrim: {
    readonly color: StaticColor
    readonly opacity: number
  }
}

/** `md.comp.full-screen-dialog.*` — the full-screen dialog's public value contract. */
export interface FullScreenDialogTokenContract {
  readonly container: DialogContainerTokenContract
  readonly header: {
    readonly container: {
      readonly height: number
      readonly color: AnimatedColor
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
      readonly color: StaticColor
      readonly size: number
    }
    readonly headline: DialogTypeRowTokenContract & { readonly color: AnimatedColor }
    readonly action: DialogActionTokenContract
  }
}

// One picker per hub typography row, addressing it inside the component tree.
const HEADLINE_COLUMNS = columnsAt('headline')
const SUPPORTING_TEXT_COLUMNS = columnsAt('supportingText')
const ACTION_LABEL_COLUMNS = columnsAt('action', 'labelText')
const FULL_SCREEN_HEADLINE_COLUMNS = columnsAt('header', 'headline')
const FULL_SCREEN_ACTION_LABEL_COLUMNS = columnsAt('header', 'action', 'labelText')

/** One action interaction row: primary label + primary layer at the sys opacity. */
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

/** One action group: the label-large TYPOGRAPHY row + color, then the three states. */
function actionTokens(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DialogActionTokenContract> {
  return {
    labelText: {
      color: colorRef('primary'),
      ...typescaleColumns('labelLarge', pick),
    },
    hover: actionState('hover'),
    focus: actionState('focus'),
    pressed: actionState('pressed'),
  }
}

export const DIALOG_TOKENS: ComponentDefaults<DialogTokenContract> = {
  container: {
    color: colorRef('surfaceContainerHigh'),
    elevation: md => md.sys.elevation.level3,
    shape: 'extraLarge',
  },
  withIcon: {
    icon: {
      size: 24,
      color: colorRef('secondary'),
    },
  },
  headline: {
    color: colorRef('onSurface'),
    // headline-small.
    ...typescaleColumns('headlineSmall', HEADLINE_COLUMNS),
  },
  supportingText: {
    color: colorRef('onSurfaceVariant'),
    // body-medium.
    ...typescaleColumns('bodyMedium', SUPPORTING_TEXT_COLUMNS),
  },
  action: actionTokens(ACTION_LABEL_COLUMNS),
  // No hub scrim rows; androidx ScrimTokens applies color.scrim at 0.32.
  scrim: {
    color: colorRef('scrim'),
    opacity: SCRIM_OPACITY,
  },
}

export const FULL_SCREEN_DIALOG_TOKENS: ComponentDefaults<FullScreenDialogTokenContract> = {
  container: {
    color: colorRef('surface'),
    elevation: md => md.sys.elevation.level0,
    shape: 'none',
  },
  header: {
    container: {
      height: 56,
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
    },
    // No scroll signal in the API → transcribed, unconsumed.
    onScroll: {
      container: {
        color: colorRef('surfaceContainer'),
        elevation: md => md.sys.elevation.level2,
      },
    },
    icon: {
      color: colorRef('onSurface'),
      size: 24,
    },
    headline: {
      color: colorRef('onSurface'),
      // title-large.
      ...typescaleColumns('titleLarge', FULL_SCREEN_HEADLINE_COLUMNS),
    },
    action: actionTokens(FULL_SCREEN_ACTION_LABEL_COLUMNS),
  },
}
