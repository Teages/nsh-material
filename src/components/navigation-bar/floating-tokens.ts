/**
 * The floating navigation bar's component tokens (`comp.floatingNavBar.*`): the
 * pill container plus the full-indicator item rows.
 *
 * androidx publishes only `FloatingNavigationBarItem` (its `FloatingNavigationBarItemTokens`
 * object); the floating pill container has no published token set, so its rows follow the
 * navigation bar's container rows (`surfaceContainer`, elevation, `corner.full`) with the
 * padding that keeps the 56dp indicator inside a 64dp pill.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingNavigationBar.kt
 *   (FloatingNavigationBarItem, its padding and minimum sizes, its colours)
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationItem.kt
 *   (FullIndicatorNavigationItem: the indicator encloses the whole content)
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/NavigationBarTokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
} from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The floating bar's own component namespace: `comp.floatingNavBar.*`. */
export const FLOATING_NAVIGATION_BAR_TOKEN_NAME = 'floatingNavBar'

/** A label typography row: the hub's five columns plus the derived `type` aggregate. */
export interface FloatingNavigationBarLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

export interface FloatingNavigationBarStateLayerTokenContract {
  readonly color: StaticColor
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

export interface FloatingNavigationBarInteractionTokenContract {
  readonly stateLayer: FloatingNavigationBarStateLayerTokenContract
}

export interface FloatingNavigationBarContentTokenContract {
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: AnimatedColor }
  readonly hovered: FloatingNavigationBarInteractionTokenContract
  readonly focused: FloatingNavigationBarInteractionTokenContract
  readonly pressed: FloatingNavigationBarInteractionTokenContract
}

export interface FloatingNavigationBarActiveTokenContract extends FloatingNavigationBarContentTokenContract {
  readonly indicator: { readonly color: AnimatedColor }
}

/** `md.comp.floatingNavBar.*` — the floating navigation bar's PUBLIC value contract. */
export interface FloatingNavigationBarTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly height: number
    readonly shape: CornerToken | 'full'
    /** Padding between the pill's edge and its first/last item. */
    readonly horizontalPadding: number
    /** Gap between destination cells. */
    readonly betweenSpace: number
  }
  readonly item: {
    readonly icon: { readonly size: number }
    readonly labelText: FloatingNavigationBarLabelTextTokenContract
    readonly activeIndicator: {
      readonly shape: CornerToken | 'full'
      /** androidx `FloatingNavigationBarItemTokens.ActiveIndicatorHeight`. */
      readonly height: number
      /** androidx `FloatingNavigationBarItemTokens.ActiveIndicatorMinWidth`. */
      readonly minWidth: number
      /** androidx `ActiveIndicatorVerticalPadding`. */
      readonly verticalPadding: number
      /** androidx `TopIconActiveIndicatorHorizontalPadding`. */
      readonly topIconHorizontalPadding: number
      /** androidx `StartIconActiveIndicatorHorizontalPadding`. */
      readonly startIconHorizontalPadding: number
      /** androidx `TopIconToLabelSpacing` (0dp). */
      readonly topIconLabelSpace: number
      /** androidx `StartIconToLabelSpacing` (4dp). */
      readonly startIconLabelSpace: number
    }
    readonly active: FloatingNavigationBarActiveTokenContract
    readonly inactive: FloatingNavigationBarContentTokenContract
    /** No hub rows: the two content channels androidx dims to 0.38. */
    readonly disabled: {
      readonly icon: { readonly color: StaticColor }
      readonly labelText: { readonly color: StaticColor }
    }
  }
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      readonly thickness: number | null
      readonly outlineOffset: number | null
    }
  }
}

type ColorReference = (md: BaseTheme) => TokenNode<StaticColor>

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

function stateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef('onSecondaryContainer'),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  }
}

function contentRows(icon: ColorReference, label: RoleName) {
  return {
    icon: { color: icon },
    labelText: {
      color: colorRef(label),
    },
    hovered: {
      stateLayer: stateLayer('hovered'),
    },
    focused: {
      stateLayer: stateLayer('focused'),
    },
    pressed: {
      stateLayer: stateLayer('pressed'),
    },
  } as const
}

const LABEL_ROLE: TypeRole = 'labelMedium'

/** `md.comp.floatingNavBar.*` — the floating navigation bar's token definitions. */
export const FLOATING_NAVIGATION_BAR_TOKENS: ComponentDefaults<FloatingNavigationBarTokenContract> = {
  container: {
    color: colorRef('surfaceContainer'),
    elevation: md => md.sys.elevation.level3,
    height: 64,
    shape: 'full',
    horizontalPadding: 8,
    betweenSpace: 4,
  },
  item: {
    icon: { size: 24 },
    labelText: typescaleColumns(LABEL_ROLE, columnsAt('item', 'labelText')),
    activeIndicator: {
      shape: 'full',
      height: 56,
      minWidth: 72,
      verticalPadding: 4,
      topIconHorizontalPadding: 16,
      startIconHorizontalPadding: 20,
      topIconLabelSpace: 0,
      startIconLabelSpace: 4,
    },
    active: {
      ...contentRows(colorRef('onSecondaryContainer'), 'onSecondaryContainer'),
      indicator: {
        color: colorRef('secondaryContainer'),
      },
    },
    inactive: contentRows(colorRef('onSurfaceVariant'), 'onSurfaceVariant'),
    disabled: {
      icon: {
        color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
      },
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
      },
    },
  },
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outlineOffset: md => md.sys.state.focusIndicator.outerOffset,
    },
  },
}
