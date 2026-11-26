/**
 * The Navigation rail's component tokens (`comp.navRail.*`): the collapsed,
 * expanded and wide container sets plus the vertical and horizontal items.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
} from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, componentNode, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The hub's `md.comp.nav-rail` camelCased: the `comp.navRail` key and override address. */
export const NAVIGATION_RAIL_TOKEN_NAME = 'navRail'

/** A label typography row: the hub's five columns plus the `type` aggregate. */
export interface NavigationRailLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One ACTIVE interaction row: the hub prints the color AND its own opacity row. */
export interface NavigationRailStateLayerTokenContract {
  readonly stateLayer: {
    /** Static: the hover/focus `withAlpha` layers and the pressed ripple input. */
    readonly color: StaticColor
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number
  }
}

/** One INACTIVE interaction row: color only — the opacity rows live under the active selection. */
export interface NavigationRailStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

export interface NavigationRailInteractionTokenContract {
  readonly hovered: NavigationRailStateLayerTokenContract
  readonly focused: NavigationRailStateLayerTokenContract
  readonly pressed: NavigationRailStateLayerTokenContract
}

export interface NavigationRailInteractionColorTokenContract {
  readonly hovered: NavigationRailStateLayerColorTokenContract
  readonly focused: NavigationRailStateLayerColorTokenContract
  readonly pressed: NavigationRailStateLayerColorTokenContract
}

/** One container surface (fill + its published elevation and shape rows). */
export interface NavigationRailContainerTokenContract {
  readonly color: AnimatedColor
  readonly elevation: ElevationRow
  readonly shape: CornerToken
}

/** `md.comp.navRail.*` — the navigation rail's PUBLIC value contract. */
export interface NavigationRailTokenContract {
  readonly collapsed: {
    readonly container: NavigationRailContainerTokenContract & { readonly width: number }
    readonly narrow: { readonly container: { readonly width: number } }
    readonly item: { readonly verticalSpace: number }
    readonly topSpace: number
  }
  readonly expanded: {
    readonly container: NavigationRailContainerTokenContract & {
      readonly width: { readonly minimum: number, readonly maximum: number }
    }
    readonly modal: { readonly container: NavigationRailContainerTokenContract }
    readonly topSpace: number
    readonly betweenItemSpace: number
    /** Hub row annotated "Token moved to nav rail item horizontal set": transcribed, NOT applied. */
    readonly vertical: { readonly trailingSpace: number }
  }
  readonly item: {
    readonly icon: { readonly size: number }
    readonly activeIndicator: {
      /** `corner.full` is container-relative, so shape carries the `CornerToken | "full"` union. */
      readonly shape: CornerToken | 'full'
      readonly leadingSpace: number
      readonly iconLabelSpace: number
      readonly trailingSpace: number
    }
    readonly container: {
      readonly height: number
      readonly shape: CornerToken
      readonly verticalSpace: number
    }
    readonly short: { readonly container: { readonly height: number } }
    readonly headerSpaceMinimum: number
    readonly active: {
      readonly indicator: { readonly color: StaticColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly icon: { readonly color: StaticColor }
    } & NavigationRailInteractionTokenContract
    readonly inactive: {
      readonly labelText: { readonly color: AnimatedColor }
      readonly icon: { readonly color: StaticColor }
    } & NavigationRailInteractionColorTokenContract
    readonly vertical: {
      readonly activeIndicator: { readonly height: number, readonly width: number }
      readonly labelText: NavigationRailLabelTextTokenContract
      readonly iconLabelSpace: number
      readonly leadingSpace: number
      readonly trailingSpace: number
    }
    readonly horizontal: {
      readonly labelText: NavigationRailLabelTextTokenContract
      readonly activeIndicator: { readonly height: number }
      readonly fullWidth: {
        readonly leadingSpace: number
        readonly trailingSpace: number
      }
      readonly iconLabelSpace: number
    }
  }
  /** NOTE: no hub nav-rail set publishes a scrim row — the dismissible modal's fill. */
  readonly scrim: { readonly color: StaticColor }
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

function activeStateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef('onSecondaryContainer'),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  }
}

function inactiveStateLayer() {
  return {
    color: colorRef('onSecondaryContainer'),
  }
}

const VERTICAL_LABEL_COLUMNS = columnsAt('item', 'vertical', 'labelText')
const HORIZONTAL_LABEL_COLUMNS = columnsAt('item', 'horizontal', 'labelText')

/** `md.comp.nav-rail.item.vertical.label-text.font = label-medium`. */
const VERTICAL_LABEL_ROLE: TypeRole = 'labelMedium'
/** `md.comp.nav-rail.item.horizontal.label-text.font = label-large`. */
const HORIZONTAL_LABEL_ROLE: TypeRole = 'labelLarge'

/** `md.comp.navRail.*` — the navigation rail's token definitions, checked against the contract. */
export const NAVIGATION_RAIL_TOKENS: ComponentDefaults<NavigationRailTokenContract> = {
  collapsed: {
    container: {
      width: 96,
      elevation: md => md.sys.elevation.level0,
      shape: 'none',
      color: colorRef('surface'),
    },
    narrow: {
      container: { width: 80 },
    },
    item: { verticalSpace: 4 },
    topSpace: 44,
  },
  expanded: {
    container: {
      width: { minimum: 220, maximum: 360 },
      elevation: md => md.sys.elevation.level0,
      shape: 'none',
      color: colorRef('surface'),
    },
    modal: {
      container: {
        elevation: md => md.sys.elevation.level2,
        shape: 'large',
        color: colorRef('surfaceContainer'),
      },
    },
    topSpace: 44,
    // The hub's own note: "Token not needed as value is 0dp".
    betweenItemSpace: 0,
    // Hub annotation "Token moved to nav rail item horizontal set": transcribed,
    // NOT applied (the horizontal item's 16/16 full-width rows are the live ones).
    vertical: { trailingSpace: 20 },
  },
  item: {
    icon: { size: 24 },
    activeIndicator: {
      shape: 'full',
      leadingSpace: 16,
      iconLabelSpace: 8,
      trailingSpace: 16,
    },
    container: { height: 64, shape: 'none', verticalSpace: 6 },
    // The horizontal set publishes no container height, so it rides the short row.
    short: {
      container: { height: 56 },
    },
    // A MINIMUM upstream; the renderer uses it as the fixed header→items gap.
    headerSpaceMinimum: 40,
    active: {
      indicator: {
        color: colorRef('secondaryContainer'),
      },
      labelText: {
        color: colorRef('secondary'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      hovered: {
        stateLayer: activeStateLayer('hovered'),
      },
      focused: {
        stateLayer: activeStateLayer('focused'),
      },
      pressed: {
        stateLayer: activeStateLayer('pressed'),
      },
    },
    inactive: {
      labelText: {
        color: colorRef('onSurfaceVariant'),
      },
      icon: {
        color: colorRef('onSurfaceVariant'),
      },
      hovered: {
        stateLayer: inactiveStateLayer(),
      },
      focused: {
        stateLayer: inactiveStateLayer(),
      },
      pressed: {
        stateLayer: inactiveStateLayer(),
      },
    },
    vertical: {
      activeIndicator: { height: 32, width: 56 },
      labelText: typescaleColumns(VERTICAL_LABEL_ROLE, VERTICAL_LABEL_COLUMNS),
      // 4dp: the vertical row differs from the common 8dp row.
      iconLabelSpace: 4,
      // The pill's internal icon spaces: 24 + 16 + 16 = the published 56dp.
      leadingSpace: 16,
      trailingSpace: 16,
    },
    horizontal: {
      labelText: typescaleColumns(HORIZONTAL_LABEL_ROLE, HORIZONTAL_LABEL_COLUMNS),
      activeIndicator: { height: 56 },
      fullWidth: { leadingSpace: 16, trailingSpace: 16 },
      // 8dp, equal to the common row: deriving from it keeps BOTH paths addressable.
      iconLabelSpace: derive(
        (md, comp) => componentNode<TokenNode<number>>(comp, 'item', 'activeIndicator', 'iconLabelSpace')(),
      ),
    },
  },
  // NOTE: the hub nav-rail sets publish no scrim row; androidx ScrimDefaults is
  // scrim @ 0.32.
  scrim: {
    color: derive(md => withAlpha(md.sys.color.scrim(), 0.32)),
  },
}
