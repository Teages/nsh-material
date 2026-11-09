/**
 * The Navigation rail's component tokens (`comp.navRail.*`): the collapsed,
 * expanded and wide container sets plus the vertical and horizontal items.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 *
 * Override paths:
 *
 *   comp.navRail.collapsed.container.{color,elevation,shape,width}
 *   comp.navRail.expanded.container.{color,elevation,shape,width}
 *   comp.navRail.item.container.height
 *   comp.navRail.item.icon.size
 *   comp.navRail.item.<vertical|horizontal>.labelText.{font,size,lineHeight,tracking,weight,type}
 *   comp.navRail.item.horizontal.{activeIndicator,fullWidth}…
 *   comp.navRail.item.<active|inactive>.{icon,labelText,indicator,stateLayer}…
 *   comp.navRail.scrim.color            (androidx extension)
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

/**
 * The hub's namespace `md.comp.nav-rail`, camelCased. The registration key
 * IS the override address: `md.comp.navRail.*`.
 */
export const NAVIGATION_RAIL_TOKEN_NAME = 'navRail'

/**
 * The hub's label typography row: its five columns plus the `type` aggregate
 * the renderer hands the Text.
 */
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

/**
 * One interaction row of the ACTIVE selection: the hub prints the color AND
 * its own opacity row here.
 */
export interface NavigationRailStateLayerTokenContract {
  readonly stateLayer: {
    /**
     * Static: the hover/focus `withAlpha` layers and the pressed ripple
     * input.
     */
    readonly color: StaticColor
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number
  }
}

/**
 * One interaction row of the INACTIVE selection: the hub prints only the
 * color (the opacity rows live once, under the active selection — they are
 * interaction-state rows and both selections read them).
 */
export interface NavigationRailStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

/** The three interaction rows of the ACTIVE selection. */
export interface NavigationRailInteractionTokenContract {
  readonly hovered: NavigationRailStateLayerTokenContract
  readonly focused: NavigationRailStateLayerTokenContract
  readonly pressed: NavigationRailStateLayerTokenContract
}

/** The three interaction rows of the INACTIVE selection (colors only). */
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
    /**
     * Hub row annotated "Token moved to nav rail item horizontal set" —
     * addressable, transcribed, NOT applied.
     */
    readonly vertical: { readonly trailingSpace: number }
  }
  readonly item: {
    readonly icon: { readonly size: number }
    readonly activeIndicator: {
      /**
       * `corner.full` is container-relative, so the pill's shape row is the
       * `CornerToken | "full"` union `cornerRadius` resolves.
       */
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
      /** Static: the unselected state composites it through `withAlpha(…, 0)`. */
      readonly indicator: { readonly color: StaticColor }
      readonly labelText: { readonly color: AnimatedColor }
      /** Static: the Icon paint (the horizontal label composition reads it). */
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
  /**
   * ANDROIDX EXTENSION: no hub nav-rail set publishes a scrim row (see the
   * header); the dismissible modal's fill.
   */
  readonly scrim: { readonly color: StaticColor }
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

/**
 * One ACTIVE interaction row: the sys color ref plus its own sys opacity
 * row (the hub prints both under the active selection).
 */
function activeStateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef('onSecondaryContainer'),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  }
}

/**
 * One INACTIVE interaction row: the color only — the opacity rows live once,
 * under the active selection (interaction-state scope), and both selections
 * read them.
 */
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

/**
 * `md.comp.navRail.*` — the navigation rail's token definitions, checked
 * against the contract above.
 */
export const NAVIGATION_RAIL_TOKENS: ComponentDefaults<NavigationRailTokenContract> = {
  // md.comp.nav-rail.collapsed.*
  collapsed: {
    container: {
      // md.comp.nav-rail.collapsed.container.width = 96dp.
      width: 96,
      // md.sys.elevation.level0 (androidx ContainerElevation agrees).
      elevation: md => md.sys.elevation.level0,
      // md.sys.shape.corner.none.
      shape: 'none',
      // md.comp.nav-rail.collapsed.container.color = surface.
      color: colorRef('surface'),
    },
    // md.comp.nav-rail.collapsed.narrow.container.width = 80dp (the API
    // default width, the pre-rebuild geometry).
    narrow: {
      container: { width: 80 },
    },
    // md.comp.nav-rail.collapsed.item.vertical-space = 4dp.
    item: { verticalSpace: 4 },
    // md.comp.nav-rail.collapsed.top-space = 44dp.
    topSpace: 44,
  },
  // md.comp.nav-rail.expanded.*
  expanded: {
    container: {
      // md.comp.nav-rail.expanded.container.width.{minimum,maximum}
      width: { minimum: 220, maximum: 360 },
      // md.sys.elevation.level0.
      elevation: md => md.sys.elevation.level0,
      // md.sys.shape.corner.none (standard).
      shape: 'none',
      // md.comp.nav-rail.expanded.container.color = surface.
      color: colorRef('surface'),
    },
    // md.comp.nav-rail.expanded.modal.container.{elevation,shape,color}
    modal: {
      container: {
        elevation: md => md.sys.elevation.level2,
        shape: 'large',
        color: colorRef('surfaceContainer'),
      },
    },
    // md.comp.nav-rail.expanded.top-space = 44dp.
    topSpace: 44,
    // md.comp.nav-rail.expanded.between-item-space = 0dp ("Token not needed
    // as value is 0dp").
    betweenItemSpace: 0,
    // md.comp.nav-rail.expanded.vertical.trailing-space = 20dp — hub
    // annotation: "Token moved to nav rail item horizontal set". Addressable,
    // transcribed, NOT applied — the horizontal item's 16/16 full-width rows
    // are the live ones.
    vertical: { trailingSpace: 20 },
  },
  item: {
    // md.comp.nav-rail.item.icon.size = 24dp (shared by both item layouts).
    icon: { size: 24 },
    // md.comp.nav-rail.item.active-indicator.*
    activeIndicator: {
      shape: 'full',
      leadingSpace: 16,
      iconLabelSpace: 8,
      trailingSpace: 16,
    },
    // md.comp.nav-rail.item.container.{height,shape,vertical-space}
    container: { height: 64, shape: 'none', verticalSpace: 6 },
    // md.comp.nav-rail.item.short.container.height = 56dp (the horizontal
    // item row height — the horizontal set publishes no container height).
    short: {
      container: { height: 56 },
    },
    // md.comp.nav-rail.item.header-space-minimum = 40dp (a MINIMUM; the
    // renderer uses it as the fixed header→items gap).
    headerSpaceMinimum: 40,
    // md.comp.nav-rail.item.active.*
    active: {
      // The active indicator pill's fill (animatable backgroundColor); the
      // unselected state composites it at alpha 0, so it stays static here.
      indicator: {
        color: colorRef('secondaryContainer'),
      },
      // The selected label's Text color (animatable).
      labelText: {
        color: colorRef('secondary'),
      },
      // STATIC: the Icon paint; the horizontal active label composes it.
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      // The expressive rows: on-secondary-container at the three sys
      // interaction opacities.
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
    // md.comp.nav-rail.item.inactive.* — the same on-secondary-container
    // layer color in both selection states (the baseline on-surface rows are
    // deprecated).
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
      // md.comp.nav-rail.item.vertical.active-indicator.{height,width}
      activeIndicator: { height: 32, width: 56 },
      // md.comp.nav-rail.item.vertical.label-text.font = label-medium.
      labelText: typescaleColumns(VERTICAL_LABEL_ROLE, VERTICAL_LABEL_COLUMNS),
      // md.comp.nav-rail.item.vertical.icon-label-space = 4dp (the hub's
      // vertical row differs from the common 8dp row).
      iconLabelSpace: 4,
      // md.comp.nav-rail.item.vertical.{leading-space,trailing-space} = 16dp
      // each — the pill's internal icon spaces (24 + 16 + 16 = the 56dp
      // published width).
      leadingSpace: 16,
      trailingSpace: 16,
    },
    horizontal: {
      // md.comp.nav-rail.item.horizontal.label-text.font = label-large.
      labelText: typescaleColumns(HORIZONTAL_LABEL_ROLE, HORIZONTAL_LABEL_COLUMNS),
      // md.comp.nav-rail.item.horizontal.active-indicator.height = 56dp.
      activeIndicator: { height: 56 },
      // md.comp.nav-rail.item.horizontal.full-width.{leading-space,
      // trailing-space} = 16dp each (the full-width row's content inset).
      fullWidth: { leadingSpace: 16, trailingSpace: 16 },
      // md.comp.nav-rail.item.horizontal.icon-label-space = 8dp — equal to
      // the common row; deriving the default from it keeps BOTH addressable
      // (a set override still wins at the set path).
      iconLabelSpace: derive(
        (md, comp) => componentNode<TokenNode<number>>(comp, 'item', 'activeIndicator', 'iconLabelSpace')(),
      ),
    },
  },
  // Dismissible modal only. The hub nav-rail sets define no scrim row;
  // androidx ScrimDefaults (scrim @ 0.32) is the recorded androidx addition
  // (a `withAlpha` derivation — static, the drawer/dialog ruling).
  scrim: {
    color: derive(md => withAlpha(md.sys.color.scrim(), 0.32)),
  },
}
