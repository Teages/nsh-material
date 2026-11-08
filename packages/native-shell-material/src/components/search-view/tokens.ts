/**
 * The SearchView's component tokens — the hub's `md.comp.search-view` set,
 * namespace `comp.searchView.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {SearchView,Scrim}Tokens.kt
 *
 * The hub ships the search family as TWO independent token sets; this file owns
 * `md.comp.search-view` ("For baseline search view and expressive search when
 * activated") — the focused-search surface. `../search-bar/tokens.ts` owns
 * `md.comp.search-bar` (the unfocused entry pill), which this view embeds and
 * reads by reference. The set id is camelCased (`search-view` → `searchView`,
 * `full-screen` → `fullScreen`, `bar-results` → `barResults`), and
 * `SEARCH_VIEW_TOKEN_NAME` is the registration key / override address. Every
 * row keeps the hub's own name.
 *
 * Override paths:
 *
 *   container.{color,elevation}
 *   contained.background.color
 *   header.supportingText.{color,font,size,lineHeight,tracking,weight,type}
 *   header.inputText.{color,font,size,lineHeight,tracking,weight,type}
 *   header.leadingIcon.color / header.trailingIcon.color
 *   divider.color
 *   docked.container.shape / docked.header.container.height
 *   fullScreen.container.shape / fullScreen.header.container.height
 *   leadingSpace / trailingSpace
 *   leadingIcon.leadingIconLabelSpace / trailingIcon.labelTrailingIconSpace
 *   contained.{leadingMargin,trailingMargin,iconLabel.gap,
 *              docked.barResults.gap,docked.results.shape,docked.bar.shape,
 *              fullScreen.bar.container.height}
 *   scrim.{color,opacity}   (androidx extension)
 *
 * `container.surface-tint-layer.color` is DEPRECATED by the hub (tonal
 * surfaces): the container color is the applied treatment.
 *
 * ANDROIDX EXTENSION: `scrim.{color,opacity}` is the docked layout's scrim. The
 * hub set carries NO scrim row ("Docked opens a list below the search bar, with
 * a scrim covering main content" is behavioral); androidx's
 * `dockedDropdownScrimColor = ScrimTokens.ContainerColor.copy(alpha =
 * ContainerOpacity)` = scrim @ 0.32. Published so a theme can retune it.
 *
 * Not token rows (renderer constants in ./index.tsx): the borrowed 1dp
 * `divider.thickness`, the docked measurements budget (width min 360 / max
 * 720dp; height min 240dp / max 2/3 of screen), the overlay motion projection
 * (the hub set has no motion rows) and the 48dp a11y action target.
 *
 * The stage/panel fill, the results area and the query text land in animatable
 * View/Text color slots (`AnimatedColor`). The header icons draw on the static
 * `Icon` paint (the trailing one also feeds the action targets'
 * `withAlpha`/ripple/ink state machinery), the placeholder reads the
 * non-animatable `placeholderTextColor`, and the scrim leaf is
 * `withAlpha`-composited at read time — all `StaticColor`. Shape rows are
 * `md.sys.shape.corner.*` tokens (or `"full"`, container-relative), elevation
 * is the whole `md.sys.elevation.level*` row, and the type rows publish the
 * five hub columns plus the `type` aggregate DERIVED from exactly those
 * columns.
 *
 * `header.supportingText.*` type columns have no independent channel: nsh's
 * Input exposes `placeholderColor` only and the placeholder inherits the
 * input's text style (the header.inputText row is its effective type).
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

/** The hub's registration key / override address (`md.comp.searchView.*`). */
export const SEARCH_VIEW_TOKEN_NAME = 'searchView'

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate. */
export interface SearchViewTypeTokenContract {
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
 * `md.comp.searchView.*` — the SearchView's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<SearchViewTokenContract>`), the resolver tree
 * (`ComponentTokenTree<SearchViewTokenContract>`), the app's
 * `md.comp.searchView.*` and its overrides; the defaults below are CHECKED
 * against it, never inferred back from `typeof SEARCH_VIEW_TOKENS`.
 */
export interface SearchViewTokenContract {
  readonly container: {
    /** The header stage / docked panel fill → View `backgroundColor`. */
    readonly color: AnimatedColor
    /** The whole `md.sys.elevation.level3` row (dp + boxShadow). */
    readonly elevation: ElevationRow
  }
  /** `md.comp.search-view.divider.color` — the divided style's separator. */
  readonly divider: { readonly color: AnimatedColor }
  readonly header: {
    /** The query text — the Input's animatable Text `color`. */
    readonly inputText: SearchViewTypeTokenContract & { readonly color: AnimatedColor }
    /** Static: the query placeholder reads `placeholderColor`. */
    readonly supportingText: SearchViewTypeTokenContract & { readonly color: StaticColor }
    /** Static: the back affordance's Icon paint. */
    readonly leadingIcon: { readonly color: StaticColor }
    /** Static: the default clear Icon paint + the action targets' layers. */
    readonly trailingIcon: { readonly color: StaticColor }
  }
  /** `md.comp.search-view.leading-space` (the divided baseline rows). */
  readonly leadingSpace: number
  /** `md.comp.search-view.trailing-space`. */
  readonly trailingSpace: number
  /** `md.comp.search-view.leading-icon.leading-icon-label-space`. */
  readonly leadingIcon: { readonly leadingIconLabelSpace: number }
  /** `md.comp.search-view.trailing-icon.label-trailing-icon-space`. */
  readonly trailingIcon: { readonly labelTrailingIconSpace: number }
  /** `md.comp.search-view.full-screen.*` — the full-screen layout. */
  readonly fullScreen: {
    readonly container: { readonly shape: CornerToken | 'full' }
    readonly header: { readonly container: { readonly height: number } }
  }
  /** `md.comp.search-view.docked.*` — the docked layout. */
  readonly docked: {
    readonly container: { readonly shape: CornerToken | 'full' }
    readonly header: { readonly container: { readonly height: number } }
  }
  /** `md.comp.search-view.contained.*` — the expressive focused geometry. */
  readonly contained: {
    /** `contained.background.color` — the full-screen results area. */
    readonly background: { readonly color: AnimatedColor }
    readonly leadingMargin: number
    readonly trailingMargin: number
    readonly iconLabel: { readonly gap: number }
    readonly docked: {
      readonly barResults: { readonly gap: number }
      readonly results: { readonly shape: CornerToken | 'full' }
      readonly bar: { readonly shape: CornerToken | 'full' }
    }
    readonly fullScreen: { readonly bar: { readonly container: { readonly height: number } } }
  }
  /**
   * ANDROIDX EXTENSION: the docked layout's scrim (the hub set has no scrim
   * row; see the header).
   */
  readonly scrim: {
    /** Static: composed with the opacity below via `withAlpha`. */
    readonly color: StaticColor
    readonly opacity: number
  }
}

const INPUT_COLUMNS = columnsAt('inputText')
const SUPPORTING_COLUMNS = columnsAt('supportingText')

/** `md.comp.search-view.header.input-text.font = body-large`. */
const INPUT_ROLE: TypeRole = 'bodyLarge'
/** `md.comp.search-view.header.supporting-text.font = body-large`. */
const SUPPORTING_ROLE: TypeRole = 'bodyLarge'

/**
 * `md.comp.searchView.*` — the SearchView's token definitions, CHECKED
 * against the contract above.
 */
export const SEARCH_VIEW_TOKENS: ComponentDefaults<SearchViewTokenContract> = {
  // md.comp.search-view.container.*
  container: {
    // md.sys.color.surface-container-high (androidx ContainerColor).
    color: colorRef('surfaceContainerHigh'),
    // md.sys.elevation.level3 (androidx ContainerElevation).
    elevation: md => md.sys.elevation.level3,
  },
  // md.comp.search-view.divider.color = md.sys.color.outline.
  divider: {
    color: colorRef('outline'),
  },
  // md.comp.search-view.header.* — the view set's own input-row anatomy.
  header: {
    // body-large + on-surface.
    inputText: {
      color: colorRef('onSurface'),
      ...typescaleColumns(INPUT_ROLE, INPUT_COLUMNS),
    },
    // body-large + on-surface-variant (the placeholder).
    supportingText: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
    },
    // Static: the Icon paints / the actions' layer input.
    leadingIcon: {
      color: colorRef('onSurface'),
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
  },
  // md.comp.search-view.leading-space / trailing-space = 16dp.
  leadingSpace: 16,
  trailingSpace: 16,
  // md.comp.search-view.leading-icon.leading-icon-label-space = 16dp.
  leadingIcon: { leadingIconLabelSpace: 16 },
  // md.comp.search-view.trailing-icon.label-trailing-icon-space = 16dp.
  trailingIcon: { labelTrailingIconSpace: 16 },
  // md.comp.search-view.full-screen.*
  fullScreen: {
    // md.sys.shape.corner.none (androidx FullScreenContainerShape).
    container: { shape: 'none' },
    // 72dp (androidx FullScreenHeaderContainerHeight).
    header: {
      container: { height: 72 },
    },
  },
  // md.comp.search-view.docked.*
  docked: {
    // md.sys.shape.corner.extra-large (androidx DockedContainerShape).
    container: { shape: 'extraLarge' },
    // 56dp (androidx DockedHeaderContainerHeight).
    header: {
      container: { height: 56 },
    },
  },
  // md.comp.search-view.contained.*
  contained: {
    // contained.background.color = surface-container-low (the results area).
    background: {
      color: colorRef('surfaceContainerLow'),
    },
    // The focused stage margins (the bar's morph landing value).
    leadingMargin: 12,
    trailingMargin: 12,
    // contained.icon-label.gap = 4dp.
    iconLabel: { gap: 4 },
    docked: {
      // contained.docked.bar-results.gap = 2dp.
      barResults: { gap: 2 },
      // md.sys.shape.corner.medium (the dropdown).
      results: { shape: 'medium' },
      // md.sys.shape.corner.full (the pill, container-relative).
      bar: { shape: 'full' },
    },
    fullScreen: {
      // contained.full-screen.bar.container.height = 56dp.
      bar: {
        container: { height: 56 },
      },
    },
  },
  // ANDROIDX EXTENSION: androidx ScrimTokens — md.sys.color.scrim @ 0.32.
  scrim: {
    color: colorRef('scrim'),
    opacity: 0.32,
  },
}
