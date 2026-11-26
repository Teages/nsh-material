/**
 * SearchView's surface: binds the theme and the two token trees, builds the read model and the
 * motion handle, binds the exit/focus/announcement passes and picks the docked or full-screen layer.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchBarTokenContract } from '../search-bar'
import type { SearchViewTokenContract } from './tokens'
import type { SearchSurfaceProps } from './types'

import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SEARCH_BAR_TOKEN_NAME, SEARCH_BAR_TOKENS } from '../search-bar'
import { bindSearchViewAnnouncements, bindSearchViewFocus } from './a11y'
import { SearchDockedSurface } from './docked-surface'
import { SearchFullScreenSurface } from './full-screen-surface'
import { createSearchViewModel } from './model'
import { bindSearchSurfaceExit, createSearchSurfaceMotion } from './motion'
import { SEARCH_VIEW_TOKEN_NAME, SEARCH_VIEW_TOKENS } from './tokens'

export function SearchSurface(props: SearchSurfaceProps) {
  // nsh looks a context up once: bind the theme and the token trees in the body (the defaults keep
  // it rendering) and pass them into the model.
  const md = useMaterialTheme()
  const surface = createSearchSurfaceMotion(md)
  const tokens = useCompTokens<SearchViewTokenContract>(
    SEARCH_VIEW_TOKEN_NAME,
    SEARCH_VIEW_TOKENS,
  )
  // NOTE: The view set has no icon size or docked bar height, so the embedded bar supplies those values.
  const barTokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )
  const model = createSearchViewModel(props, { md, tokens, barTokens })

  bindSearchSurfaceExit(model, surface)
  bindSearchViewFocus(model)
  bindSearchViewAnnouncements(model)

  // NOTE: `layout` is a mount-time prop — the surface picks its anatomy once and a later flip
  // leaves the mounted one in place. That is pre-existing behaviour (a reactive <If> here would
  // swap the anatomy on a caller's prop change), so the body-level read stays.
  return model.docked()
    ? <SearchDockedSurface model={model} surface={surface} />
    : <SearchFullScreenSurface model={model} surface={surface} />
}
