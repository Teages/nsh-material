/**
 * The Side sheet's component tokens — the hub's one set `md.comp.sheet.side`
 * (`comp.sheet.side.*`; the registration name is the two-segment string).
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 *
 * No Compose SideSheet exists in the pinned snapshot; only the modal scrim comes
 * from androidx (ScrimDefaults). `docked.focus.indicator.*` and
 * `detached.container.shape` are transcribed-not-applied: the sys focus rows are
 * null (the renderer draws the spec ring) and the API offers no detached form.
 * The two deprecated container rows are never defined.
 */

import type { TextStyle, ViewStyle } from 'nsh'

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, componentNode, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** The hub's nested namespace as the registration key / override address. */
export const SIDE_SHEET_TOKEN_NAME = 'sheet.side'

/** The default dock width, shared by the token default and the width helper. */
export const SIDE_SHEET_DEFAULT_WIDTH = 256

/** The hub's five headline TYPOGRAPHY columns plus the derived aggregate. */
export interface SideSheetHeadlineTokenContract {
  readonly color: AnimatedColor
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/**
 * One action interaction row, projected into the hosted text Button's nested
 * scope (../button/action-theme.ts).
 */
export interface SideSheetActionStateContract {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * NOTE: the pinned sys rows are null; the renderer draws the spec's 3dp / 2dp
 * ring instead of reading these.
 */
export interface SideSheetFocusIndicatorContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** The Side sheet's public value contract. */
export interface SideSheetTokenContract {
  readonly docked: {
    readonly container: {
      readonly shape: CornerToken
      /** 256dp. */
      readonly width: number
      /** 100 percent. */
      readonly height: NonNullable<ViewStyle['height']>
    }
    readonly standard: {
      readonly container: { readonly color: AnimatedColor, readonly elevation: ElevationRow }
    }
    readonly modal: {
      readonly container: {
        readonly color: AnimatedColor
        readonly elevation: ElevationRow
        /** NOTE: the hub's `.start` axis does not exist here — leading corners, LTR only. */
        readonly shape: CornerToken
      }
      /** ANDROIDX EXTENSION: no hub scrim rows (see the header). */
      readonly scrim: { readonly color: StaticColor, readonly opacity: number }
    }
    readonly headline: SideSheetHeadlineTokenContract
    readonly divider: { readonly color: StaticColor }
    /** Projected into the hosted text Button's scope; the hub has no rest row. */
    readonly action: {
      readonly hover: SideSheetActionStateContract
      readonly focus: SideSheetActionStateContract
      readonly pressed: SideSheetActionStateContract
    }
    readonly focus: { readonly indicator: SideSheetFocusIndicatorContract }
  }
  /** Transcribed-not-applied: the API offers no detached configuration. */
  readonly detached: { readonly container: { readonly shape: CornerToken } }
}

/** The headline's columns as token defaults over the sys row. */
function headlineColumns(role: TypeRole): ComponentDefaults<Omit<SideSheetHeadlineTokenContract, 'type' | 'color'>> {
  return {
    font: md => typescaleRowFrom(md, role).font,
    size: md => typescaleRowFrom(md, role).size,
    lineHeight: md => typescaleRowFrom(md, role).lineHeight,
    tracking: md => typescaleRowFrom(md, role).tracking,
    weight: md => typescaleRowFrom(md, role).weight,
  }
}

/** title-large. */
const HEADLINE_ROLE: TypeRole = 'titleLarge'

/** One action interaction row: primary label + layer at the sys opacity. */
function actionState(kind: 'hover' | 'focus' | 'pressed'): ComponentDefaults<SideSheetActionStateContract> {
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

/** The hub's `focus.indicator.*` rows. */
function focusIndicator(): ComponentDefaults<SideSheetFocusIndicatorContract> {
  return {
    color: colorRef('secondary'),
    // Addressable null defaults (a theme may assign them).
    thickness: md => md.sys.state.focusIndicator.thickness,
    outline: {
      offset: md => md.sys.state.focusIndicator.outerOffset,
    },
  }
}

export const SIDE_SHEET_TOKENS: ComponentDefaults<SideSheetTokenContract> = {
  docked: {
    container: {
      shape: 'none',
      width: SIDE_SHEET_DEFAULT_WIDTH,
      height: '100%',
    },
    standard: {
      container: {
        color: colorRef('surface'),
        elevation: md => md.sys.elevation.level0,
      },
    },
    modal: {
      container: {
        color: colorRef('surfaceContainerLow'),
        elevation: md => md.sys.elevation.level1,
        // No `.start` axis: `large` applies to the leading corners (LTR only).
        shape: 'large',
      },
      // ANDROIDX EXTENSION: androidx ScrimDefaults applies color.scrim @ 0.32.
      scrim: {
        color: colorRef('scrim'),
        opacity: 0.32,
      },
    },
    headline: {
      color: colorRef('onSurfaceVariant'),
      ...headlineColumns(HEADLINE_ROLE),
      type: derive((md, comp) =>
        textStyleFromColumns(typeStyleFrom(md, HEADLINE_ROLE), componentNode<TypeColumnNodes>(comp, 'docked', 'headline'))),
    },
    divider: {
      color: colorRef('outline'),
    },
    // Projected into the hosted text Button's scope (../button/action-theme.ts).
    action: {
      hover: actionState('hover'),
      focus: actionState('focus'),
      pressed: actionState('pressed'),
    },
    focus: {
      indicator: focusIndicator(),
    },
  },
  // Unconsumed: the API offers no detached configuration.
  detached: {
    container: { shape: 'large' },
  },
}
