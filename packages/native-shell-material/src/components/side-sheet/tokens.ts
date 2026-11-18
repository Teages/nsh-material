/**
 * The Side sheet's component tokens — the hub's ONE set `md.comp.sheet.side`
 * (`comp.sheet.side.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 *
 * The hub spells the namespace as nested segments, so the registration name is
 * the two-segment string `"sheet.side"` (`SIDE_SHEET_TOKEN_NAME`) — the same
 * nested-namespace shape the bottom sheet owns (`"sheet.bottom"`). Compose has
 * no SideSheet implementation in the pinned snapshot; only the modal scrim
 * comes from androidx (`ScrimDefaults`).
 *
 * Override paths:
 *
 *   docked.standard.container.{color,elevation}
 *   docked.modal.container.{color,elevation,shape}
 *   docked.container.{shape,width,height}
 *   docked.headline.{color,font,size,lineHeight,tracking,weight,type}
 *   docked.divider.color
 *   docked.action.<hover|focus|pressed>.labelText.color
 *   docked.action.<hover|focus|pressed>.stateLayer.{color,opacity}
 *   docked.focus.indicator.{color,thickness,outline.offset}
 *   detached.container.shape
 *   (ANDROIDX EXTENSION) docked.modal.scrim.{color,opacity}
 *
 * That is 29 of the hub's 31 rows; the two DEPRECATED rows
 * (`docked.container.color` and `docked.container.surface-tint-layer.color`)
 * are never defined here — the hub itself points callers at the
 * `standard`/`modal` container rows.
 *
 * `docked.focus.indicator.*` is transcribed from the sys rows, which are
 * null in the pinned theme. The renderer therefore draws the spec's 3dp
 * secondary ring, 2dp outside, on the close control and the action buttons.
 * `detached.container.shape` is transcribed-not-applied: the API offers no
 * detached configuration. The action rows ARE consumed: they are
 * projected into the nested scope the hosted text Buttons resolve in
 * (../button/action-theme.ts), so the Button's own hover/focus/press machinery
 * paints the sheet's values (the set publishes no rest label row, so rest stays
 * the Button's text-variant color).
 *
 * Colors are split by the nsh slot that consumes them: the container colors,
 * the headline color and the scrim color are `AnimatedColor` (animatable View
 * `backgroundColor` / Text `color`); the header icon color, the action rows and
 * the divider/focus rows are `StaticColor` (the Icon paints through its Canvas,
 * the action rows feed the text Button's plain-string values).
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

/**
 * The hub's nested namespace `md.comp.sheet.side` as the Registration key /
 * override address `comp.sheet.side` (the bottom sheet's `"sheet.bottom"`
 * precedent).
 */
export const SIDE_SHEET_TOKEN_NAME = 'sheet.side'

/**
 * The default dock width (`md.comp.sheet.side.docked.container.width`), shared
 * by the token default and the pure width helper so the value exists once.
 */
export const SIDE_SHEET_DEFAULT_WIDTH = 256

/**
 * The hub's five headline TYPOGRAPHY columns plus the derived aggregate
 * (`headline.type` = font + weight + size + tracking + line-height).
 */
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
 * One action interaction row: the hub's `label-text.color` plus the two
 * `state-layer.*` leaves. CONSUMED: the action row projects them into the
 * hosted text Button's nested scope (../button/action-theme.ts).
 */
export interface SideSheetActionStateContract {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * The hub's `docked.focus.indicator.*` rows. The pinned sys rows are null;
 * the renderer draws the spec's 3dp / 2dp ring instead of reading these.
 */
export interface SideSheetFocusIndicatorContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** The Side sheet's PUBLIC value contract, declared BEFORE the defaults. */
export interface SideSheetTokenContract {
  readonly docked: {
    readonly container: {
      /** `md.sys.shape.corner.none` (the shared docked corner). */
      readonly shape: CornerToken
      /** `docked.container.width` = 256dp. */
      readonly width: number
      /** `docked.container.height` = 100 percent. */
      readonly height: NonNullable<ViewStyle['height']>
    }
    readonly standard: {
      readonly container: { readonly color: AnimatedColor, readonly elevation: ElevationRow }
    }
    readonly modal: {
      readonly container: {
        readonly color: AnimatedColor
        readonly elevation: ElevationRow
        /** `md.sys.shape.corner.large.start` — the leading 16dp corners. */
        readonly shape: CornerToken
      }
      /** ANDROIDX EXTENSION: no hub scrim rows (see the header). */
      readonly scrim: { readonly color: StaticColor, readonly opacity: number }
    }
    readonly headline: SideSheetHeadlineTokenContract
    /** Consumed by the opt-in `divider` prop (the action-row separator). */
    readonly divider: { readonly color: StaticColor }
    /**
     * CONSUMED through the action-row projection (../button/action-theme.ts):
     * the hosted text Button chooses the state, these rows supply its values.
     * No rest row exists in the hub set, so nothing is projected at rest.
     */
    readonly action: {
      readonly hover: SideSheetActionStateContract
      readonly focus: SideSheetActionStateContract
      readonly pressed: SideSheetActionStateContract
    }
    /**
     * Transcribed from the null sys rows. The renderer draws the spec ring
     * (3dp secondary, 2dp outside) on the close control and action buttons.
     */
    readonly focus: { readonly indicator: SideSheetFocusIndicatorContract }
  }
  /** Transcribed-not-applied: the API offers no detached configuration. */
  readonly detached: { readonly container: { readonly shape: CornerToken } }
}

/** The headline's columns as token DEFAULTS (references) over the sys row. */
function headlineColumns(role: TypeRole): ComponentDefaults<Omit<SideSheetHeadlineTokenContract, 'type' | 'color'>> {
  return {
    font: md => typescaleRowFrom(md, role).font,
    size: md => typescaleRowFrom(md, role).size,
    lineHeight: md => typescaleRowFrom(md, role).lineHeight,
    tracking: md => typescaleRowFrom(md, role).tracking,
    weight: md => typescaleRowFrom(md, role).weight,
  }
}

/** The headline's type role (`docked.headline.*` = md.sys.typescale.title-large). */
const HEADLINE_ROLE: TypeRole = 'titleLarge'

/**
 * One action interaction row: the hub's label-text color plus the state-layer
 * color and its sys opacity row (all primary).
 */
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

/** The hub's `focus.indicator.*` rows (color + the two sys null rows). */
function focusIndicator(): ComponentDefaults<SideSheetFocusIndicatorContract> {
  return {
    color: colorRef('secondary'),
    // The pinned snapshots publish no numeric values: the sys rows are
    // addressable null defaults (a theme may assign them).
    thickness: md => md.sys.state.focusIndicator.thickness,
    outline: {
      offset: md => md.sys.state.focusIndicator.outerOffset,
    },
  }
}

/**
 * `md.comp.sheet.side.*` — the Side sheet's token definitions, checked
 * against the contract above.
 */
export const SIDE_SHEET_TOKENS: ComponentDefaults<SideSheetTokenContract> = {
  docked: {
    container: {
      // A CornerToken (not a number) so the renderer resolves it against the
      // dock width, like the modal row below.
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
        // The repo's shape tokens have no `.start` axis, so `large` applies to
        // the physically leading corners (LTR only).
        shape: 'large',
      },
      // ANDROIDX EXTENSION: the hub publishes no scrim rows; androidx
      // ScrimDefaults applies md.sys.color.scrim @ 0.32. Color and opacity
      // split so a theme can retune either.
      scrim: {
        color: colorRef('scrim'),
        opacity: 0.32,
      },
    },
    headline: {
      color: colorRef('onSurfaceVariant'),
      ...headlineColumns(HEADLINE_ROLE),
      // The TYPOGRAPHY aggregate composed from exactly the five columns above.
      type: derive((md, comp) =>
        textStyleFromColumns(typeStyleFrom(md, HEADLINE_ROLE), componentNode<TypeColumnNodes>(comp, 'docked', 'headline'))),
    },
    // Static; consumed by the opt-in `divider` prop (the hub's conditional
    // separator above the actions).
    divider: {
      color: colorRef('outline'),
    },
    // CONSUMED by the action row's nested scope (../button/action-theme.ts):
    // the hosted text Button paints these rows through its own hover/focus/
    // press machinery.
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
