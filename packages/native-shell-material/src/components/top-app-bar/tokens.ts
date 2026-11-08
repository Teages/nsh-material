/**
 * The TopAppBar family's component tokens (`md.comp.app-bar.*`, namespace
 * `comp.appBar.*`): the hub's common set plus the three size sets. The legacy
 * `size` prop maps `small` → `.small`, `medium` → `.medium-flexible`,
 * `large` → `.large-flexible`; the deprecated baseline `.medium`/`.large` sets
 * are not published.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/specs.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.{color,elevation,shape}
 *   onScroll.container.{color,elevation}
 *   title.color
 *   subtitle.color
 *   leadingIcon.color
 *   trailingIcon.color
 *   leadingSpace
 *   trailingSpace
 *   iconButtonSpace
 *   icon.size
 *   small.container.height
 *   small.title.{font,size,lineHeight,tracking,weight,type}
 *   small.subtitle.{font,size,lineHeight,tracking,weight,type}
 *   small.icon.size
 *   mediumFlexible.container.height
 *   mediumFlexible.withSubtitle.container.height
 *   mediumFlexible.title.{font,size,lineHeight,tracking,weight,type}
 *   mediumFlexible.subtitle.{font,size,lineHeight,tracking,weight,type}
 *   largeFlexible.container.height
 *   largeFlexible.withSubtitle.container.height
 *   largeFlexible.title.{font,size,lineHeight,tracking,weight,type}
 *   largeFlexible.subtitle.{font,size,lineHeight,tracking,weight,type}
 *
 * Not published: the SEARCH app bar rows (SearchBar/SearchView own that surface,
 * and the API has no search variant) and `avatar.size` (no avatar slot).
 *
 * ## Type rows
 *
 * Every `*.title.font` / `*.subtitle.font` row is a TYPOGRAPHY row referencing
 * an `md.sys.typescale.<role>`. Each is published as its five COLUMN leaves
 * (`font`/`size`/`lineHeight`/`tracking`/`weight`, referencing
 * `md.sys.typescale.<role>.<field>`) plus the `type` aggregate DERIVED from
 * exactly those columns (`textStyleFromColumns`), so a column override and the
 * aggregate can never disagree while a direct `type` override still wins.
 *
 * ## Leaf contracts
 *
 * Both container fills are `StaticColor`: the rest fill is also the FIRST end
 * of the scroll-linked `interpolate({ outputRange })` string pair (a JS-sampled
 * string, not an animatable View field), and both are read through
 * `backgroundColor`. The title/subtitle leaves land only in Text `color` slots
 * (`AnimatedColor`); the slot icons paint through the Icon's Canvas color
 * (`StaticColor`). Geometry rows are plain numbers, `container.shape` is the
 * `md.sys.shape.corner.*` `CornerToken`, and the two elevation rows are
 * `ElevationRow`s (`dp` + the nsh `boxShadow` channel).
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ElevationRow,
  TokenNode,
} from '../../foundation/token/material-theme'
import { colorRef, columnsAt, componentNode, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/**
 * The hub's namespace `md.comp.app-bar`, camelCased. The registration key IS
 * the override address: `md.comp.appBar.*`.
 */
export const TOP_APP_BAR_TOKEN_NAME = 'appBar'

/**
 * One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text.
 */
export interface AppBarTypeTokenContract {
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
 * `md.comp.app-bar.small` — the expressive small app bar (no with-subtitle
 * container-height row exists in this set).
 */
export interface AppBarSmallTokenContract {
  readonly container: {
    readonly height: number
  }
  readonly title: AppBarTypeTokenContract
  readonly subtitle: AppBarTypeTokenContract
  /**
   * The set's repeated icon row; its default derives from the common
   * `icon.size` row (see the header).
   */
  readonly icon: {
    readonly size: number
  }
}

/**
 * A flexible size set: medium-flexible or large-flexible (the two share the
 * with-subtitle row shape).
 */
export interface AppBarFlexibleTokenContract {
  readonly container: {
    readonly height: number
  }
  readonly withSubtitle: {
    readonly container: {
      readonly height: number
    }
  }
  readonly title: AppBarTypeTokenContract
  readonly subtitle: AppBarTypeTokenContract
}

/** `md.comp.appBar.*` — the app bar's PUBLIC value contract. */
export interface TopAppBarTokenContract {
  readonly container: {
    /** Static: also the first end of the scroll-linked interpolate pair. */
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly shape: CornerToken
  }
  readonly onScroll: {
    readonly container: {
      /** Static: the second end of the scroll-linked interpolate pair. */
      readonly color: StaticColor
      readonly elevation: ElevationRow
    }
  }
  readonly title: {
    readonly color: AnimatedColor
  }
  readonly subtitle: {
    readonly color: AnimatedColor
  }
  readonly leadingIcon: {
    readonly color: StaticColor
  }
  readonly trailingIcon: {
    readonly color: StaticColor
  }
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly iconButtonSpace: number
  readonly icon: {
    readonly size: number
  }
  readonly small: AppBarSmallTokenContract
  readonly mediumFlexible: AppBarFlexibleTokenContract
  readonly largeFlexible: AppBarFlexibleTokenContract
}

/**
 * The column-node picks: each addresses the row in the component's own
 * resolved tree, so a column override reaches the aggregate.
 */
const SMALL_TITLE_COLUMNS = columnsAt('small', 'title')
const SMALL_SUBTITLE_COLUMNS = columnsAt('small', 'subtitle')
const MEDIUM_TITLE_COLUMNS = columnsAt('mediumFlexible', 'title')
const MEDIUM_SUBTITLE_COLUMNS = columnsAt('mediumFlexible', 'subtitle')
const LARGE_TITLE_COLUMNS = columnsAt('largeFlexible', 'title')
const LARGE_SUBTITLE_COLUMNS = columnsAt('largeFlexible', 'subtitle')

/**
 * The common `icon.size` row, read from the component's own tree so the
 * small set's repeated row stays a live derivation over it.
 */
function commonIconSize(comp: ComponentTokenNode) {
  return componentNode<TokenNode<number>>(comp, 'icon', 'size')()
}

/**
 * `md.comp.appBar.*` — the app bar's token definitions, checked against the
 * contract above.
 */
export const TOP_APP_BAR_TOKENS: ComponentDefaults<TopAppBarTokenContract> = {
  // md.comp.app-bar.container.{color,elevation,shape}
  container: {
    // STATIC: also the first end of the scroll-linked interpolate pair.
    color: colorRef('surface'),
    // md.sys.elevation.level0 — no shadow at rest (the tonal fill carries
    // the scrolled separation).
    elevation: md => md.sys.elevation.level0,
    shape: 'none',
  },
  // md.comp.app-bar.on-scroll.container.{color,elevation} — the scrolled
  // tonal fill and its level-2 elevation.
  onScroll: {
    container: {
      color: colorRef('surfaceContainer'),
      elevation: md => md.sys.elevation.level2,
    },
  },
  // md.comp.app-bar.title.color — ANIMATED: the Text `color` slot.
  title: {
    color: colorRef('onSurface'),
  },
  // md.comp.app-bar.subtitle.color — ANIMATED: the Text `color` slot.
  subtitle: {
    color: colorRef('onSurfaceVariant'),
  },
  // The name-rendered slot icons (elements own their own colors): leading
  // navigation icon on-surface, decorative trailing actions
  // on-surface-variant. STATIC: both paint through the Icon's Canvas color.
  leadingIcon: {
    color: colorRef('onSurface'),
  },
  trailingIcon: {
    color: colorRef('onSurfaceVariant'),
  },
  // md.comp.app-bar.leading-space / trailing-space / icon-button-space
  leadingSpace: 4,
  trailingSpace: 4,
  iconButtonSpace: 0,
  // md.comp.app-bar.icon.size = 24dp (androidx AppBarTokens.IconSize).
  icon: { size: 24 },
  // md.comp.app-bar.small.*
  small: {
    container: { height: 64 },
    // md.comp.app-bar.small.title.font = title-large.
    title: typescaleColumns('titleLarge', SMALL_TITLE_COLUMNS),
    // md.comp.app-bar.small.subtitle.font = label-medium.
    subtitle: typescaleColumns('labelMedium', SMALL_SUBTITLE_COLUMNS),
    // md.comp.app-bar.small.icon.size — the hub repeats the common 24dp row
    // ("Please use icon size token in the common app bar set"); the chrome
    // row reads THIS leaf, its default derives from the common row.
    icon: {
      size: derive((md, comp) => commonIconSize(comp)),
    },
  },
  // md.comp.app-bar.medium-flexible.*
  mediumFlexible: {
    container: { height: 112 },
    // md.comp.app-bar.medium-flexible.with-subtitle.container.height.
    withSubtitle: {
      container: { height: 136 },
    },
    // md.comp.app-bar.medium-flexible.title.font = headline-medium.
    title: typescaleColumns('headlineMedium', MEDIUM_TITLE_COLUMNS),
    // md.comp.app-bar.medium-flexible.subtitle.font = label-large.
    subtitle: typescaleColumns('labelLarge', MEDIUM_SUBTITLE_COLUMNS),
  },
  // md.comp.app-bar.large-flexible.*
  largeFlexible: {
    container: { height: 120 },
    // md.comp.app-bar.large-flexible.with-subtitle.container.height.
    withSubtitle: {
      container: { height: 152 },
    },
    // md.comp.app-bar.large-flexible.title.font = display-small.
    title: typescaleColumns('displaySmall', LARGE_TITLE_COLUMNS),
    // md.comp.app-bar.large-flexible.subtitle.font = title-medium.
    subtitle: typescaleColumns('titleMedium', LARGE_SUBTITLE_COLUMNS),
  },
}
