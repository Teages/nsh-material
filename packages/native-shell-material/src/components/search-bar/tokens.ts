/**
 * The SearchBar's component tokens — the hub's `md.comp.search-bar` set,
 * namespace `comp.searchBar.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SearchBarTokens.kt
 *
 * The hub ships the search family as ONE component with two STYLES (Contained /
 * Divided) but TWO independent token SETS: this file owns `md.comp.search-bar`
 * ("For baseline search bar and expressive search") and
 * `../search-view/tokens.ts` owns `md.comp.search-view` (the activated
 * surface). `md.comp.search-bar` → `comp.searchBar`; every row keeps the hub's
 * own name, camelCased (`leading-icon` → `leadingIcon`, `state-layer` →
 * `stateLayer`, `supporting-text` → `supportingText`, `no-actions` →
 * `noActions`, `trailing-actions` → `trailingActions`, …).
 *
 * Override paths:
 *
 *   container.{color,elevation,height,shape}
 *   hover.{stateLayer.color,stateLayer.opacity,supportingText.color}
 *   pressed.{stateLayer.color,stateLayer.opacity,supportingText.color}
 *   focus.indicator.{color,thickness,outline.offset}
 *   leadingIcon.{color,leadingIconLabelSpace}
 *   trailingIcon.{color,labelTrailingIconSpace}
 *   disabled.{inputText,leadingIcon,trailingIcon,supportingText}.{color,opacity}
 *   icon.size
 *   avatar.{size,shape}
 *   supportingText.{color,font,size,lineHeight,tracking,weight,type}
 *   inputText.{color,font,size,lineHeight,tracking,weight,type}
 *   leadingSpace / trailingSpace
 *   contained.{leadingMargin,trailingMargin,leadingSpace,trailingSpace,
 *              noActions.leadingSpace,noActions.trailingSpace,
 *              iconLabel.gap,avatar.targetSize,trailingActions.gap,
 *              trailingActions.leadingSpace,trailingActions.trailingSpace,
 *              motion.spring}
 *
 * `container.surface-tint-layer.color` is DEPRECATED by the hub ("Surfaces no
 * longer use surface-tint layers for tinting, please use the desired surface
 * role directly as the container color"): no applied consumer, never published.
 *
 * The FOCUSED half of the contained margin morph is not a row of this set —
 * `md.comp.search-view.contained.leading-margin` owns the activated surface, so
 * the bar keeps `contained.leadingMargin` as the unfocused half and the
 * renderer holds the focused 12dp as a constant (reading the view token here
 * would create a family cycle: search-view embeds this bar).
 *
 * `inputText.color` is the only ANIMATED leaf (the Input's Text `color`).
 * Everything else is static: `container.color` also feeds the hover `blend`;
 * the shape rows are `md.sys.shape.corner.*` tokens (or `"full"`, resolved
 * against the container height); `elevation` is the whole
 * `md.sys.elevation.level*` row; the type rows publish five columns plus a
 * `type` DERIVED from exactly those columns.
 *
 * `pressed.supportingText.color` repeats the enabled row and has no consumer
 * (the bar root is not pressable — it hosts a live input); its HOVER sibling IS
 * consumed through `searchBarPlaceholderColor`.
 *
 * The DISABLED rows are not a `md.comp.search-bar` group: `SearchBarTokens.kt`
 * publishes no disabled row, so androidx's search input field composes them
 * from the filled text field set — `SearchBar.kt` `inputFieldColors`
 * (`disabledTextColor = FilledTextFieldTokens.DisabledInputColor @
 * DisabledInputOpacity`, the leading/trailing icon and placeholder rows the
 * same way, ~2257-2281) and `tokens/FilledTextFieldTokens.kt:49-70` (on-surface
 * at 0.38). This set declares that composition under its own namespace, one
 * row per disabled slot, so a theme can override each pair; there is no
 * disabled CONTAINER row upstream either (the search bar container keeps its
 * enabled color while disabled). The `supportingText.*` type
 * columns have no independent channel: nsh's Input exposes `placeholderColor`
 * only and the placeholder inherits the input's text style.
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

/** The hub's registration key / override address (`md.comp.searchBar.*`). */
export const SEARCH_BAR_TOKEN_NAME = 'searchBar'

/**
 * One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Input.
 */
export interface SearchBarTypeTokenContract {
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
 * One interaction row (`hover.*` / `pressed.*`): its state layer plus the
 * supporting-text row the hub repeats for that state.
 */
export interface SearchBarInteractionTokenContract {
  readonly stateLayer: {
    /** Static: the hover `blend(...)` / ripple / ink input. */
    readonly color: StaticColor
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number
  }
  /** Static: the placeholder is not animatable. */
  readonly supportingText: { readonly color: StaticColor }
}

/**
 * The hub's `focus.indicator.*` ring. `null` thickness/offset = the
 * unpublished sys rows (no ring by default; a theme assignment is consumed
 * through `searchBarFocusIndicator`).
 */
export interface SearchBarFocusIndicatorTokenContract {
  /** Static: the outline color. */
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/**
 * `md.comp.searchBar.*` — the SearchBar's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<SearchBarTokenContract>`), the resolver tree
 * (`ComponentTokenTree<SearchBarTokenContract>`), the app's
 * `md.comp.searchBar.*` and its overrides; the defaults below are CHECKED
 * against it, never inferred back from `typeof SEARCH_BAR_TOKENS`.
 */
/**
 * One disabled color + opacity pair (the renderer composes
 * `withAlpha(color, opacity)`, keeping both leaves overridable — the filled
 * text field family's own contract shape, since androidx composes the search
 * bar's disabled colors from those rows).
 */
export interface SearchBarDisabledColorTokenContract {
  readonly color: StaticColor
  readonly opacity: number
}

export interface SearchBarTokenContract {
  readonly container: {
    /** Static: the View fill AND the hover `blend(...)` base. */
    readonly color: StaticColor
    /** The whole `md.sys.elevation.level3` row (dp + boxShadow). */
    readonly elevation: ElevationRow
    readonly height: number
    /** `md.sys.shape.corner.full` — container-relative (28 at 56dp). */
    readonly shape: CornerToken | 'full'
  }
  readonly hover: SearchBarInteractionTokenContract
  readonly pressed: SearchBarInteractionTokenContract
  readonly focus: { readonly indicator: SearchBarFocusIndicatorTokenContract }
  readonly leadingIcon: {
    /** Static: the Canvas-drawn Icon paint. */
    readonly color: StaticColor
    /** The baseline `leading-icon-label-space` row (16dp). */
    readonly leadingIconLabelSpace: number
  }
  readonly trailingIcon: {
    /** Static: the Icon paint AND the actions' ripple / ink layers. */
    readonly color: StaticColor
    /** The baseline `label-trailing-icon-space` row (16dp). */
    readonly labelTrailingIconSpace: number
  }
  /**
   * The disabled slot colors — androidx's search input field composes them
   * from the filled text field rows (see the header); each leaf is a
   * color + opacity pair the renderer composes with `withAlpha`.
   */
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
    /** Static: the query placeholder (`placeholderTextColor`). */
    readonly color: StaticColor
  }
  readonly inputText: SearchBarTypeTokenContract & {
    /** The query text — the Input's animatable Text `color`. */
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
    /** `md.sys.motion.spring.fast.spatial` — the whole sys row. */
    readonly motion: { readonly spring: SpringSpec }
  }
}

/** The hub's state-row name for a sys interaction row (`hover` → `hover`). */
const STATE_KEY = { hover: 'hover', pressed: 'pressed' } as const

/**
 * One interaction row: the on-surface sys color ref plus its own sys rate,
 * and the hub's repeated supporting-text row.
 */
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

/**
 * One disabled row's default: on-surface at the filled text field's 0.38
 * content opacity (androidx SearchBar.kt:2261-2281 composing
 * FilledTextFieldTokens.Disabled*Color/Opacity, tokens/FilledTextFieldTokens.kt
 * :49-70).
 */
function disabledPair(): ComponentDefaults<SearchBarDisabledColorTokenContract> {
  return {
    color: colorRef('onSurface'),
    opacity: 0.38,
  }
}

const INPUT_COLUMNS = columnsAt('inputText')
const SUPPORTING_COLUMNS = columnsAt('supportingText')

/** `md.comp.search-bar.input-text.font = body-large`. */
const INPUT_ROLE: TypeRole = 'bodyLarge'
/** `md.comp.search-bar.supporting-text.font = body-large`. */
const SUPPORTING_ROLE: TypeRole = 'bodyLarge'

/**
 * `md.comp.searchBar.*` — the SearchBar's token definitions, CHECKED against
 * the contract above (a wrong or missing default is a compile error; the
 * public type never comes from `typeof SEARCH_BAR_TOKENS`).
 */
export const SEARCH_BAR_TOKENS: ComponentDefaults<SearchBarTokenContract> = {
  // md.comp.search-bar.container.* — the Common-token rows shared by both
  // styles (androidx ContainerColor/Elevation/Shape/Height agree).
  container: {
    // STATIC: the fill and the hover blend base.
    color: colorRef('surfaceContainerHigh'),
    // md.sys.elevation.level3 — the ONE enabled elevation row.
    elevation: md => md.sys.elevation.level3,
    height: 56,
    // md.sys.shape.corner.full → 28 at the 56dp height.
    shape: 'full',
  },
  // md.comp.search-bar.hover.*
  hover: interaction('hover'),
  // md.comp.search-bar.pressed.*
  pressed: interaction('pressed'),
  // md.comp.search-bar.focus.indicator.*
  focus: {
    indicator: {
      color: colorRef('secondary'),
      // md.sys.state.focus-indicator.thickness (null in the pinned snapshot).
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        // md.sys.state.focus-indicator.outer-offset (null too).
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  // md.comp.search-bar.leading-icon.*
  leadingIcon: {
    // md.sys.color.on-surface (androidx LeadingIconColor).
    color: colorRef('onSurface'),
    // md.comp.search-bar.leading-icon.leading-icon-label-space = 16dp.
    leadingIconLabelSpace: 16,
  },
  // md.comp.search-bar.trailing-icon.*
  trailingIcon: {
    // md.sys.color.on-surface-variant (androidx TrailingIconColor) — the
    // Icon paint and the actions' ripple / ink content color.
    color: colorRef('onSurfaceVariant'),
    // md.comp.search-bar.trailing-icon.label-trailing-icon-space = 16dp.
    labelTrailingIconSpace: 16,
  },
  // The disabled slots — androidx's composed rows (see the header).
  disabled: {
    inputText: disabledPair(),
    leadingIcon: disabledPair(),
    trailingIcon: disabledPair(),
    supportingText: disabledPair(),
  },
  // md.comp.search-bar.icon.size = 24dp.
  icon: { size: 24 },
  // md.comp.search-bar.avatar.*
  avatar: {
    size: 30,
    // md.sys.shape.corner.full → a 15dp circle at the 30dp size.
    shape: 'full',
  },
  // md.comp.search-bar.supporting-text.* = on-surface-variant + body-large.
  supportingText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
  },
  // md.comp.search-bar.input-text.* = on-surface + body-large.
  inputText: {
    // The Input's animatable Text color.
    color: colorRef('onSurface'),
    ...typescaleColumns(INPUT_ROLE, INPUT_COLUMNS),
  },
  // md.comp.search-bar.leading-space / trailing-space = 16dp (baseline).
  leadingSpace: 16,
  trailingSpace: 16,
  // md.comp.search-bar.contained.* — the recommended expressive style.
  contained: {
    // The outer margins (the focus morph lands on the view set's 12dp).
    leadingMargin: 24,
    trailingMargin: 24,
    // The 4dp-from-target rows.
    leadingSpace: 4,
    trailingSpace: 4,
    // The 16dp rows when no action sits on that side.
    noActions: { leadingSpace: 16, trailingSpace: 16 },
    // contained.icon-label.gap = 4dp.
    iconLabel: { gap: 4 },
    // contained.avatar.target-size = 48dp.
    avatar: { targetSize: 48 },
    // contained.trailing-actions.*
    trailingActions: { gap: 0, leadingSpace: 4, trailingSpace: 4 },
    motion: {
      // md.comp.search-bar.contained.motion.spring =
      // md.sys.motion.spring.fast.spatial — one live reference.
      spring: md => md.sys.motion.spring.fast.spatial,
    },
  },
}

/**
 * The hint's color for the bar's current POINTER state: the resting
 * `supportingText.color` row, or `hover.supportingText.color` while the pointer
 * rests on the bar. The hint is the platform input's placeholder — a native
 * slot whose color no headless read can see — so this pure read is also the
 * evidence channel for the row: the renderer's whole part is passing the
 * current state in. The two rows carry the same value in the set
 * (on-surface-variant; androidx's hint never re-colors), so nothing changes by
 * default and a theme override of either row paints what it says.
 *
 * `pressed.supportingText.color` has NO consumer: the bar's root is not
 * pressable (it hosts a live input), so there is no bar-level press whose
 * state could pick that row.
 */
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

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE. The thickness/offset
 * defaults are the unpublished sys gap (`null` → this helper draws nothing).
 * The bar then paints the spec's resolved 3dp / outer-offset 2dp ring
 * (`searchBarFocusRing` in ./index.tsx); a theme assignment at either row is
 * consumed through this helper and wins over that fallback.
 */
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
