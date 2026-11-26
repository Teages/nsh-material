/**
 * The navigation bar's Expressive component tokens: the hub's `md.comp.nav-bar`
 * common set plus its vertical and horizontal item sets (namespace `comp.navBar`).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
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

/** The hub's `md.comp.nav-bar` camelCased: the `comp.navBar` key and override address. */
export const NAVIGATION_BAR_TOKEN_NAME = 'navBar'

/** A label typography row: the hub's five columns plus the derived `type` aggregate. */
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

export interface NavigationBarStateLayerTokenContract {
  readonly color: StaticColor
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

export interface NavigationBarInteractionTokenContract {
  readonly stateLayer: NavigationBarStateLayerTokenContract
}

export interface NavigationBarContentTokenContract {
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: AnimatedColor }
  readonly hovered: NavigationBarInteractionTokenContract
  readonly focused: NavigationBarInteractionTokenContract
  readonly pressed: NavigationBarInteractionTokenContract
}

export interface NavigationBarActiveTokenContract extends NavigationBarContentTokenContract {
  readonly indicator: { readonly color: AnimatedColor }
}

/** `md.comp.navBar.*` — the navigation bar's PUBLIC value contract. */
export interface NavigationBarTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly height: number
    readonly shape: CornerToken
  }
  readonly item: {
    readonly icon: { readonly size: number }
    /** The gap between destination cells. */
    readonly betweenSpace: number
    readonly activeIndicator: {
      /** `corner.full` is container-relative, so shape carries the `CornerToken | "full"` union. */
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
    /** NOTE: no hub disabled rows exist — the two content channels androidx dims to 0.38. */
    readonly disabled: {
      readonly icon: { readonly color: StaticColor }
      readonly labelText: { readonly color: StaticColor }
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

const VERTICAL_LABEL_COLUMNS = columnsAt('item', 'vertical', 'labelText')
const HORIZONTAL_LABEL_COLUMNS = columnsAt('item', 'horizontal', 'labelText')

/** Both item sets print the same label-medium row. */
const LABEL_ROLE: TypeRole = 'labelMedium'

/** `md.comp.navBar.*` — the navigation bar's token definitions, checked against the contract. */
export const NAVIGATION_BAR_TOKENS: ComponentDefaults<NavigationBarTokenContract> = {
  container: {
    color: colorRef('surfaceContainer'),
    // The hub row; androidx ShortNavigationBar passes no elevation (level0).
    elevation: md => md.sys.elevation.level2,
    height: 64,
    shape: 'none',
  },
  item: {
    icon: { size: 24 },
    // 0dp per the hub; androidx spaces its cells by 8dp.
    betweenSpace: 0,
    activeIndicator: {
      shape: 'full',
      iconLabelSpace: 4,
    },
    active: {
      ...contentRows(colorRef('onSecondaryContainer'), 'secondary'),
      indicator: {
        color: colorRef('secondaryContainer'),
      },
    },
    // Both selection states layer on-secondary-container in the flexible set.
    inactive: contentRows(colorRef('onSurfaceVariant'), 'onSurfaceVariant'),
    vertical: {
      labelText: typescaleColumns(LABEL_ROLE, VERTICAL_LABEL_COLUMNS),
      activeIndicator: {
        height: 32,
        width: 56,
        // The set repeats the common row; deriving from it keeps BOTH addressable.
        iconLabelSpace: derive(
          (md, comp) => componentNode<TokenNode<number>>(comp, 'item', 'activeIndicator', 'iconLabelSpace')(),
        ),
      },
      // The item's top/bottom padding.
      container: { betweenSpace: 6 },
    },
    horizontal: {
      labelText: typescaleColumns(LABEL_ROLE, HORIZONTAL_LABEL_COLUMNS),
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
      // androidx dims the inactive CONTENT colors to 0.38; the indicator has no leaf.
      icon: {
        color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
      },
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
      },
    },
  },
}
