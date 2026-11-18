/**
 * The BASELINE navigation bar's tokens: the hub's legacy `md.comp.navigation-bar`
 * set (80dp container, 64×32 active indicator, vertical items, its own focus
 * indicator), namespace `comp.navigationBar`. `variant="baseline"` only — the
 * family's default is the Expressive bar in ./tokens.ts.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/specs.md
 *   §Baseline navigation bar (the 52-token `md.comp.navigation-bar` table)
 * - .agents/skills/material-3/references/androidx-material3/NavigationBar.kt
 *   (the baseline composable, its paddings and `defaultNavigationBarItemColors`)
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar, NavigationBarVerticalItem}Tokens.kt
 *
 * NOTE: androidx's baseline composable reuses the Expressive tokens (56dp
 * indicator, level0); the published baseline table says 64dp, level2 and
 * on-surface active labels, so this set follows the table.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow, TokenNode } from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import {
  colorRef,
  columnsAt,
  componentNode,
  typescaleColumns,
} from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** The hub's `md.comp.navigation-bar` camelCased: the `comp.navigationBar` key and override address. */
export const NAVIGATION_BAR_BASELINE_TOKEN_NAME = 'navigationBar'

/** A label typography row: the hub's five columns plus the derived `type`. */
export interface NavigationBarBaselineLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above (the rest weight). */
  readonly type: TextStyle
}

export interface NavigationBarBaselineFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number
  /** `md.sys.state.focus-indicator.inner-offset` = -3dp (drawn inset). */
  readonly outlineOffset: number
}

export interface NavigationBarBaselineInteractionTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

/** `md.comp.navigationBar.*` — the BASELINE bar's value contract. */
export interface NavigationBarBaselineTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly height: number
    readonly shape: CornerToken
  }
  readonly focus: {
    readonly indicator: NavigationBarBaselineFocusIndicatorTokenContract
    readonly stateLayer: { readonly opacity: number }
  }
  readonly hover: { readonly stateLayer: { readonly opacity: number } }
  readonly pressed: { readonly stateLayer: { readonly opacity: number } }
  readonly labelText: NavigationBarBaselineLabelTextTokenContract
  readonly active: {
    readonly labelText: {
      readonly color: AnimatedColor
      /** `md.sys.typescale.label-medium.weight.prominent` (700). */
      readonly weight: NonNullable<TextStyle['fontWeight']>
      /** DERIVED: the label-medium columns with the active weight above. */
      readonly type: TextStyle
    }
    readonly icon: { readonly color: StaticColor }
    readonly hover: NavigationBarBaselineInteractionTokenContract
    readonly focus: NavigationBarBaselineInteractionTokenContract
    readonly pressed: NavigationBarBaselineInteractionTokenContract
  }
  readonly inactive: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly icon: { readonly color: StaticColor }
    readonly hover: NavigationBarBaselineInteractionTokenContract
    readonly focus: NavigationBarBaselineInteractionTokenContract
    readonly pressed: NavigationBarBaselineInteractionTokenContract
  }
  readonly activeIndicator: {
    readonly color: AnimatedColor
    readonly height: number
    readonly width: number
    readonly shape: CornerToken | 'full'
    /** androidx `NavigationBarIndicatorToLabelPadding` (no hub row). */
    readonly iconLabelSpace: number
  }
  readonly icon: { readonly size: number }
  /** androidx `NavigationBarItemHorizontalPadding` (no hub row). */
  readonly betweenSpace: number
  /** NOTE: the baseline table has no disabled rows; androidx dims the inactive pair to 0.38. */
  readonly disabled: {
    readonly icon: { readonly color: StaticColor }
    readonly labelText: { readonly color: StaticColor }
  }
}

const BASELINE_LABEL_COLUMNS = columnsAt('labelText')

/** The sys state-layer row name for a baseline interaction row. */
const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

type ColorReference = (md: BaseTheme) => TokenNode<StaticColor>

function staticColor(role: RoleName): ColorReference {
  return colorRef(role)
}

function stateOpacity(state: keyof typeof STATE_KEY): (md: BaseTheme) => TokenNode<number> {
  return md => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

/** `md.comp.navigationBar.*` — the baseline bar's token definitions, checked against the contract. */
export const NAVIGATION_BAR_BASELINE_TOKENS: ComponentDefaults<NavigationBarBaselineTokenContract> = {
  container: {
    color: colorRef('surfaceContainer'),
    elevation: md => md.sys.elevation.level2,
    height: 80,
    shape: 'none',
  },
  focus: {
    // NOTE: the hub publishes the resolved 3dp / -3dp values (the sys `focusIndicator`
    // rows are null), so they are literals.
    indicator: {
      color: staticColor('secondary'),
      thickness: 3,
      outlineOffset: -3,
    },
    stateLayer: {
      opacity: stateOpacity('focus'),
    },
  },
  hover: {
    stateLayer: {
      opacity: stateOpacity('hover'),
    },
  },
  pressed: {
    stateLayer: {
      opacity: stateOpacity('pressed'),
    },
  },
  labelText: typescaleColumns('labelMedium', BASELINE_LABEL_COLUMNS),
  // The active label is on-surface at weight 700; every state layer is on-surface.
  active: {
    labelText: {
      color: colorRef('onSurface'),
      weight: 700,
      type: derive((md, comp) => ({
        ...textStyleFromColumns(typeStyleFrom(md, 'labelMedium'), BASELINE_LABEL_COLUMNS(comp)),
        fontWeight: componentNode<TokenNode<NonNullable<TextStyle['fontWeight']>>>(
          comp,
          'active',
          'labelText',
          'weight',
        )(),
      })),
    },
    icon: {
      color: staticColor('onSecondaryContainer'),
    },
    hover: {
      stateLayer: {
        color: staticColor('onSurface'),
      },
    },
    focus: {
      stateLayer: {
        color: staticColor('onSurface'),
      },
    },
    pressed: {
      stateLayer: {
        color: staticColor('onSurface'),
      },
    },
  },
  inactive: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    icon: {
      color: staticColor('onSurfaceVariant'),
    },
    hover: {
      stateLayer: {
        color: staticColor('onSurface'),
      },
    },
    focus: {
      stateLayer: {
        color: staticColor('onSurface'),
      },
    },
    pressed: {
      stateLayer: {
        color: staticColor('onSurface'),
      },
    },
  },
  activeIndicator: {
    color: colorRef('secondaryContainer'),
    height: 32,
    width: 64,
    shape: 'full',
    // androidx NavigationBarIndicatorToLabelPadding = 4dp (NavigationBar.kt:738).
    iconLabelSpace: 4,
  },
  icon: { size: 24 },
  // androidx NavigationBarItemHorizontalPadding = 8dp (NavigationBar.kt:735).
  betweenSpace: 8,
  disabled: {
    // androidx: the inactive pair at DisabledAlpha (NavigationBar.kt:369-376).
    icon: {
      color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
    },
    labelText: {
      color: derive(md => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
    },
  },
}
