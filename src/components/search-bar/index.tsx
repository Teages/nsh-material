/**
 * Material 3 search bar: the query pill with its leading slot, its input field, its trailing actions
 * and its avatar.
 *
 * The family is split by layer: `types` (props), `layout` (pure placement math), `data` (resolvers
 * over the token tree), `motion` (the morph spring's layout projection), `model` (signals + the
 * reads they combine with) and one file per rendered layer (`bar`, `leading`, `input`, `trailing`,
 * `trailing-action`, `avatar`, `icon-slot`, `measure`). This file binds the context, composes those
 * layers and preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { SearchBarTokenContract } from './tokens'
import type { SearchBarProps } from './types'

import { effect, LayoutAnimation } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SearchBarBar } from './bar'
import { SearchBarMeasure } from './measure'
import { createSearchBarModel } from './model'
import { morphLayoutSpring } from './motion'
import { SEARCH_BAR_TOKEN_NAME, SEARCH_BAR_TOKENS } from './tokens'

export * from './tokens'
export type {
  SearchBarAlignment,
  SearchBarDensity,
  SearchBarIcon,
  SearchBarProps,
  SearchBarTrailingAction,
  SearchBarVariant,
  SearchBarWidthMode,
} from './types'

/** Renders the Material 3 query pill with an editable input and trailing actions. */
export function SearchBar(props: SearchBarProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it rendering).
  const tokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )
  const md = useMaterialTheme()
  const model = createSearchBarModel(props, tokens, md)
  // The contained bar's margins morph on focus; the compact pill is flush and nothing moves.
  const morphs = model.contained() && !model.compact()

  let prevFocused = false
  effect(() => {
    const now = model.focused()
    if (now === prevFocused)
      return
    prevFocused = now
    if (morphs && layoutAnimationAllowed())
      LayoutAnimation.configureNext(morphLayoutSpring(md, tokens.contained.motion.spring()))
  })

  const bar = <SearchBarBar model={model} />
  // NOTE: `constrainWidth` is a mount-time prop and not a signal, so the two structures are chosen
  // once per mount — no mounted pill switches between them, and the width itself stays a style read.
  if (!model.clampWidth())
    return bar
  return (
    <SearchBarMeasure model={model} class={props.class}>
      {bar}
    </SearchBarMeasure>
  )
}
