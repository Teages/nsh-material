/**
 * SearchView's reactive read model: the refs the open focus pass reads, the built-in rows' roving
 * focus, and the reads over props and the two token trees. Every member is a closure over the SAME
 * props object — the surface body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { InputRef, ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SearchBarTokenContract } from '../search-bar'
import type { SearchViewTokenContract } from './tokens'
import type { SearchSurfaceProps } from './types'

import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'
import { searchViewHeaderHeight } from './data'

export function createSearchViewModel(
  props: SearchSurfaceProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<SearchViewTokenContract>
    barTokens: ComponentTokenTree<SearchBarTokenContract>
  },
) {
  // nsh looks a context up once: the caller binds the theme and the token trees in the component
  // body, so the model takes them as arguments rather than looking anything up itself.
  const { md, tokens, barTokens } = input
  /** The nodes the open focus pass reads; the header layers write them from their refs. */
  const nodes: { back?: ViewRef, field?: ViewRef, barInput?: InputRef } = {}

  const contained = () => (props.variant ?? 'contained') === 'contained'
  const docked = () => (props.layout ?? 'fullScreen') === 'docked'
  const headerHeight = () => searchViewHeaderHeight(tokens, docked())
  const baseID = () => props.testID
  /** A qualified testID, or none when the caller gave no base. */
  const testIDOf = (suffix: string) =>
    baseID() != null
      ? `${baseID()}-${suffix}`
      : undefined
  const hasResults = () =>
    props.results !== undefined || (props.resultItems?.length ?? 0) > 0

  // NOTE: Built-in results expose list semantics on the wrapper. Caller-rendered List content owns its own keyboard stops.
  const resultRoving = rovingFocus({
    count: () => props.resultItems?.length ?? 0,
    id: index => props.resultItems?.[index]?.id,
    orientation: 'vertical',
  })

  return {
    props,
    md,
    tokens,
    barTokens,
    nodes,
    contained,
    docked,
    headerHeight,
    baseID,
    testIDOf,
    hasResults,
    resultRoving,
    resultHandoff: rovingWebHandoff(resultRoving),
  }
}

export type SearchViewModel = ReturnType<typeof createSearchViewModel>
