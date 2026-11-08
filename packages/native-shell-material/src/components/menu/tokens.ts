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
 * family publishes no list-item or divider leaves. The cascading indicator has
 * the same annotation — it paints with the list's trailing-icon color at the
 * Menu's own 24dp measurement. `container.surface-tint-layer.color` is
 * deprecated with the tonal-surface update and is not published. The Menu's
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
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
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
  // The two numeric rows are addressable nulls: neither snapshot publishes
  // them, so no ring is drawn until a theme assigns both.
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
