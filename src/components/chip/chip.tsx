/**
 * The `Chip` component: it binds the theme and the five token namespaces (the four hub sets and the
 * expressive set), looks its `ChipGroup` up, builds the model, binds the keys and composes the
 * layers (the face, the ring, the content and the remove action).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { AssistChipTokenContract, ExpressiveChipTokenContract, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from './tokens'
import type { ChipProps, ChipTokenTrees } from './types'

import { View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { chipGroupContext } from './context'
import { ChipDeleteAction } from './delete-action'
import { bindChipKeys } from './keys'
import { createChipModel } from './model'
import { ChipRoot } from './root'
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,

  EXPRESSIVE_CHIP_TOKEN_NAME,
  EXPRESSIVE_CHIP_TOKENS,

  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,

  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,

  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,

} from './tokens'

/** The MD3 chip: a 32dp container with a label, a leading icon or check and an optional trailing element. */
export function Chip(props: ChipProps) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const deleteRipple = createRipple()

  // One namespace per hub set, plus the expressive set: an unregistered chip still renders from the
  // defaults.
  const assistTokens = useCompTokens<AssistChipTokenContract>(
    ASSIST_CHIP_TOKEN_NAME,
    ASSIST_CHIP_TOKENS,
  )
  const filterTokens = useCompTokens<FilterChipTokenContract>(
    FILTER_CHIP_TOKEN_NAME,
    FILTER_CHIP_TOKENS,
  )
  const inputTokens = useCompTokens<InputChipTokenContract>(INPUT_CHIP_TOKEN_NAME, INPUT_CHIP_TOKENS)
  const suggestionTokens = useCompTokens<SuggestionChipTokenContract>(
    SUGGESTION_CHIP_TOKEN_NAME,
    SUGGESTION_CHIP_TOKENS,
  )
  const chipsTokens = useCompTokens<ExpressiveChipTokenContract>(
    EXPRESSIVE_CHIP_TOKEN_NAME,
    EXPRESSIVE_CHIP_TOKENS,
  )
  const trees: ChipTokenTrees = {
    assist: assistTokens,
    filter: filterTokens,
    input: inputTokens,
    suggestion: suggestionTokens,
    chips: chipsTokens,
  }
  // The nearest group, looked up once here: nsh reads a context at lookup.
  const group = chipGroupContext()

  const model = createChipModel(props, md, trees, group)
  bindChipKeys(model)

  const chip = <ChipRoot model={model} ripple={ripple} />

  if (!model.twoActions())
    return chip

  // Two focusable elements: the chip body and this remove button as its SIBLING (a pressable parent
  // is an a11y leaf on iOS, so a nested button would be unreachable); the wrapper is not accessible.
  return (
    <View style={{ position: 'relative', alignSelf: 'flex-start' }}>
      {chip}
      <ChipDeleteAction model={model} ripple={deleteRipple} />
    </View>
  )
}
