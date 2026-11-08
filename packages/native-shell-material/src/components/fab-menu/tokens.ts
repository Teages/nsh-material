/**
 * The FAB menu's component tokens (`md.comp.fab-menu.*` → `comp.fabMenu.*`):
 * one common set (close button + menu item) plus six color sets — three plain
 * close-button sets and three `-container` list-item sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButtonMenu.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/FabMenuBaselineTokens.kt
 *
 * The sets publish no disabled rows, so `disabled.*` is the md.sys.state
 * default (on-surface @0.12 / @0.38) shared by the anchor and the rows. Every
 * per-state CONTENT row repeats the enabled content color, the label and icon
 * rows agree, and the state layer rides the content color — so hover/focus
 * render as flat blends on the element.
 *
 * Override paths:
 *
 *   md.comp.fabMenu.closeButton.container.{height,width,elevation,shape}
 *   md.comp.fabMenu.closeButton.icon.size
 *   md.comp.fabMenu.closeButton.betweenSpace
 *   md.comp.fabMenu.menuItem.container.{height,elevation,shape}
 *   md.comp.fabMenu.menuItem.labelText.{font,size,lineHeight,tracking,weight,type}
 *   md.comp.fabMenu.menuItem.icon.size
 *   md.comp.fabMenu.menuItem.{leadingSpace,iconLabelSpace,trailingSpace,betweenSpace}
 *   md.comp.fabMenu.<primary|secondary|tertiary>.closeButton.
 *       {container.color,container.shadowColor,icon.color}
 *   md.comp.fabMenu.<primary|secondary|tertiary>.closeButton.<hovered|focused|pressed>.
 *       {container.elevation,stateLayer.{color,opacity},icon.color}
 *   md.comp.fabMenu.<primary|secondary|tertiary>Container.listItem.     (list items)
 *       {container.color,container.shadowColor,icon.color,labelText.color}
 *   md.comp.fabMenu.<…>Container.listItem.<hovered|focused|pressed>.
 *       {container.elevation,stateLayer.{color,opacity},icon.color,labelText.color}
 *   md.comp.fabMenu.disabled.{containerColor,contentColor}
 */

import type { TextStyle } from 'nsh'
import type {
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, ElevationLevel, RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, elevationRef, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/**
 * The hub namespace `md.comp.fab-menu` → `comp.fabMenu.*`; the registration
 * key IS the override address.
 */
export const FAB_MENU_TOKEN_NAME = 'fabMenu'

/**
 * The md.sys.state disabled CONTENT opacity, also the value the derived
 * `disabled.contentColor` bakes in. Exported for the element-icon fade (an
 * element icon owns its color).
 */
export const FAB_MENU_DISABLED_CONTENT_OPACITY = 0.38

/**
 * The hub's `md.comp.fab-menu.menu-item.label-text` TYPOGRAPHY row: its five
 * columns plus the `type` aggregate DERIVED from exactly those columns.
 */
export interface FabMenuTypeTokenContract {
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
 * One close-button interaction row (`hovered` / `focused` / `pressed`): the
 * state's container elevation, its state layer and the state's icon color.
 */
export interface FabMenuCloseButtonInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
}

/** One `md.comp.fab-menu.<set>.close-button` color set (15 rows). */
export interface FabMenuCloseButtonColorTokenContract {
  readonly container: {
    /** Static: the View fill AND the `blend(...)` hover/focus base. */
    readonly color: StaticColor
    /** Hub `container.shadow-color`, consumed through `shadowWithColor`. */
    readonly shadowColor: StaticColor
  }
  /** Static: the Canvas-drawn close Icon paint. */
  readonly icon: { readonly color: StaticColor }
  readonly hovered: FabMenuCloseButtonInteractionTokenContract
  readonly focused: FabMenuCloseButtonInteractionTokenContract
  readonly pressed: FabMenuCloseButtonInteractionTokenContract
}

/**
 * One list-item interaction row — the close-button row plus the hub's
 * per-state `label-text.color`.
 */
export interface FabMenuListItemInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
}

/** One `md.comp.fab-menu.<set>-container` list-item color set (19 rows). */
export interface FabMenuListItemColorTokenContract {
  readonly container: {
    /** Static: the row fill AND the `blend(...)` hover/focus base. */
    readonly color: StaticColor
    /** Hub `container.shadow-color` — see `FabMenuCloseButtonColorTokenContract`. */
    readonly shadowColor: StaticColor
  }
  /** Static: the Canvas-drawn leading Icon paint. */
  readonly icon: { readonly color: StaticColor }
  /** Static: the row label Text color. */
  readonly labelText: { readonly color: StaticColor }
  readonly hovered: FabMenuListItemInteractionTokenContract
  readonly focused: FabMenuListItemInteractionTokenContract
  readonly pressed: FabMenuListItemInteractionTokenContract
}

/**
 * `md.comp.fabMenu.*` — the FAB menu's PUBLIC value contract, declared BEFORE
 * its defaults (which are checked against it, never inferred back).
 */
export interface FabMenuTokenContract {
  /**
   * `md.comp.fab-menu.close-button.*` — the OPEN anchor (56×56, full-round,
   * L3, icon 20, 8dp to the item column).
   */
  readonly closeButton: {
    readonly container: {
      readonly height: number
      readonly width: number
      /** The whole `md.sys.elevation.level3` row (dp + boxShadow). */
      readonly elevation: ElevationRow
      /** `md.sys.shape.corner.full` — container-relative (28 at 56dp). */
      readonly shape: CornerToken | 'full'
    }
    readonly icon: { readonly size: number }
    /** The gap between the item column and the anchor button (8dp). */
    readonly betweenSpace: number
  }
  /**
   * `md.comp.fab-menu.menu-item.*` — the rows (56dp, full-round, resting FLAT
   * at L0, icon 24, title-medium label, 24/8/24 paddings, 4dp between rows).
   */
  readonly menuItem: {
    readonly container: {
      readonly height: number
      /** The whole `md.sys.elevation.level0` row (a `null` boxShadow). */
      readonly elevation: ElevationRow
      readonly shape: CornerToken | 'full'
    }
    readonly labelText: FabMenuTypeTokenContract
    readonly icon: { readonly size: number }
    readonly leadingSpace: number
    readonly iconLabelSpace: number
    readonly trailingSpace: number
    /** The vertical gap between adjacent items (4dp). */
    readonly betweenSpace: number
  }
  /** `md.comp.fab-menu.primary.close-button` — the hub's PLAIN primary set. */
  readonly primary: { readonly closeButton: FabMenuCloseButtonColorTokenContract }
  /** `md.comp.fab-menu.secondary.close-button` */
  readonly secondary: { readonly closeButton: FabMenuCloseButtonColorTokenContract }
  /** `md.comp.fab-menu.tertiary.close-button` */
  readonly tertiary: { readonly closeButton: FabMenuCloseButtonColorTokenContract }
  /** `md.comp.fab-menu.primary-container` (the list items). */
  readonly primaryContainer: { readonly listItem: FabMenuListItemColorTokenContract }
  /** `md.comp.fab-menu.secondary-container` (the list items). */
  readonly secondaryContainer: { readonly listItem: FabMenuListItemColorTokenContract }
  /** `md.comp.fab-menu.tertiary-container` (the list items). */
  readonly tertiaryContainer: { readonly listItem: FabMenuListItemColorTokenContract }
  /** No disabled rows exist in any hub set: the md.sys.state defaults. */
  readonly disabled: {
    /** DERIVATION: on-surface @0.12. */
    readonly containerColor: StaticColor
    /**
     * DERIVATION: on-surface @0.38 (also `FAB_MENU_DISABLED_CONTENT_OPACITY`
     * for element icons).
     */
    readonly contentColor: StaticColor
  }
}

const MENU_LABEL_COLUMNS = columnsAt('menuItem', 'labelText')

/**
 * `md.comp.fab-menu.menu-item.label-text = md.sys.typescale.title-medium`
 * (androidx `LocalTextStyle = MaterialTheme.typography.titleMedium`).
 */
const MENU_LABEL_ROLE: TypeRole = 'titleMedium'

/**
 * The hub's list-item TYPOGRAPHY row: the five spec COLUMNS over the sys
 * typescale row plus the `type` aggregate derived from exactly those columns
 * (a column override reaches the aggregate; a direct `type` override wins).
 */
function menuLabelColumns() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, MENU_LABEL_ROLE).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, MENU_LABEL_ROLE).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, MENU_LABEL_ROLE).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, MENU_LABEL_ROLE).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, MENU_LABEL_ROLE).weight,
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, MENU_LABEL_ROLE), MENU_LABEL_COLUMNS(comp)),
    ),
  }
}

/**
 * One close-button interaction row: the state's whole elevation row, its
 * state layer (`md.sys.state.<state>.state-layer-opacity`) and the state's
 * icon color — in a fab-menu set the state layer color IS the content color.
 */
function closeInteraction(
  content: RoleName,
  state: 'hover' | 'focus' | 'pressed',
  level: ElevationLevel,
): ComponentDefaults<FabMenuCloseButtonInteractionTokenContract> {
  return {
    container: {
      elevation: elevationRef(level),
    },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: {
      color: colorRef(content),
    },
  }
}

/**
 * One `md.comp.fab-menu.<set>.close-button` set. `container` is the hub's
 * container ROLE, `content` the matching on-* role. The close-button sets keep
 * the hover elevation (L3 → L4) and stay L3 in focus/pressed.
 */
function closeButtonColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabMenuCloseButtonColorTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef('shadow'),
    },
    icon: {
      color: colorRef(content),
    },
    hovered: closeInteraction(content, 'hover', 'level4'),
    focused: closeInteraction(content, 'focus', 'level3'),
    pressed: closeInteraction(content, 'pressed', 'level3'),
  }
}

/** One list-item interaction row (the close row plus `label-text.color`). */
function listItemInteraction(
  content: RoleName,
  state: 'hover' | 'focus' | 'pressed',
  level: ElevationLevel,
): ComponentDefaults<FabMenuListItemInteractionTokenContract> {
  return {
    container: {
      elevation: elevationRef(level),
    },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: {
      color: colorRef(content),
    },
    labelText: {
      color: colorRef(content),
    },
  }
}

/**
 * One `md.comp.fab-menu.<set>-container` list-item set (rows rest FLAT at the
 * common L0, lift to L4 on hover and to L3 in focus/pressed).
 */
function listItemColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabMenuListItemColorTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef('shadow'),
    },
    icon: {
      color: colorRef(content),
    },
    labelText: {
      color: colorRef(content),
    },
    hovered: listItemInteraction(content, 'hover', 'level4'),
    focused: listItemInteraction(content, 'focus', 'level3'),
    pressed: listItemInteraction(content, 'pressed', 'level3'),
  }
}

/**
 * `md.comp.fabMenu.*` — the FAB menu's token definitions, checked against the
 * contract above.
 */
export const FAB_MENU_TOKENS: ComponentDefaults<FabMenuTokenContract> = {
  closeButton: {
    container: {
      height: 56,
      width: 56,
      elevation: elevationRef('level3'),
      shape: 'full',
    },
    icon: { size: 20 },
    betweenSpace: 8,
  },
  menuItem: {
    container: {
      height: 56,
      elevation: elevationRef('level0'),
      shape: 'full',
    },
    // title-medium: five columns + the derived aggregate.
    labelText: menuLabelColumns(),
    icon: { size: 24 },
    leadingSpace: 24,
    iconLabelSpace: 8,
    trailingSpace: 24,
    betweenSpace: 4,
  },
  // The close buttons are the PLAIN colorways, contrasting with the
  // *-container item rows.
  primary: {
    closeButton: closeButtonColorway('primary', 'onPrimary'),
  },
  secondary: {
    closeButton: closeButtonColorway('secondary', 'onSecondary'),
  },
  tertiary: {
    closeButton: closeButtonColorway('tertiary', 'onTertiary'),
  },
  primaryContainer: {
    listItem: listItemColorway('primaryContainer', 'onPrimaryContainer'),
  },
  secondaryContainer: {
    listItem: listItemColorway('secondaryContainer', 'onSecondaryContainer'),
  },
  tertiaryContainer: {
    listItem: listItemColorway('tertiaryContainer', 'onTertiaryContainer'),
  },
  disabled: {
    containerColor: derive(md => withAlpha(md.sys.color.onSurface(), 0.12)),
    contentColor: derive(md => withAlpha(md.sys.color.onSurface(), FAB_MENU_DISABLED_CONTENT_OPACITY)),
  },
}
