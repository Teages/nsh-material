/* Material 3 search-bar component tokens.
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchBar,FilledTextField}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, SpringSpec, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

export const SEARCH_BAR_TOKEN_NAME = 'searchBar'

export interface SearchBarTypeTokenContract {
  /** `null` uses the host’s default font family. */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

export interface SearchBarInteractionTokenContract {
  readonly stateLayer: {
    readonly color: StaticColor
    readonly opacity: number
  }
  readonly supportingText: { readonly color: StaticColor }
}

/** `md.comp.search-bar.focus.indicator.*`; `null` = the theme draws no ring. */
export interface SearchBarFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

export interface SearchBarDisabledColorTokenContract {
  readonly color: StaticColor
  readonly opacity: number
}

export interface SearchBarTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly height: number
    readonly shape: CornerToken | 'full'
  }
  readonly hover: SearchBarInteractionTokenContract
  readonly pressed: SearchBarInteractionTokenContract
  readonly focus: { readonly indicator: SearchBarFocusIndicatorTokenContract }
  readonly leadingIcon: {
    readonly color: StaticColor
    readonly leadingIconLabelSpace: number
  }
  readonly trailingIcon: {
    readonly color: StaticColor
    readonly labelTrailingIconSpace: number
  }
  readonly disabled: {
    readonly inputText: SearchBarDisabledColorTokenContract
    readonly leadingIcon: SearchBarDisabledColorTokenContract
    readonly trailingIcon: SearchBarDisabledColorTokenContract
    readonly supportingText: SearchBarDisabledColorTokenContract
  }
  readonly icon: { readonly size: number }
  readonly avatar: {
    readonly size: number
    readonly shape: CornerToken | 'full'
  }
  readonly supportingText: SearchBarTypeTokenContract & {
    readonly color: StaticColor
  }
  readonly inputText: SearchBarTypeTokenContract & {
    readonly color: AnimatedColor
  }
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly contained: {
    readonly leadingMargin: number
    readonly trailingMargin: number
    readonly leadingSpace: number
    readonly trailingSpace: number
    readonly noActions: { readonly leadingSpace: number, readonly trailingSpace: number }
    readonly iconLabel: { readonly gap: number }
    readonly avatar: { readonly targetSize: number }
    readonly trailingActions: {
      readonly gap: number
      readonly leadingSpace: number
      readonly trailingSpace: number
    }
    readonly motion: { readonly spring: SpringSpec }
  }
  /**
   * NOTE: the hub publishes ONE search-bar size (`container.height`, 56dp). `compact` is the house
   * EMBEDDING density (`density="compact"`): a 40dp level pill flush in its host, its 20dp icons on
   * 40dp targets (the target's hit slop restores the 48dp accessibility minimum). The slot spaces
   * and gaps it does not list are the contained set's rows.
   */
  readonly compact: {
    readonly container: {
      readonly elevation: ElevationRow
      readonly height: number
    }
    /** The pill's margin in its host; focus adds none. */
    readonly margin: number
    readonly icon: { readonly size: number }
    /** The leading, trailing and avatar slots' target: the pill's own height. */
    readonly action: { readonly targetSize: number }
    readonly noActions: { readonly leadingSpace: number, readonly trailingSpace: number }
  }
}

const STATE_KEY = { hover: 'hover', pressed: 'pressed' } as const

function interaction(
  state: keyof typeof STATE_KEY,
): ComponentDefaults<SearchBarInteractionTokenContract> {
  return {
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
    },
  }
}

// NOTE: The search set has no disabled rows. AndroidX supplies text and icon defaults from FilledTextFieldTokens.
// The container keeps its enabled colour because there is no disabled container row.
function disabledPair(): ComponentDefaults<SearchBarDisabledColorTokenContract> {
  return {
    color: colorRef('onSurface'),
    opacity: 0.38,
  }
}

const INPUT_COLUMNS = columnsAt('inputText')
const SUPPORTING_COLUMNS = columnsAt('supportingText')

const INPUT_ROLE: TypeRole = 'bodyLarge'
const SUPPORTING_ROLE: TypeRole = 'bodyLarge'

export const SEARCH_BAR_TOKENS: ComponentDefaults<SearchBarTokenContract> = {
  container: {
    color: colorRef('surfaceContainerHigh'),
    elevation: md => md.sys.elevation.level3,
    height: 56,
    shape: 'full',
  },
  hover: interaction('hover'),
  // NOTE: The pill hosts a live input and has no press target, so the published pressed hint row has no consumer.
  pressed: interaction('pressed'),
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  leadingIcon: {
    color: colorRef('onSurface'),
    leadingIconLabelSpace: 16,
  },
  trailingIcon: {
    color: colorRef('onSurfaceVariant'),
    labelTrailingIconSpace: 16,
  },
  disabled: {
    inputText: disabledPair(),
    leadingIcon: disabledPair(),
    trailingIcon: disabledPair(),
    supportingText: disabledPair(),
  },
  icon: { size: 24 },
  avatar: {
    size: 30,
    shape: 'full',
  },
  // TODO(nsh): The hint inherits the query type — remove when Input
  // supports independent placeholder typography.
  supportingText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
  },
  inputText: {
    color: colorRef('onSurface'),
    ...typescaleColumns(INPUT_ROLE, INPUT_COLUMNS),
  },
  leadingSpace: 16,
  trailingSpace: 16,
  contained: {
    leadingMargin: 24,
    trailingMargin: 24,
    leadingSpace: 4,
    trailingSpace: 4,
    noActions: { leadingSpace: 16, trailingSpace: 16 },
    iconLabel: { gap: 4 },
    avatar: { targetSize: 48 },
    trailingActions: { gap: 0, leadingSpace: 4, trailingSpace: 4 },
    motion: {
      spring: md => md.sys.motion.spring.fast.spatial,
    },
  },
  compact: {
    container: {
      elevation: md => md.sys.elevation.level0,
      height: 40,
    },
    margin: 0,
    icon: { size: 20 },
    action: { targetSize: 40 },
    noActions: { leadingSpace: 12, trailingSpace: 12 },
  },
}

export function searchBarPlaceholderColor(
  tokens: {
    supportingText: { color: () => StaticColor }
    hover: { supportingText: { color: () => StaticColor } }
  },
  hovered: boolean,
): StaticColor {
  return hovered
    ? tokens.hover.supportingText.color()
    : tokens.supportingText.color()
}

/** Returns an empty outline style if thickness or offset is null. */
export function searchBarFocusIndicator(tokens: {
  focus: {
    indicator: {
      color: () => StaticColor
      thickness: () => number | null
      outline: { offset: () => number | null }
    }
  }
}): import('nsh').ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
