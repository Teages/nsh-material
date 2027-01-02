/**
 * The Menu family's component tokens (`md.comp.menu.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Menu.kt,tokens/MenuTokens.kt}
 *
 * NOTE: the baseline set's nested `list-item.*`, `divider.*` and `surface-tint-layer.*`
 * rows are deprecated, so this family publishes none — the renderer reads
 * `comp.list.listItem.*` and `../divider`. `trailingText.*` is a house projection.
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

export const MENU_TOKEN_NAME = 'menu'

/** One typography row: its `color` plus the five columns and the derived `type`. */
export interface MenuTypeTokenContract {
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

export interface MenuTokenContract {
  readonly container: {
    /** The panel's and the submenu panel's View `backgroundColor`. */
    readonly color: AnimatedColor
    readonly shape: CornerToken
    /** Static: re-tints the elevation row's baked shadow layers. */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  /** HOUSE PROJECTION (see the header): the Expressive sibling set's rows. */
  readonly trailingText: MenuTypeTokenContract
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      /** `null` = the theme draws no ring. */
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
}

const TRAILING_TEXT_COLUMNS = columnsAt('trailingText')

/** The Expressive sibling's trailing-supporting-text row: label-large. */
const TRAILING_TEXT_ROLE: TypeRole = 'labelLarge'

export const MENU_TOKENS: ComponentDefaults<MenuTokenContract> = {
  container: {
    color: colorRef('surfaceContainer'),
    shape: 'extraSmall',
    // Consumed by `shadowWithColor` to re-tint the elevation's baked layers.
    shadowColor: colorRef('shadow'),
    elevation: md => md.sys.elevation.level2,
  },
  trailingText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(TRAILING_TEXT_ROLE, TRAILING_TEXT_COLUMNS),
  },
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        // The menu rows name `focus-indicator.inner-offset`.
        offset: md => md.sys.state.focusIndicator.innerOffset,
      },
    },
  },
}

/**
 * The Expressive vertical-menu set (`md.comp.menus`) — its own namespace, a different family.
 * NOTE: `menu-item.top-space`/`bottom-space` and the `horizontal.*`/`icon-only.*` rows are
 * not published: none has a channel in this renderer, so a row would be a dead override path.
 */
export const MENUS_TOKEN_NAME = 'menus'

export interface MenusColorSetContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  readonly item: {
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

export interface MenusTokenContract {
  readonly standard: MenusColorSetContract
  readonly vibrant: MenusColorSetContract
  readonly containerShape: CornerToken
  /** `active.container.shape`: leading/trailing group outer corners. */
  readonly activeContainerShape: CornerToken
  /** `inactive.container.shape`: an unfocused panel while a deeper submenu is open. */
  readonly inactiveContainerShape: CornerToken
  /** `group.shape`: middle-group corners and group inner corners. */
  readonly groupShape: CornerToken
  /** `group.padding`: content padding on all four sides of a group surface. */
  readonly groupPadding: number
  readonly itemShape: CornerToken
  readonly selectedItemShape: CornerToken
  /** `menu-item.first-child.shape`: leading item outer corners. */
  readonly itemFirstChildShape: CornerToken
  /** `menu-item.first-child.inner-corner.corner-size`: leading item inner corners. */
  readonly itemFirstChildInnerCorner: CornerToken
  /** `menu-item.last-child.shape`: trailing item outer corners. */
  readonly itemLastChildShape: CornerToken
  /** `menu-item.last-child.inner-corner.corner-size`: trailing item inner corners. */
  readonly itemLastChildInnerCorner: CornerToken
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
  containerShape: 'large',
  activeContainerShape: 'large',
  inactiveContainerShape: 'small',
  groupShape: 'small',
  groupPadding: 4,
  itemShape: 'extraSmall',
  selectedItemShape: 'medium',
  itemFirstChildShape: 'medium',
  itemFirstChildInnerCorner: 'extraSmall',
  itemLastChildShape: 'medium',
  itemLastChildInnerCorner: 'extraSmall',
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
