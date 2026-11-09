/**
 * The BASELINE navigation bar's component tokens: the hub's legacy
 * `md.comp.navigation-bar` set (80dp container, 32×64 active indicator,
 * vertical items, its own focus indicator), namespace `comp.navigationBar`.
 *
 * The family's default is the Expressive flexible bar (`md.comp.nav-bar`,
 * ./tokens.ts); this set backs `variant="baseline"` only. It lives in its own
 * module so the family's public token surface (`./tokens.ts`) stays the
 * expressive one — a caller overrides the baseline set under
 * `md.comp.navigationBar.*` like any other component namespace.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   specs.md §Baseline navigation bar (the 52-token `md.comp.navigation-bar`
 *   table): container 80dp / level2 / surface-container / corner-none; active
 *   indicator 64×32 / secondary-container; label-text label-medium (500) with
 *   `active.label-text.weight` 700; active label on-surface, inactive
 *   on-surface-variant; active icon on-secondary-container; the state layers
 *   on-surface at the sys hover/focus/pressed opacities; focus.indicator
 *   secondary / 3dp / inner-offset -3dp.
 * - .agents/skills/material-3/references/androidx-material3/NavigationBar.kt
 *   (the baseline composable: `NavigationBarHeight` = TallContainerHeight
 *   80dp :731-732, vertical items, `NavigationBarIndicatorToLabelPadding` 4dp
 *   :737-738, `NavigationBarItemHorizontalPadding` 8dp :734-735, and
 *   `defaultNavigationBarItemColors` :360-380 — selection colors + the
 *   inactive pair at DisabledAlpha).
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar, NavigationBarVerticalItem}Tokens.kt.
 *
 * Pinned-source divergences (recorded, not silently chosen): the androidx
 * baseline composable reuses the Expressive color tokens and the 56dp
 * `NavigationBarVerticalItemTokens.ActiveIndicatorWidth` (:254, :746-750) and
 * defaults to `ElevationTokens.Level0` (:311-313), while the baseline hub
 * table publishes on-surface active labels, 64dp and level2. This set follows
 * the PUBLISHED baseline table (the variant's reason to exist); the
 * per-interaction icon/label color rows are not shipped because the pinned
 * baseline paints selection colors only (:163-177, styledIcon/styledLabel) and
 * treats interaction with the state layer — see the family's report.
 *
 * Override paths (hub row names, camelCased; the `androidx` rows are marked):
 *
 *   container.{color,elevation,height,shape}
 *   focus.indicator.{color,thickness,outlineOffset}
 *   focus.stateLayer.opacity / hover.stateLayer.opacity / pressed.stateLayer.opacity
 *   labelText.{font,size,lineHeight,tracking,weight,type}
 *   active.labelText.{color,weight,type}
 *   active.icon.color
 *   active.{hover,focus,pressed}.stateLayer.color
 *   inactive.labelText.color
 *   inactive.icon.color
 *   inactive.{hover,focus,pressed}.stateLayer.color
 *   activeIndicator.{color,height,width,shape}
 *   activeIndicator.iconLabelSpace   (androidx: NavigationBar.kt:738)
 *   icon.size
 *   betweenSpace                     (androidx: NavigationBar.kt:735)
 *   disabled.{icon,labelText}.color  (androidx: the inactive pair at 0.38)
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

/**
 * The hub's baseline namespace `md.comp.navigation-bar`, camelCased. The
 * registration key IS the override address: `md.comp.navigationBar.*`.
 */
export const NAVIGATION_BAR_BASELINE_TOKEN_NAME = 'navigationBar'

/** The hub's label-medium row: its five columns plus the derived `type`. */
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

/** The baseline set's `focus.indicator.*` rows. */
export interface NavigationBarBaselineFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number
  /** `md.sys.state.focus-indicator.inner-offset` = -3dp (drawn inset). */
  readonly outlineOffset: number
}

/** One selection state's interaction color rows (the state-layer color). */
export interface NavigationBarBaselineInteractionTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

/** `md.comp.navigationBar.*` — the BASELINE bar's value contract. */
export interface NavigationBarBaselineTokenContract {
  readonly container: {
    /** Static: the item hover/focus layers `blend` INTO this fill. */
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
      /**
       * `md.comp.navigation-bar.active.label-text.weight` =
       * `md.sys.typescale.label-medium.weight.prominent` (700).
       */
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
  /**
   * ANDROIDX EXTENSION: the baseline hub table has no disabled rows; the
   * androidx pair is the inactive icon/label at `DisabledAlpha` (0.38).
   */
  readonly disabled: {
    readonly icon: { readonly color: StaticColor }
    readonly labelText: { readonly color: StaticColor }
  }
}

const BASELINE_LABEL_COLUMNS = columnsAt('labelText')

/** The sys state-layer row name for a baseline interaction row. */
const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/** A reference to one static color role (the contract's node form). */
type ColorReference = (md: BaseTheme) => TokenNode<StaticColor>

/** The colorRef helper, narrowed to the contract's static channel. */
function staticColor(role: RoleName): ColorReference {
  return colorRef(role)
}

/** One interaction row's opacity, from its own sys state row. */
function stateOpacity(state: keyof typeof STATE_KEY): (md: BaseTheme) => TokenNode<number> {
  return md => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

/**
 * `md.comp.navigationBar.*` — the BASELINE bar's token definitions, checked
 * against the contract above.
 */
export const NAVIGATION_BAR_BASELINE_TOKENS: ComponentDefaults<NavigationBarBaselineTokenContract> = {
  // md.comp.navigation-bar.container.{color,elevation,height,shape}
  container: {
    color: colorRef('surfaceContainer'),
    elevation: md => md.sys.elevation.level2,
    height: 80,
    shape: 'none',
  },
  focus: {
    // md.comp.navigation-bar.focus.indicator.{color,thickness,outline.offset}
    // The hub publishes the resolved 3dp / -3dp values (the sys
    // `focusIndicator` rows are null in this theme), so they are literals.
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
  // md.comp.navigation-bar.label-text.* (label-medium, weight 500)
  labelText: typescaleColumns('labelMedium', BASELINE_LABEL_COLUMNS),
  // md.comp.navigation-bar.active.* — on-surface label (700), the active
  // icon on-secondary-container; every state-layer color is on-surface.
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
  // md.comp.navigation-bar.inactive.* — on-surface-variant content.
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
  // md.comp.navigation-bar.active-indicator.* — 64×32 secondary-container.
  activeIndicator: {
    color: colorRef('secondaryContainer'),
    height: 32,
    width: 64,
    shape: 'full',
    // androidx NavigationBarIndicatorToLabelPadding = 4dp (NavigationBar.kt:738).
    iconLabelSpace: 4,
  },
  // md.comp.navigation-bar.icon.size = 24dp.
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
