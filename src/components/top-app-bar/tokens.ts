/**
 * The TopAppBar family's component tokens (`md.comp.app-bar.*`, namespace
 * `comp.appBar.*`): the hub's common set plus the three size sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 *
 * Not published: `avatar.size` (no avatar slot). The SEARCH rows feed
 * `AppBarWithSearch` (the search pill's rest/scrolled containers and label).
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
  readonly icon: {
    readonly size: number
  }
}

/** A flexible size set: medium-flexible or large-flexible. */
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
  /** `md.comp.app-bar.search.*`: the integrated search app bar's rows. */
  readonly search: {
    readonly container: {
      readonly color: StaticColor
    }
    readonly label: {
      readonly color: StaticColor
    }
    readonly onScroll: {
      readonly container: {
        readonly color: StaticColor
      }
    }
    readonly leadingSpace: number
    readonly trailingSpace: number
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

const SMALL_TITLE_COLUMNS = columnsAt('small', 'title')
const SMALL_SUBTITLE_COLUMNS = columnsAt('small', 'subtitle')
const MEDIUM_TITLE_COLUMNS = columnsAt('mediumFlexible', 'title')
const MEDIUM_SUBTITLE_COLUMNS = columnsAt('mediumFlexible', 'subtitle')
const LARGE_TITLE_COLUMNS = columnsAt('largeFlexible', 'title')
const LARGE_SUBTITLE_COLUMNS = columnsAt('largeFlexible', 'subtitle')

function commonIconSize(comp: ComponentTokenNode) {
  return componentNode<TokenNode<number>>(comp, 'icon', 'size')()
}

export const TOP_APP_BAR_TOKENS: ComponentDefaults<TopAppBarTokenContract> = {
  container: {
    // STATIC: also the first end of the scroll-linked interpolate pair.
    color: colorRef('surface'),
    // level0: no shadow at rest (the tonal fill carries the separation).
    elevation: md => md.sys.elevation.level0,
    shape: 'none',
  },
  onScroll: {
    container: {
      color: colorRef('surfaceContainer'),
      elevation: md => md.sys.elevation.level2,
    },
  },
  search: {
    container: {
      color: colorRef('surfaceContainer'),
    },
    label: {
      color: colorRef('onSurfaceVariant'),
    },
    onScroll: {
      container: {
        color: colorRef('surfaceContainerHighest'),
      },
    },
    leadingSpace: 8,
    trailingSpace: 8,
  },
  title: {
    color: colorRef('onSurface'),
  },
  subtitle: {
    color: colorRef('onSurfaceVariant'),
  },
  leadingIcon: {
    color: colorRef('onSurface'),
  },
  trailingIcon: {
    color: colorRef('onSurfaceVariant'),
  },
  leadingSpace: 4,
  trailingSpace: 4,
  iconButtonSpace: 0,
  // androidx AppBarTokens.IconSize.
  icon: { size: 24 },
  small: {
    container: { height: 64 },
    // title-large.
    title: typescaleColumns('titleLarge', SMALL_TITLE_COLUMNS),
    // label-medium.
    subtitle: typescaleColumns('labelMedium', SMALL_SUBTITLE_COLUMNS),
    // The hub repeats the common 24dp row; this leaf derives from it.
    icon: {
      size: derive((md, comp) => commonIconSize(comp)),
    },
  },
  mediumFlexible: {
    container: { height: 112 },
    withSubtitle: {
      container: { height: 136 },
    },
    // headline-medium.
    title: typescaleColumns('headlineMedium', MEDIUM_TITLE_COLUMNS),
    // label-large.
    subtitle: typescaleColumns('labelLarge', MEDIUM_SUBTITLE_COLUMNS),
  },
  largeFlexible: {
    container: { height: 120 },
    withSubtitle: {
      container: { height: 152 },
    },
    // display-small.
    title: typescaleColumns('displaySmall', LARGE_TITLE_COLUMNS),
    // title-medium.
    subtitle: typescaleColumns('titleMedium', LARGE_SUBTITLE_COLUMNS),
  },
}
