/**
 * The FAB menu's component tokens (`md.comp.fab-menu.*` → `comp.fabMenu.*`):
 * one common set (close button + menu item) plus six color sets — three plain
 * close-button sets and three `-container` list-item sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FabMenuBaselineTokens.kt
 *
 * NOTE: the sets publish no disabled rows, so `disabled.*` is the md.sys.state
 * default (on-surface @0.12 / @0.38) shared by the anchor and the rows.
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

/** The hub namespace `md.comp.fab-menu` → `comp.fabMenu.*`; the registration key IS the override address. */
export const FAB_MENU_TOKEN_NAME = 'fabMenu'

/**
 * The md.sys.state disabled CONTENT opacity, also baked into
 * `disabled.contentColor`.
 */
export const FAB_MENU_DISABLED_CONTENT_OPACITY = 0.38

/** The hub's `menu-item.label-text` TYPOGRAPHY row: five columns plus the `type` aggregate. */
export interface FabMenuTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/** One close-button interaction row (`hovered` / `focused` / `pressed`). */
export interface FabMenuCloseButtonInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
}

/** One `md.comp.fab-menu.<set>.close-button` color set (15 rows). */
export interface FabMenuCloseButtonColorTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** Hub `container.shadow-color`, consumed through `shadowWithColor`. */
    readonly shadowColor: StaticColor
  }
  readonly icon: { readonly color: StaticColor }
  readonly hovered: FabMenuCloseButtonInteractionTokenContract
  readonly focused: FabMenuCloseButtonInteractionTokenContract
  readonly pressed: FabMenuCloseButtonInteractionTokenContract
}

/** One list-item interaction row: the close row plus `label-text.color`. */
export interface FabMenuListItemInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
}

/** One `md.comp.fab-menu.<set>-container` list-item color set (19 rows). */
export interface FabMenuListItemColorTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly shadowColor: StaticColor
  }
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
  readonly hovered: FabMenuListItemInteractionTokenContract
  readonly focused: FabMenuListItemInteractionTokenContract
  readonly pressed: FabMenuListItemInteractionTokenContract
}

/** `md.comp.fabMenu.*` — the FAB menu's PUBLIC value contract, checked against the defaults below. */
export interface FabMenuTokenContract {
  /** `md.comp.fab-menu.close-button.*` — the OPEN anchor (56×56, full-round, L3, icon 20). */
  readonly closeButton: {
    readonly container: {
      readonly height: number
      readonly width: number
      readonly elevation: ElevationRow
      /** `md.sys.shape.corner.full` — container-relative (28 at 56dp). */
      readonly shape: CornerToken | 'full'
    }
    readonly icon: { readonly size: number }
    readonly betweenSpace: number
  }
  /** The rows: 56dp, full-round, resting FLAT at L0. */
  readonly menuItem: {
    readonly container: {
      readonly height: number
      readonly elevation: ElevationRow
      readonly shape: CornerToken | 'full'
    }
    readonly labelText: FabMenuTypeTokenContract
    readonly icon: { readonly size: number }
    readonly leadingSpace: number
    readonly iconLabelSpace: number
    readonly trailingSpace: number
    readonly betweenSpace: number
  }
  readonly primary: { readonly closeButton: FabMenuCloseButtonColorTokenContract }
  readonly secondary: { readonly closeButton: FabMenuCloseButtonColorTokenContract }
  readonly tertiary: { readonly closeButton: FabMenuCloseButtonColorTokenContract }
  readonly primaryContainer: { readonly listItem: FabMenuListItemColorTokenContract }
  readonly secondaryContainer: { readonly listItem: FabMenuListItemColorTokenContract }
  readonly tertiaryContainer: { readonly listItem: FabMenuListItemColorTokenContract }
  /** No disabled rows exist in any hub set: the md.sys.state defaults. */
  readonly disabled: {
    /** DERIVATION: on-surface @0.12. */
    readonly containerColor: StaticColor
    /** DERIVATION: on-surface @0.38 (also `FAB_MENU_DISABLED_CONTENT_OPACITY` for element icons). */
    readonly contentColor: StaticColor
  }
}

const MENU_LABEL_COLUMNS = columnsAt('menuItem', 'labelText')

/** `label-text = md.sys.typescale.title-medium` (androidx `titleMedium`). */
const MENU_LABEL_ROLE: TypeRole = 'titleMedium'

/** The five spec columns over the sys typescale row, plus the `type` aggregate. */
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
 * One close-button interaction row: elevation, state layer
 * (`md.sys.state.<state>.state-layer-opacity`) and icon color — in a fab-menu
 * set the layer color IS the content color.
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
 * One `<set>.close-button` set: `container` the hub's container role,
 * `content` the matching on-* role. Hover lifts L3 → L4; focus and pressed
 * stay L3.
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

/** One `<set>-container` list-item set: FLAT at L0, L4 on hover, L3 in focus/pressed. */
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

/** `md.comp.fabMenu.*` — the FAB menu's token definitions, checked against the contract above. */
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
    labelText: menuLabelColumns(),
    icon: { size: 24 },
    leadingSpace: 24,
    iconLabelSpace: 8,
    trailingSpace: 24,
    betweenSpace: 4,
  },
  // The close buttons are the PLAIN colorways, contrasting with the item rows.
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
