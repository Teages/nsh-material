/**
 * The navigation drawer's component tokens (`comp.navigationDrawer.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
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

/** The hub's `md.comp.navigation-drawer` camelCased: the `comp.navigationDrawer` key and address. */
export const NAVIGATION_DRAWER_TOKEN_NAME = 'navigationDrawer'

/** A hub TYPOGRAPHY row: its five columns plus the derived `type` aggregate. */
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

/** The set-root interaction-state opacity row, printed ONCE for both selection states. */
export interface NavigationDrawerStateLayerTokenContract {
  readonly stateLayer: {
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number
  }
}

/** One interaction row's state-layer color: the `blend`/`withAlpha` and ripple input. */
export interface NavigationDrawerStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

/**
 * One interaction row: its state layer plus the hub's content rows
 * (`<state>.{icon,label-text}.color`) — live leaves, not deprecated baseline rows.
 */
export interface NavigationDrawerInteractionRowTokenContract
  extends NavigationDrawerStateLayerColorTokenContract {
  /** Static: the Icon paint for this interaction state. */
  readonly icon: { readonly color: StaticColor }
  /** Animatable: the Text `color` for this interaction state. */
  readonly labelText: { readonly color: AnimatedColor }
}

/** The three interaction rows of one selection state (opacities live at the set root). */
export interface NavigationDrawerInteractionTokenContract {
  readonly hover: NavigationDrawerInteractionRowTokenContract
  readonly focus: NavigationDrawerInteractionRowTokenContract
  readonly pressed: NavigationDrawerInteractionRowTokenContract
}

export interface NavigationDrawerContainerSetTokenContract {
  readonly color: AnimatedColor
  readonly elevation: ElevationRow
}

/**
 * The hub's `focus.indicator.*` ring. `null` thickness/offset = the unpublished
 * sys rows, and the renderer falls back to the specs.md 3dp / −3dp ring.
 */
export interface NavigationDrawerFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly offset: number | null
}

/** `md.comp.navigationDrawer.*` — the navigation drawer's PUBLIC value contract. */
export interface NavigationDrawerTokenContract {
  readonly container: {
    readonly width: number
    /** The hub's `container.height` LENGTH row ("100 percent"). */
    readonly height: string
    /** The hub's `container.shape` = `corner.large.end`: the `large` corner on the END corners. */
    readonly shape: CornerToken
  }
  readonly standard: { readonly container: NavigationDrawerContainerSetTokenContract }
  readonly modal: { readonly container: NavigationDrawerContainerSetTokenContract }
  readonly icon: { readonly size: number }
  readonly activeIndicator: {
    readonly color: StaticColor
    readonly height: number
    readonly width: number
    /** `corner.full` is container-relative, so shape carries the `CornerToken | "full"` union. */
    readonly shape: CornerToken | 'full'
  }
  /** The hub's `label-text.*` TYPOGRAPHY row (label-large). */
  readonly labelText: NavigationDrawerLabelTextTokenContract
  readonly active: {
    readonly labelText: {
      readonly color: AnimatedColor
      /** The hub's `active.label-text.weight` = `label-large.weight.prominent`. */
      readonly weight: NonNullable<TextStyle['fontWeight']>
    }
    readonly icon: { readonly color: StaticColor }
  } & NavigationDrawerInteractionTokenContract
  readonly inactive: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly icon: { readonly color: StaticColor }
  } & NavigationDrawerInteractionTokenContract
  /** The set-root opacity rows (one per interaction state; both selections read them). */
  readonly hover: NavigationDrawerStateLayerTokenContract
  readonly focus: NavigationDrawerStateLayerTokenContract & {
    readonly indicator: NavigationDrawerFocusIndicatorTokenContract
  }
  readonly pressed: NavigationDrawerStateLayerTokenContract
  /** The hub's `headline.*` rows: the title-small TYPOGRAPHY row plus its color. */
  readonly headline: NavigationDrawerLabelTextTokenContract & {
    readonly color: AnimatedColor
  }
  /** NOTE: the hub's scrim rows are deprecated; androidx's ScrimDefaults is scrim @ 0.32. */
  readonly scrim: { readonly color: StaticColor, readonly opacity: number }
}

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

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
 * `label-large.weight.prominent` (700): the emphasis lives in the sys EMPHASIZED set,
 * while `md.sys.typescale` publishes the baseline columns only (500).
 */
const ACTIVE_LABEL_WEIGHT = 700 as NonNullable<TextStyle['fontWeight']>

/** `md.comp.navigationDrawer.*` — the drawer's token definitions, checked against the contract. */
export const NAVIGATION_DRAWER_TOKENS: ComponentDefaults<NavigationDrawerTokenContract> = {
  // The measurements table: 360dp wide, 100% high, "0,16,16,0dp" END radii.
  container: {
    width: 360,
    height: '100%',
    shape: 'large',
  },
  standard: {
    container: {
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
    },
  },
  modal: {
    container: {
      color: colorRef('surfaceContainerLow'),
      // The hub row; androidx's modal drawer is level0.
      elevation: md => md.sys.elevation.level1,
    },
  },
  icon: { size: 24 },
  activeIndicator: {
    color: colorRef('secondaryContainer'),
    // The item row's minHeight (androidx ActiveIndicatorHeight).
    height: 56,
    // 336 = 360 − 2×12: the renderer DERIVES the item inset from this row and the width.
    width: 336,
    shape: 'full',
  },
  labelText: typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
  active: {
    labelText: {
      color: colorRef('onSecondaryContainer'),
      weight: ACTIVE_LABEL_WEIGHT,
    },
    icon: {
      color: colorRef('onSecondaryContainer'),
    },
    // Both states layer on-secondary-container; the active content never darkens.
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
  inactive: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    icon: {
      color: colorRef('onSurfaceVariant'),
    },
    // The drawer's own rows darken both the layer and the content to on-surface.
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
    // …but the hub's pressed layer is on-secondary-container; its content stays on-surface.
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
  // The set-root opacities, printed once and read by BOTH selection states.
  hover: stateOpacity('hover'),
  focus: {
    ...stateOpacity('focus'),
    // The thickness/offset rows reference the unpublished sys values (null); the
    // renderer fills specs.md's 3dp / −3dp.
    indicator: {
      color: colorRef('secondary'),
      thickness: null,
      offset: null,
    },
  },
  pressed: stateOpacity('pressed'),
  headline: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(HEADLINE_ROLE, HEADLINE_COLUMNS),
  },
  // NOTE: the hub's scrim rows are deprecated; androidx ScrimTokens.ContainerOpacity.
  scrim: {
    color: colorRef('scrim'),
    opacity: 0.32,
  },
}

/** The `focus.indicator.*` ring as an nsh OUTLINE; a `null` row returns `{}` (the caller falls back). */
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
