/**
 * `Fab`: the icon-only or labeled action, plus the controlled expand/collapse form.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/extended-fab/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { ExtendedFabTokenContract, FabSpecTokenContract } from './tokens-contracts'
import type { FabProps } from './types'

import { createMotion, effect, LayoutAnimation } from 'nsh'
import { layoutAnimationAllowed, springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { FabControl } from './control'
import { createFabModel } from './model'
import { fabExpandLayoutSpring } from './motion'
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
} from './tokens'
import { FabTooltip } from './tooltip'

/** The screen's most important action, floating above the content. */
export function Fab(props: FabProps) {
  const ripple = createRipple()
  const press = createMotion()
  /** Bound in the body: a context lookup happens once, so this must not be inline JSX. */
  const tokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const md = useMaterialTheme()
  const extended = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )
  const model = createFabModel(props, tokens, extended)

  // Announce the frame change BEFORE the caller's commit lands: a
  // layout-animation command LEADS the batch it lands in.
  let prevExpanded = props.expanded
  effect(() => {
    const expanded = props.expanded
    if (expanded === undefined || expanded === prevExpanded)
      return
    prevExpanded = expanded
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(fabExpandLayoutSpring(md))
  })

  let labelMounted = model.labeled()
  effect(() => {
    let alive = true
    const want = model.labeled()
    const fade = springPresetFrom(md, 'fastEffects')
    if (want) {
      labelMounted = true
      model.labelShown.set(true)
      void springTo(model.labelOpacity, 1, fade)
    }
    else if (labelMounted) {
      void springTo(model.labelOpacity, 0, fade).then(({ finished }) => {
        if (!alive || !finished || model.labeled())
          return
        labelMounted = false
        model.labelShown.set(false)
      })
    }
    return () => {
      alive = false
    }
  })

  return (
    <FabTooltip
      label={model.tooltipLabel}
      reveal={() => model.focused()}
      testID={props.testID}
    >
      <FabControl md={md} model={model} press={press} ripple={ripple} />
    </FabTooltip>
  )
}
