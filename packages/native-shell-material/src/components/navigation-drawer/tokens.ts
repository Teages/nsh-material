/**
 * The Navigation drawer's component tokens (`comp.navigationDrawer.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 *
 * Override paths:
 *
 *   comp.navigationDrawer.container.{width,height,shapeEnd}
 *   comp.navigationDrawer.standard.container.{color,elevation}
 *   comp.navigationDrawer.modal.container.{color,elevation}
 *   comp.navigationDrawer.activeIndicator.{width,height,shape,color}
 *   comp.navigationDrawer.icon.size
 *   comp.navigationDrawer.labelText.{font,size,lineHeight,tracking,weight,type}
 *   comp.navigationDrawer.headline.{font,size,lineHeight,tracking,weight,type,color}
 *   comp.navigationDrawer.<active|inactive>.<hover|focus|pressed>…
 *   comp.navigationDrawer.scrim.color          (androidx extension)
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

/**
 * The hub's namespace `md.comp.navigation-drawer`, camelCased. The
 * registration key IS the override address:
 * `md.comp.navigationDrawer.*`.
 */
export const NAVIGATION_DRAWER_TOKEN_NAME = 'navigationDrawer'

/**
 * One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text.
 */
export interface NavigationDrawerLabelTextTokenContract {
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
 * The hub's set-root interaction-state opacity row
 * (`<state>.state-layer.opacity`): printed ONCE for both selection states.
 */
export interface NavigationDrawerStateLayerTokenContract {
  readonly stateLayer: {
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number
  }
}

/**
 * One interaction row's state-layer color (`<selection>.<state>
 * .state-layer.color`). Static: the hover/focus `blend`/`withAlpha` inputs
 * and the pressed ripple ink.
 */
export interface NavigationDrawerStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

/**
 * One interaction row of one selection state: its state layer PLUS the
 * hub's content-darkening rows (`<state>.{icon,label-text}.color`). The
 * content rows are live leaves the item consumes by tracking its own
 * hover/focus/press state (the RichTooltip action precedent), not deprecated
 * baseline rows.
 */
export interface NavigationDrawerInteractionRowTokenContract
  extends NavigationDrawerStateLayerColorTokenContract {
  /** Static: the Icon paint for this interaction state. */
  readonly icon: { readonly color: StaticColor }
  /** Animatable: the Text `color` for this interaction state. */
  readonly labelText: { readonly color: AnimatedColor }
}

/**
 * The three interaction rows of one selection state (colors — the
 * opacities live at the set-root rows above).
 */
export interface NavigationDrawerInteractionTokenContract {
  readonly hover: NavigationDrawerInteractionRowTokenContract
  readonly focus: NavigationDrawerInteractionRowTokenContract
  readonly pressed: NavigationDrawerInteractionRowTokenContract
}

/** One sheet surface: its fill row and its published elevation row. */
export interface NavigationDrawerContainerSetTokenContract {
  readonly color: AnimatedColor
  readonly elevation: ElevationRow
}

/**
 * The hub's `focus.indicator.*` ring. `null` thickness/offset = the
 * unpublished sys rows; the renderer then draws the specs.md 3dp / −3dp
 * ring. A theme assignment is consumed.
 */
export interface NavigationDrawerFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly offset: number | null
}

/**
 * `md.comp.navigationDrawer.*` — the navigation drawer's PUBLIC value
 * contract, declared BEFORE the defaults.
 */
export interface NavigationDrawerTokenContract {
  readonly container: {
    readonly width: number
    /** The hub's `container.height` LENGTH row ("100 percent"). */
    readonly height: string
    /**
     * The hub's `container.shape` = `md.sys.shape.corner.large.end`: the sys
     * `large` corner (16) applied to the END corners.
     */
    readonly shape: CornerToken
  }
  readonly standard: { readonly container: NavigationDrawerContainerSetTokenContract }
  readonly modal: { readonly container: NavigationDrawerContainerSetTokenContract }
  readonly icon: { readonly size: number }
  readonly activeIndicator: {
    /**
     * Static: the selected pill's `backgroundColor` and the unselected
     * state's `withAlpha(…, 0)` composite.
     */
    readonly color: StaticColor
    readonly height: number
    readonly width: number
    /**
     * `corner.full` is container-relative, so the pill's shape row is the
     * `CornerToken | "full"` union `cornerRadius` resolves.
     */
    readonly shape: CornerToken | 'full'
  }
  /** The hub's `label-text.*` TYPOGRAPHY row (label-large). */
  readonly labelText: NavigationDrawerLabelTextTokenContract
  readonly active: {
    readonly labelText: {
      readonly color: AnimatedColor
      /**
       * The hub's `active.label-text.weight` = `label-large.weight
       * .prominent`.
       */
      readonly weight: NonNullable<TextStyle['fontWeight']>
    }
    /** Static: the Icon paint. */
    readonly icon: { readonly color: StaticColor }
  } & NavigationDrawerInteractionTokenContract
  readonly inactive: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly icon: { readonly color: StaticColor }
  } & NavigationDrawerInteractionTokenContract
  /**
   * The set-root opacity rows (one per interaction state, both selections
   * read them).
   */
  readonly hover: NavigationDrawerStateLayerTokenContract
  readonly focus: NavigationDrawerStateLayerTokenContract & {
    readonly indicator: NavigationDrawerFocusIndicatorTokenContract
  }
  readonly pressed: NavigationDrawerStateLayerTokenContract
  /**
   * The hub's `headline.*` rows: the title-small TYPOGRAPHY row plus its
   * color.
   */
  readonly headline: NavigationDrawerLabelTextTokenContract & {
    readonly color: AnimatedColor
  }
  /**
   * ANDROIDX EXTENSION: the hub's scrim rows are deprecated (see the
   * header); androidx `ScrimDefaults` — `md.sys.color.scrim` @ 0.32.
   */
  readonly scrim: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * The hub's state-row name for a sys interaction row
 * (`hover`→`hover`, `focus`→`focus`, `pressed`→`pressed`).
 */
const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/** One set-root opacity row (`<state>.state-layer.opacity`). */
function stateOpacity(state: keyof typeof STATE_KEY) {
  return {
    stateLayer: {
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

const LABEL_COLUMNS = columnsAt('labelText')
const HEADLINE_COLUMNS = columnsAt('headline')

/** `md.comp.navigation-drawer.label-text.font = label-large`. */
const LABEL_ROLE: TypeRole = 'labelLarge'
/** `md.comp.navigation-drawer.headline.font = title-small`. */
const HEADLINE_ROLE: TypeRole = 'titleSmall'

/**
 * `md.comp.navigation-drawer.active.label-text.weight` =
 * `md.sys.typescale.label-large.weight.prominent`. The "prominent" emphasis
 * lives in the sys EMPHASIZED set (`sys.typescale.emphasized.labelLarge.weight` =
 * 700); the vendored `md.sys.typescale` namespace publishes the BASELINE
 * columns only (500), so the published emphasis value is written here.
 */
const ACTIVE_LABEL_WEIGHT = 700 as NonNullable<TextStyle['fontWeight']>

/**
 * `md.comp.navigationDrawer.*` — the navigation drawer's token definitions,
 * checked against the contract above.
 */
export const NAVIGATION_DRAWER_TOKENS: ComponentDefaults<NavigationDrawerTokenContract> = {
  // md.comp.navigation-drawer.container.* — the measurements table: container
  // 360dp wide, 100% high, "0,16,16,0dp" corner radii (the END corners only).
  container: {
    width: 360,
    height: '100%',
    shape: 'large',
  },
  // md.comp.navigation-drawer.standard.container.*
  standard: {
    container: {
      // md.sys.color.surface (androidx StandardContainerColor agrees).
      color: colorRef('surface'),
      // md.sys.elevation.level0.
      elevation: md => md.sys.elevation.level0,
    },
  },
  // md.comp.navigation-drawer.modal.container.*
  modal: {
    container: {
      // md.sys.color.surface-container-low (androidx ModalContainerColor).
      color: colorRef('surfaceContainerLow'),
      // md.sys.elevation.level1 (the hub row; androidx's modal drawer is Level0).
      elevation: md => md.sys.elevation.level1,
    },
  },
  // md.comp.navigation-drawer.icon.size = 24dp (androidx IconSize agrees).
  icon: { size: 24 },
  // md.comp.navigation-drawer.active-indicator.*
  activeIndicator: {
    // STATIC: the row's own backgroundColor, and the unselected state's
    // `withAlpha(…, 0)` composite (one pill row, its fill carries selection).
    color: colorRef('secondaryContainer'),
    // 56dp = the item row's minHeight (androidx ActiveIndicatorHeight).
    height: 56,
    // 336dp = 360 − 2×12 inset; the renderer DERIVES the 12dp item inset from
    // this row and the container width, so an override stays live.
    width: 336,
    // md.sys.shape.corner.full → 28 at the 56dp pill.
    shape: 'full',
  },
  // md.comp.navigation-drawer.label-text.* = md.sys.typescale.label-large.
  labelText: typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
  // md.comp.navigation-drawer.active.*
  active: {
    labelText: {
      // md.sys.color.on-secondary-container (androidx ActiveLabelTextColor).
      color: colorRef('onSecondaryContainer'),
      // md.comp.navigation-drawer.active.label-text.weight =
      // label-large.weight.prominent.
      weight: ACTIVE_LABEL_WEIGHT,
    },
    // STATIC: the Icon paint (androidx ActiveIconColor).
    icon: {
      color: colorRef('onSecondaryContainer'),
    },
    // md.comp.navigation-drawer.active.<state>.* — both selection states
    // layer on-secondary-container, and the active content rows keep the
    // active content color (no darkening).
    hover: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    focus: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    pressed: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
    },
  },
  // md.comp.navigation-drawer.inactive.*
  inactive: {
    // md.sys.color.on-surface-variant (androidx Inactive*Color).
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    icon: {
      color: colorRef('onSurfaceVariant'),
    },
    // The drawer's OWN rows darken the layer to on-surface, and the
    // inactive content rows darken the icon/label to on-surface too.
    hover: {
      stateLayer: {
        color: colorRef('onSurface'),
      },
      icon: {
        color: colorRef('onSurface'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    focus: {
      stateLayer: {
        color: colorRef('onSurface'),
      },
      icon: {
        color: colorRef('onSurface'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    // …while the ruled PRESSED state layer is on-secondary-container (the
    // hub table as written); its CONTENT rows stay on-surface.
    pressed: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSurface'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
    },
  },
  // md.comp.navigation-drawer.<state>.state-layer.opacity — printed ONCE per
  // interaction state, read by BOTH selection states.
  hover: stateOpacity('hover'),
  focus: {
    ...stateOpacity('focus'),
    // md.comp.navigation-drawer.focus.indicator.* — `secondary`. The
    // thickness/offset rows reference the unpublished sys focus-indicator
    // values (null here); the renderer fills specs.md's 3dp / −3dp.
    indicator: {
      color: colorRef('secondary'),
      thickness: null,
      offset: null,
    },
  },
  pressed: stateOpacity('pressed'),
  // md.comp.navigation-drawer.headline.* — title-small, on-surface-variant.
  headline: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(HEADLINE_ROLE, HEADLINE_COLUMNS),
  },
  // ANDROIDX EXTENSION (the hub's own scrim rows are deprecated): androidx
  // ScrimDefaults — Scrim.kt ScrimTokens.ContainerColor / ContainerOpacity.
  scrim: {
    color: colorRef('scrim'),
    opacity: 0.32,
  },
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE. `null` thickness or
 * offset (the unpublished sys rows) returns no outline, and the renderer
 * paints the specs.md 3dp / −3dp ring instead. A theme assignment at either
 * row is consumed through this helper.
 */
export function drawerFocusIndicator(tokens: {
  focus: {
    indicator: {
      thickness: () => number | null
      offset: () => number | null
      color: () => StaticColor
    }
  }
}): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
