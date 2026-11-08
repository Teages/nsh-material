/**
 * The Navigation bar's component tokens: the hub's `md.comp.nav-bar` common set
 * plus its vertical and horizontal item sets (namespace `comp.navBar`).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 *
 * Override paths (hub row names, multi-word ids camelCased):
 *
 *   container.{color,elevation,height,shape}
 *   item.icon.size
 *   item.betweenSpace
 *   item.activeIndicator.{shape,iconLabelSpace}
 *   item.active.{icon.color,labelText.color,indicator.color}
 *   item.active.<hovered|focused|pressed>.stateLayer.{color,opacity}
 *   item.inactive.{icon.color,labelText.color}
 *   item.inactive.<hovered|focused|pressed>.stateLayer.{color,opacity}
 *   item.vertical.labelText.{font,size,lineHeight,tracking,weight,type}
 *   item.vertical.activeIndicator.{height,width,iconLabelSpace}
 *   item.vertical.container.betweenSpace
 *   item.horizontal.labelText.{font,size,lineHeight,tracking,weight,type}
 *   item.horizontal.activeIndicator.{height,leadingSpace,trailingSpace,iconLabelSpace}
 *   item.disabled.{icon,labelText}.color   (androidx extension)
 *
 * The label type rows publish their five column leaves plus the derived `type`
 * aggregate. Colors land in static channels (`StaticColor`) except the pills and
 * labels (`AnimatedColor`).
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
import { colorRef, columnsAt, componentNode, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/**
 * The hub's namespace `md.comp.nav-bar`, camelCased. The registration key IS
 * the override address: `md.comp.navBar.*`.
 */
export const NAVIGATION_BAR_TOKEN_NAME = 'navBar'

/**
 * The hub's label typography row: its five columns plus the `type`
 * aggregate the renderer hands the Text.
 */
export interface NavigationBarLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One interaction row's state layer (`<state>.state-layer.*`). */
export interface NavigationBarStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

/** The three interaction rows the hub prints per selection state. */
export interface NavigationBarInteractionTokenContract {
  readonly stateLayer: NavigationBarStateLayerTokenContract
}

/** One selection state's content rows (`active` / `inactive`). */
export interface NavigationBarContentTokenContract {
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: AnimatedColor }
  readonly hovered: NavigationBarInteractionTokenContract
  readonly focused: NavigationBarInteractionTokenContract
  readonly pressed: NavigationBarInteractionTokenContract
}

/** The active state additionally carries the indicator fill. */
export interface NavigationBarActiveTokenContract extends NavigationBarContentTokenContract {
  readonly indicator: { readonly color: AnimatedColor }
}

/** `md.comp.navBar.*` — the navigation bar's PUBLIC value contract. */
export interface NavigationBarTokenContract {
  readonly container: {
    /** Static: the item hover/focus layers `blend` INTO this fill. */
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly height: number
    readonly shape: CornerToken
  }
  readonly item: {
    readonly icon: { readonly size: number }
    /** `item.between-space` — the gap between destination cells. */
    readonly betweenSpace: number
    readonly activeIndicator: {
      /**
       * `corner.full` is container-relative, so the pill's shape row is the
       * `CornerToken | "full"` union `cornerRadius` resolves.
       */
      readonly shape: CornerToken | 'full'
      readonly iconLabelSpace: number
    }
    readonly active: NavigationBarActiveTokenContract
    readonly inactive: NavigationBarContentTokenContract
    readonly vertical: {
      readonly labelText: NavigationBarLabelTextTokenContract
      readonly activeIndicator: {
        readonly height: number
        readonly width: number
        readonly iconLabelSpace: number
      }
      readonly container: { readonly betweenSpace: number }
    }
    readonly horizontal: {
      readonly labelText: NavigationBarLabelTextTokenContract
      readonly activeIndicator: {
        readonly height: number
        readonly leadingSpace: number
        readonly trailingSpace: number
        readonly iconLabelSpace: number
      }
    }
    /**
     * ANDROIDX EXTENSION: no hub disabled rows exist (see the header); the
     * two content channels the androidx pair dims.
     */
    readonly disabled: {
      readonly icon: { readonly color: StaticColor }
      readonly labelText: { readonly color: StaticColor }
    }
  }
}

/** A reference to one system color role (the static channel's node form). */
type ColorReference = (md: BaseTheme) => TokenNode<StaticColor>

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

/** One interaction row: the sys color ref plus its own sys opacity row. */
function stateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef('onSecondaryContainer'),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  }
}

/**
 * One selection state's rows: the content colors and the three interaction
 * rows. `indicator` is added by the caller when the state has one.
 */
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

const VERTICAL_LABEL_COLUMNS = columnsAt('item', 'vertical', 'labelText')
const HORIZONTAL_LABEL_COLUMNS = columnsAt('item', 'horizontal', 'labelText')

/**
 * Both item sets print the same label-medium row (`md.sys.typescale
 * .label-medium`), so both use the labelMedium role.
 */
const LABEL_ROLE: TypeRole = 'labelMedium'

/**
 * `md.comp.navBar.*` — the navigation bar's token definitions, checked
 * against the contract above.
 */
export const NAVIGATION_BAR_TOKENS: ComponentDefaults<NavigationBarTokenContract> = {
  // md.comp.nav-bar.container.{color,height,shape,elevation}
  container: {
    // STATIC: the item hover/focus backgrounds blend their layers INTO this
    // fill (theme stateLayerBackground semantics).
    color: colorRef('surfaceContainer'),
    // The hub row; androidx ShortNavigationBar passes no elevation (level0).
    elevation: md => md.sys.elevation.level2,
    height: 64,
    shape: 'none',
  },
  item: {
    // md.comp.nav-bar.item.icon.size = 24dp (both item layouts).
    icon: { size: 24 },
    // 0dp per the hub; androidx spaces its cells by 8dp.
    betweenSpace: 0,
    // md.comp.nav-bar.item.active-indicator.{shape,icon-label-space}
    activeIndicator: {
      shape: 'full',
      iconLabelSpace: 4,
    },
    // md.comp.nav-bar.item.active.{indicator.color, …}; the state layers are
    // on-secondary-container at the three sys opacities.
    active: {
      ...contentRows(colorRef('onSecondaryContainer'), 'secondary'),
      // The active indicator pill's fill (animatable backgroundColor). It is
      // drawn for every selection state; its opacity carries the selection.
      indicator: {
        color: colorRef('secondaryContainer'),
      },
    },
    // md.comp.nav-bar.item.inactive.* — the same state-layer row (the
    // flexible set: both selection states layer on-secondary-container).
    inactive: contentRows(colorRef('onSurfaceVariant'), 'onSurfaceVariant'),
    vertical: {
      // md.comp.nav-bar.item.vertical.label-text.font = label-medium.
      labelText: typescaleColumns(LABEL_ROLE, VERTICAL_LABEL_COLUMNS),
      // md.comp.nav-bar.item.vertical.active-indicator.*
      activeIndicator: {
        height: 32,
        width: 56,
        // The set repeats the common 4dp row; deriving the default from it
        // keeps BOTH addressable (a set override wins at the set path).
        iconLabelSpace: derive(
          (md, comp) => componentNode<TokenNode<number>>(comp, 'item', 'activeIndicator', 'iconLabelSpace')(),
        ),
      },
      // md.comp.nav-bar.item.vertical.container.between-space = 6dp (the
      // item's top/bottom padding).
      container: { betweenSpace: 6 },
    },
    horizontal: {
      // md.comp.nav-bar.item.horizontal.label-text.font = label-medium.
      labelText: typescaleColumns(LABEL_ROLE, HORIZONTAL_LABEL_COLUMNS),
      // md.comp.nav-bar.item.horizontal.active-indicator.*
      activeIndicator: {
        height: 40,
        leadingSpace: 16,
        trailingSpace: 16,
        iconLabelSpace: derive(
          (md, comp) => componentNode<TokenNode<number>>(comp, 'item', 'activeIndicator', 'iconLabelSpace')(),
        ),
      },
    },
    disabled: {
      // No hub disabled rows exist — androidx dims the inactive CONTENT
      // colors to 0.38 for selected and unselected items alike; the indicator
      // stays undimmed, so it has no disabled leaf. Each content channel keeps
      // its own leaf; both derivations compose in JS (`withAlpha`), so they
      // stay strings.
      icon: {
        color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
      },
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
      },
    },
  },
}
