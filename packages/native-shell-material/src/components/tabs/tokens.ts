/**
 * The Tabs family's component tokens: the hub's two navigation-tab sets, each
 * its own namespace and override address (`comp.primaryNavigationTab.*` /
 * `comp.secondaryNavigationTab.*`, see TABS_TOKEN_NAMES). The `variant` prop
 * picks which tree the renderer reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Tab.kt
 * - .agents/skills/material-3/references/androidx-material3/TabRow.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 *
 * The primary set's inactive PRESSED layer is primary while hover/focus are
 * on-surface (the swapped pressed pair the checkbox/radio rebuilds applied);
 * androidx instead colors the ripple with the selected color. `activeIndicator
 * .shape` is the hub's "3, 3, 0, 0" (top corners only — a single 3pt radius),
 * where androidx rounds all four. The secondary set's `container.shadow-color`
 * stays unpublished: a level-0 tab draws no shadow. Neither set has disabled
 * rows (the projection lives in ./index.tsx).
 *
 * Override paths:
 *
 *   PrimaryNavigationTab (`comp.primaryNavigationTab.*`)
 *   md.comp.primaryNavigationTab.container.{color,shape,height,elevation}
 *   md.comp.primaryNavigationTab.withIconAndLabelText.container.height
 *   md.comp.primaryNavigationTab.withLabelText.labelText.{font,size,lineHeight,tracking,weight,type}
 *   md.comp.primaryNavigationTab.withLabelText.<active|inactive>.labelText.color
 *   md.comp.primaryNavigationTab.withLabelText.<active|inactive>.<hover|focus|pressed>.labelText.color
 *   md.comp.primaryNavigationTab.withIcon.icon.size
 *   md.comp.primaryNavigationTab.withIcon.<active|inactive>.icon.color
 *   md.comp.primaryNavigationTab.withIcon.<active|inactive>.<hover|focus|pressed>.icon.color
 *   md.comp.primaryNavigationTab.activeIndicator.{color,height,shape}
 *   md.comp.primaryNavigationTab.<active|inactive>.<hover|focus|pressed>.stateLayer.{color,opacity}
 *   md.comp.primaryNavigationTab.focus.indicator.{color,thickness,outline.offset}
 *
 *   SecondaryNavigationTab (`comp.secondaryNavigationTab.*`)
 *   md.comp.secondaryNavigationTab.container.{color,shape,height,elevation}
 *   md.comp.secondaryNavigationTab.labelText.{font,size,lineHeight,tracking,weight,type}
 *   md.comp.secondaryNavigationTab.<active|inactive>.labelText.color
 *   md.comp.secondaryNavigationTab.withIcon.icon.size
 *   md.comp.secondaryNavigationTab.withIcon.<active|inactive>.icon.color
 *   md.comp.secondaryNavigationTab.withIcon.<hover|focus|pressed>.icon.color
 *   md.comp.secondaryNavigationTab.activeIndicator.{color,height}
 *   md.comp.secondaryNavigationTab.<hover|focus|pressed>.labelText.color
 *   md.comp.secondaryNavigationTab.<hover|focus|pressed>.stateLayer.{color,opacity}
 *   md.comp.secondaryNavigationTab.focus.indicator.{color,thickness,outline.offset}
 */

import type { TextStyle } from 'nsh'

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, componentNode, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/**
 * The hub's two navigation-tab namespaces, camelCased the same way
 * `iconButton` / `outlinedSegmentedButton` are. The registration key IS the
 * override address: `md.comp.primaryNavigationTab.*` /
 * `md.comp.secondaryNavigationTab.*`.
 */
export const TABS_TOKEN_NAMES = {
  primary: 'primaryNavigationTab',
  secondary: 'secondaryNavigationTab',
} as const

/**
 * The hub's five TYPOGRAPHY columns plus the derived aggregate they define
 * (`label-text.type` = font + weight + size + tracking + line-height).
 */
export interface NavigationTabLabelTextContract {
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/**
 * The hub's `focus.indicator.*` rows. `null` thickness/offset = the pinned
 * sys rows publish no value; the renderer then draws the specs 3dp / −3dp
 * ring (`FOCUS_RING_*` in ./index.tsx). A theme that assigns either value
 * replaces that fallback.
 */
export interface NavigationTabFocusIndicatorContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/**
 * One selection state's label-text rows (primary nests them under
 * `withLabelText.<state>`; every interaction row repeats its own leaf).
 */
export interface NavigationTabLabelStateContract {
  readonly labelText: { readonly color: StaticColor }
  readonly hover: { readonly labelText: { readonly color: StaticColor } }
  readonly focus: { readonly labelText: { readonly color: StaticColor } }
  readonly pressed: { readonly labelText: { readonly color: StaticColor } }
}

/**
 * One selection state's icon rows (primary nests them under
 * `withIcon.<state>`).
 */
export interface NavigationTabIconStateContract {
  readonly icon: { readonly color: StaticColor }
  readonly hover: { readonly icon: { readonly color: StaticColor } }
  readonly focus: { readonly icon: { readonly color: StaticColor } }
  readonly pressed: { readonly icon: { readonly color: StaticColor } }
}

/** One interaction row's state layer: color and the sys opacity row. */
export interface NavigationTabStateLayerContract {
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * The `md.comp.primaryNavigationTab.*` token set — the PRIMARY tabs' PUBLIC
 * value contract, the single source for the component read, the resolver
 * tree, the app's `md.comp.primaryNavigationTab.*` and its overrides.
 */
export interface PrimaryNavigationTabTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly shape: number
    readonly height: number
    readonly elevation: ElevationRow
  }
  readonly withIconAndLabelText: { readonly container: { readonly height: number } }
  readonly withLabelText: {
    readonly labelText: NavigationTabLabelTextContract
    readonly active: NavigationTabLabelStateContract
    readonly inactive: NavigationTabLabelStateContract
  }
  readonly withIcon: {
    readonly icon: { readonly size: number }
    readonly active: NavigationTabIconStateContract
    readonly inactive: NavigationTabIconStateContract
  }
  readonly activeIndicator: {
    readonly color: AnimatedColor
    readonly height: number
    /** The hub's per-corner "3, 3, 0, 0" as one top-corner radius (pt). */
    readonly shape: number
  }
  /** `active.<hover|focus|pressed>.state-layer.*` — the selected tab. */
  readonly active: {
    readonly hover: NavigationTabStateLayerContract
    readonly focus: NavigationTabStateLayerContract
    readonly pressed: NavigationTabStateLayerContract
  }
  /** `inactive.<hover|focus|pressed>.state-layer.*` — the unselected tab. */
  readonly inactive: {
    readonly hover: NavigationTabStateLayerContract
    readonly focus: NavigationTabStateLayerContract
    readonly pressed: NavigationTabStateLayerContract
  }
  readonly focus: { readonly indicator: NavigationTabFocusIndicatorContract }
}

/**
 * The `md.comp.secondaryNavigationTab.*` token set. The set has no
 * `with-label-text` prefix, no indicator shape row and one interaction row set
 * for both selection states.
 */
export interface SecondaryNavigationTabTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly shape: number
    readonly height: number
    readonly elevation: ElevationRow
  }
  readonly labelText: NavigationTabLabelTextContract
  readonly active: { readonly labelText: { readonly color: StaticColor } }
  readonly inactive: { readonly labelText: { readonly color: StaticColor } }
  readonly withIcon: {
    readonly icon: { readonly size: number }
    readonly active: { readonly icon: { readonly color: StaticColor } }
    readonly inactive: { readonly icon: { readonly color: StaticColor } }
    readonly hover: { readonly icon: { readonly color: StaticColor } }
    readonly focus: { readonly icon: { readonly color: StaticColor } }
    readonly pressed: { readonly icon: { readonly color: StaticColor } }
  }
  /** The hub's secondary set publishes NO active-indicator shape row. */
  readonly activeIndicator: { readonly color: AnimatedColor, readonly height: number }
  readonly hover: {
    readonly labelText: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  }
  readonly focus: {
    readonly labelText: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    readonly indicator: NavigationTabFocusIndicatorContract
  }
  readonly pressed: {
    readonly labelText: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  }
}

/**
 * Both definitions under one handle (the two override addresses stay
 * separate; see `TABS_TOKEN_NAMES`).
 */
export interface TabsTokenContract {
  readonly primary: PrimaryNavigationTabTokenContract
  readonly secondary: SecondaryNavigationTabTokenContract
}

/**
 * The label-text columns as token DEFAULTS (references), read from the sys
 * typescale row (the hub's `md.sys.typescale.title-small.*`).
 */
function labelColumns(
  role: TypeRole,
): ComponentDefaults<Omit<NavigationTabLabelTextContract, 'type'>> {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, role).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, role).weight,
  }
}

/** The five columns of one label-text row (both hub sets use title-small). */
const TITLE_SMALL: TypeRole = 'titleSmall'

/**
 * One interaction row's state layer: the hub's color row plus the sys
 * `state.<kind>.state-layer-opacity` row.
 */
function stateLayer(
  kind: 'hover' | 'focus' | 'pressed',
  role: RoleName,
): ComponentDefaults<NavigationTabStateLayerContract> {
  return {
    stateLayer: {
      color: colorRef(role),
      opacity: md => md.sys.state[kind].stateLayerOpacity,
    },
  }
}

/** The hub's `focus.indicator.*` rows (color + the two sys null rows). */
function focusIndicator(): ComponentDefaults<NavigationTabFocusIndicatorContract> {
  return {
    color: colorRef('secondary'),
    // The pinned snapshots publish no numeric values: the sys rows stay
    // addressable null defaults (a theme may assign them). The renderer
    // falls back to specs.md 3dp / −3dp while they are null. The hub's tabs
    // rows name `focus-indicator.inner-offset`; the vendored sys tree models
    // `focusIndicator.outerOffset` (the only published address) — recorded.
    thickness: md => md.sys.state.focusIndicator.thickness,
    outline: {
      offset: md => md.sys.state.focusIndicator.outerOffset,
    },
  }
}

/**
 * Primary: one selection state's label rows (rest + the three interaction
 * rows). The active set repeats primary in every state; the inactive set
 * darkens to on-surface.
 */
function labelStates(
  rest: RoleName,
  interacted: RoleName,
): ComponentDefaults<NavigationTabLabelStateContract> {
  return {
    labelText: {
      color: colorRef(rest),
    },
    hover: {
      labelText: {
        color: colorRef(interacted),
      },
    },
    focus: {
      labelText: {
        color: colorRef(interacted),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(interacted),
      },
    },
  }
}

/** Primary: one selection state's icon rows (same rows as the label set). */
function iconStates(
  rest: RoleName,
  interacted: RoleName,
): ComponentDefaults<NavigationTabIconStateContract> {
  return {
    icon: {
      color: colorRef(rest),
    },
    hover: {
      icon: {
        color: colorRef(interacted),
      },
    },
    focus: {
      icon: {
        color: colorRef(interacted),
      },
    },
    pressed: {
      icon: {
        color: colorRef(interacted),
      },
    },
  }
}

/**
 * The container row both sets share: surface / corner none / 48dp /
 * level0 (androidx agrees on all four).
 */
function containerRow(): ComponentDefaults<PrimaryNavigationTabTokenContract['container']> {
  return {
    color: colorRef('surface'),
    shape: md => md.sys.shape.corner.none,
    height: 48,
    elevation: md => md.sys.elevation.level0,
  }
}

/** `md.comp.primaryNavigationTab.*` — the PRIMARY tabs' token definitions. */
export const PRIMARY_NAVIGATION_TAB_TOKENS: ComponentDefaults<PrimaryNavigationTabTokenContract>
  = {
    container: containerRow(),
    // `with-icon-and-label-text.container.height`.
    withIconAndLabelText: {
      container: { height: 64 },
    },
    withLabelText: {
      labelText: {
        ...labelColumns(TITLE_SMALL),
        // The hub's TYPOGRAPHY row composed from EXACTLY its five columns.
        type: derive((md, comp) =>
          textStyleFromColumns(typeStyleFrom(md, TITLE_SMALL), componentNode<TypeColumnNodes>(comp, 'withLabelText', 'labelText'))),
      },
      // The active rows keep primary in every interaction state; the inactive
      // rows darken to on-surface under hover/focus/pressed.
      active: labelStates('primary', 'primary'),
      inactive: labelStates('onSurfaceVariant', 'onSurface'),
    },
    withIcon: {
      icon: { size: 24 },
      active: iconStates('primary', 'primary'),
      inactive: iconStates('onSurfaceVariant', 'onSurface'),
    },
    activeIndicator: {
      color: colorRef('primary'),
      height: 3,
      // §Measurements "3, 3, 0, 0" — applied to the top corners only.
      shape: 3,
    },
    active: {
      hover: stateLayer('hover', 'primary'),
      focus: stateLayer('focus', 'primary'),
      pressed: stateLayer('pressed', 'primary'),
    },
    inactive: {
      hover: stateLayer('hover', 'onSurface'),
      focus: stateLayer('focus', 'onSurface'),
      // The hub's swapped pressed pair: inactive PRESSED is primary too.
      pressed: stateLayer('pressed', 'primary'),
    },
    focus: {
      indicator: focusIndicator(),
    },
  }

/** `md.comp.secondaryNavigationTab.*` — the SECONDARY tabs' token definitions. */
export const SECONDARY_NAVIGATION_TAB_TOKENS: ComponentDefaults<SecondaryNavigationTabTokenContract>
  = {
    container: containerRow(),
    labelText: {
      ...labelColumns(TITLE_SMALL),
      type: derive((md, comp) =>
        textStyleFromColumns(typeStyleFrom(md, TITLE_SMALL), componentNode<TypeColumnNodes>(comp, 'labelText'))),
    },
    // The secondary set has NO with-label-text prefix: the selection rows sit
    // directly under the namespace.
    active: {
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    inactive: {
      labelText: {
        color: colorRef('onSurfaceVariant'),
      },
    },
    withIcon: {
      icon: { size: 24 },
      active: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
      inactive: {
        icon: {
          color: colorRef('onSurfaceVariant'),
        },
      },
      // One interaction row set covers BOTH selection states.
      hover: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
      focus: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
      pressed: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
    },
    // No active-indicator shape row exists in the secondary set.
    activeIndicator: {
      color: colorRef('primary'),
      height: 2,
    },
    hover: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateLayer('hover', 'onSurface'),
    },
    focus: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateLayer('focus', 'onSurface'),
      indicator: focusIndicator(),
    },
    pressed: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateLayer('pressed', 'onSurface'),
    },
  }

/**
 * Both definitions under one handle — the two registration names stay the
 * override addresses (`TABS_TOKEN_NAMES`).
 */
export const TABS_TOKENS = {
  primary: PRIMARY_NAVIGATION_TAB_TOKENS,
  secondary: SECONDARY_NAVIGATION_TAB_TOKENS,
} as const
