/**
 * The Menu family's component tokens (the hub's baseline `md.comp.menu` set,
 * `comp.menu.*`): the container rows, the focus-indicator trio and the house
 * trailing-text projection.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Menu.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/MenuTokens.kt
 *
 * The baseline set's nested `list-item.*` and `divider.*` rows are deprecated in
 * favor of the standalone components: the renderer reads `comp.list.listItem.*`
 * for the row content/state/icon rows and `../divider` for the rules, so this
 * family publishes no list-item or divider leaves — tests/foundation/
 * token-naming.spec.tsx pins `comp.menu.divider.*` as ABSENT. The one value the
 * Menu paints differently from the standalone divider (the baseline rule is
 * surface-variant, the standalone's outline-variant) reads the SYS row
 * `md.sys.color.surface-variant` directly, so it stays themeable through the
 * sys layer. The cascading indicator has the same annotation — it paints with
 * the list's trailing-icon color at the Menu's own 24dp measurement.
 * `container.surface-tint-layer.color` is deprecated with the tonal-surface
 * update and is not published. The Menu's
 * own measurements (112–280dp widths, 8dp container padding, the 48dp row
 * height, the 24dp icons, the divider padding/inset, the anchor gap, the
 * submenu geometry and androidx's scroll cap) are renderer constants in
 * ./index.tsx.
 *
 * `trailingText.*` is a house projection: the baseline anatomy lists a trailing
 * text element but publishes no row for it, so the values ride the Expressive
 * sibling's `menus.menu-item.trailing-supporting-text.*` rows (label-large,
 * on-surface-variant) and stay themeable.
 *
 * Override paths:
 *
 *   md.comp.menu.container.{color,shape,elevation,shadowColor}
 *   md.comp.menu.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.menu.trailingText.{color,font,lineHeight,size,tracking,weight,type}
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

/** The hub's registration key / override address (`md.comp.menu.*`). */
export const MENU_TOKEN_NAME = 'menu'

/**
 * One TYPOGRAPHY row: its `color` row plus the five columns and the derived
 * `type` aggregate.
 */
export interface MenuTypeTokenContract {
  /** The Text `color` (animatable). */
  readonly color: AnimatedColor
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
 * `md.comp.menu.*` — the Menu family's PUBLIC value contract, declared
 * BEFORE its defaults.
 */
export interface MenuTokenContract {
  readonly container: {
    /** The panel's and the submenu panel's View `backgroundColor`. */
    readonly color: AnimatedColor
    readonly shape: CornerToken
    /** Static: re-tints the elevation row's baked shadow layers. */
    readonly shadowColor: StaticColor
    /** Read through its `boxShadow` channel. */
    readonly elevation: ElevationRow
  }
  /**
   * HOUSE PROJECTION (see the header): the Expressive sibling set's
   * trailing-supporting-text rows.
   */
  readonly trailingText: MenuTypeTokenContract
  readonly focus: {
    readonly indicator: {
      /** Static: the native outline channel's color. */
      readonly color: StaticColor
      /**
       * `null` = no published value (sys.json focusIndicator note): no ring
       * is drawn until a theme assigns one.
       */
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
}

const TRAILING_TEXT_COLUMNS = columnsAt('trailingText')

/**
 * md.comp.menus.menu-item.trailing-supporting-text.type = label-large (the
 * house projection's sibling-set row).
 */
const TRAILING_TEXT_ROLE: TypeRole = 'labelLarge'

/** `md.comp.menu.*` — the Menu's token definitions. */
export const MENU_TOKENS: ComponentDefaults<MenuTokenContract> = {
  container: {
    // Animated: the panel's and the submenu panel's `backgroundColor`.
    color: colorRef('surfaceContainer'),
    shape: 'extraSmall',
    // Consumed by `shadowWithColor` to re-tint the elevation's baked layers.
    shadowColor: colorRef('shadow'),
    elevation: md => md.sys.elevation.level2,
  },
  // HOUSE PROJECTION: the Expressive trailing-supporting-text rows (label-large).
  trailingText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(TRAILING_TEXT_ROLE, TRAILING_TEXT_COLUMNS),
  },
  // Addressable sys rows. Both snapshots leave them null; the renderer then
  // draws the specs.md 3dp / -3dp ring (FOCUS_RING_* in ./index.tsx). A theme
  // that assigns either value replaces that fallback.
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
}

/**
 * The Expressive vertical-menu set (`md.comp.menus`), registered under its own
 * namespace because the hub publishes it as a different component family from
 * the baseline `md.comp.menu` set.
 *
 * Not published (no channel in this renderer yet, so a row would be a dead
 * override path): `active.container.shape` / `inactive.container.shape` (the
 * focus-indication corner morph between a menu and its focused submenu),
 * `menu-item.first-child.shape` / `last-child.shape` (the grouped layout —
 * guidelines §"Menu groups" groups with a gap or a divider, not a container),
 * `menu-item.top-space` / `bottom-space` (the row's 44dp minimum plus its
 * content sets the height), and the `horizontal.*` / `icon-only.*` rows (this
 * family implements the vertical menu only).
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/specs.md
 *   ("Menus - Common", "Menus - Color - Standard", "Menus - Color - Vibrant")
 * - .agents/skills/material-3/references/androidx-material3/Menu.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/MenuTokens.kt
 */
export const MENUS_TOKEN_NAME = 'menus'

/** One Expressive color style (standard or vibrant). */
export interface MenusColorSetContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  readonly item: {
    /** The selected row's fill (the rest fill stays transparent). */
    readonly selectedContainer: StaticColor
    readonly labelText: StaticColor
    readonly supportingText: StaticColor
    readonly selectedLabelText: StaticColor
    readonly disabledLabelText: StaticColor
    readonly disabledSupportingText: StaticColor
    readonly leadingIcon: StaticColor
    readonly trailingIcon: StaticColor
    readonly stateLayer: StaticColor
  }
  readonly sectionLabelText: StaticColor
}

/** `md.comp.menus.*` — the vertical menu's public value contract. */
export interface MenusTokenContract {
  readonly standard: MenusColorSetContract
  readonly vibrant: MenusColorSetContract
  readonly containerShape: CornerToken
  readonly itemShape: CornerToken
  readonly selectedItemShape: CornerToken
  readonly itemHeight: number
  readonly gap: number
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly betweenSpace: number
  readonly iconSize: number
  readonly hoverOpacity: number
  readonly focusOpacity: number
  readonly pressedOpacity: number
  readonly disabledOpacity: number
  readonly labelText: MenuTypeTokenContract
  readonly supportingText: MenuTypeTokenContract
  readonly sectionLabelText: MenuTypeTokenContract
}

const MENUS_LABEL_COLUMNS = columnsAt('labelText')
const MENUS_SUPPORTING_COLUMNS = columnsAt('supportingText')
const MENUS_SECTION_COLUMNS = columnsAt('sectionLabelText')

/** One vertical-menu color set. */
function menusColorSet(set: {
  container: RoleName
  selectedContainer: RoleName
  label: RoleName
  supporting: RoleName
  selectedLabel: RoleName
  disabledLabel: RoleName
  leadingIcon: RoleName
  trailingIcon: RoleName
  stateLayer: RoleName
  sectionLabel: RoleName
}): ComponentDefaults<MenusColorSetContract> {
  return {
    container: {
      color: colorRef(set.container),
      shadowColor: colorRef('shadow'),
      elevation: md => md.sys.elevation.level2,
    },
    item: {
      selectedContainer: colorRef(set.selectedContainer),
      labelText: colorRef(set.label),
      supportingText: colorRef(set.supporting),
      selectedLabelText: colorRef(set.selectedLabel),
      disabledLabelText: colorRef(set.disabledLabel),
      disabledSupportingText: colorRef(set.disabledLabel),
      leadingIcon: colorRef(set.leadingIcon),
      trailingIcon: colorRef(set.trailingIcon),
      stateLayer: colorRef(set.stateLayer),
    },
    sectionLabelText: colorRef(set.sectionLabel),
  }
}

/** `md.comp.menus.*` — the Expressive vertical-menu token definitions. */
export const MENUS_TOKENS: ComponentDefaults<MenusTokenContract> = {
  standard: menusColorSet({
    container: 'surfaceContainerLow',
    selectedContainer: 'tertiaryContainer',
    label: 'onSurface',
    supporting: 'onSurfaceVariant',
    selectedLabel: 'onTertiaryContainer',
    disabledLabel: 'onSurface',
    leadingIcon: 'onSurfaceVariant',
    trailingIcon: 'onSurfaceVariant',
    stateLayer: 'onSurface',
    sectionLabel: 'onSurfaceVariant',
  }),
  vibrant: menusColorSet({
    container: 'tertiaryContainer',
    selectedContainer: 'tertiary',
    label: 'onTertiaryContainer',
    supporting: 'onTertiaryContainer',
    selectedLabel: 'onTertiary',
    disabledLabel: 'onTertiaryContainer',
    leadingIcon: 'onTertiaryContainer',
    trailingIcon: 'onTertiaryContainer',
    stateLayer: 'onTertiaryContainer',
    sectionLabel: 'onTertiaryContainer',
  }),
  // md.comp.menus.container.shape / menu-item.shape / selected.shape. The
  // hub's `group.shape` has no channel here: guidelines §"Menu groups" groups
  // items with a gap or a divider (MenuGap / MenuDivider), not a group
  // container, so publishing the row would be a dead override path.
  containerShape: 'large',
  itemShape: 'extraSmall',
  selectedItemShape: 'medium',
  // md.comp.menus.menu-item.height / gap / menu-item leading/trailing/between spaces / icon sizes.
  itemHeight: 44,
  gap: 2,
  leadingSpace: 16,
  trailingSpace: 16,
  betweenSpace: 12,
  iconSize: 20,
  hoverOpacity: md => md.sys.state.hover.stateLayerOpacity,
  focusOpacity: md => md.sys.state.focus.stateLayerOpacity,
  pressedOpacity: md => md.sys.state.pressed.stateLayerOpacity,
  disabledOpacity: 0.38,
  // md.sys.typescale.label-large / body-small / label-large.
  labelText: {
    color: colorRef('onSurface'),
    ...typescaleColumns('labelLarge', MENUS_LABEL_COLUMNS),
  },
  supportingText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('bodySmall', MENUS_SUPPORTING_COLUMNS),
  },
  sectionLabelText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('labelLarge', MENUS_SECTION_COLUMNS),
  },
}
