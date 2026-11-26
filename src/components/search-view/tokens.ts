/* Material 3 search-view component tokens.
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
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

export const SEARCH_VIEW_TOKEN_NAME = 'searchView'

export interface SearchViewTypeTokenContract {
  /** `null` uses the host’s default font family. */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

export interface SearchViewTokenContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly elevation: ElevationRow
  }
  readonly divider: { readonly color: AnimatedColor }
  readonly header: {
    readonly inputText: SearchViewTypeTokenContract & { readonly color: AnimatedColor }
    readonly supportingText: SearchViewTypeTokenContract & { readonly color: StaticColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
  }
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly leadingIcon: { readonly leadingIconLabelSpace: number }
  readonly trailingIcon: { readonly labelTrailingIconSpace: number }
  readonly fullScreen: {
    readonly container: { readonly shape: CornerToken | 'full' }
    readonly header: { readonly container: { readonly height: number } }
  }
  readonly docked: {
    readonly container: { readonly shape: CornerToken | 'full' }
    readonly header: { readonly container: { readonly height: number } }
  }
  readonly contained: {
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
  readonly scrim: {
    readonly color: StaticColor
    readonly opacity: number
  }
}

const INPUT_COLUMNS = columnsAt('inputText')
const SUPPORTING_COLUMNS = columnsAt('supportingText')

const INPUT_ROLE: TypeRole = 'bodyLarge'
const SUPPORTING_ROLE: TypeRole = 'bodyLarge'

export const SEARCH_VIEW_TOKENS: ComponentDefaults<SearchViewTokenContract> = {
  container: {
    color: colorRef('surfaceContainerHigh'),
    elevation: md => md.sys.elevation.level3,
  },
  divider: {
    color: colorRef('outline'),
  },
  header: {
    inputText: {
      color: colorRef('onSurface'),
      ...typescaleColumns(INPUT_ROLE, INPUT_COLUMNS),
    },
    // TODO(nsh): The hint inherits the query type — remove when Input
    // supports independent placeholder typography.
    supportingText: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
    },
    leadingIcon: {
      color: colorRef('onSurface'),
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
  },
  leadingSpace: 16,
  trailingSpace: 16,
  leadingIcon: { leadingIconLabelSpace: 16 },
  trailingIcon: { labelTrailingIconSpace: 16 },
  fullScreen: {
    container: { shape: 'none' },
    header: {
      container: { height: 72 },
    },
  },
  docked: {
    container: { shape: 'extraLarge' },
    header: {
      container: { height: 56 },
    },
  },
  contained: {
    background: {
      color: colorRef('surfaceContainerLow'),
    },
    leadingMargin: 12,
    trailingMargin: 12,
    iconLabel: { gap: 4 },
    docked: {
      barResults: { gap: 2 },
      results: { shape: 'medium' },
      bar: { shape: 'full' },
    },
    fullScreen: {
      bar: {
        container: { height: 56 },
      },
    },
  },
  // NOTE: Docked search needs a scrim and the search-view set publishes no scrim row. Use AndroidX ScrimTokens.
  scrim: {
    color: colorRef('scrim'),
    opacity: 0.32,
  },
}
