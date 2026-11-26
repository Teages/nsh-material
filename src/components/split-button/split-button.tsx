/**
 * The Split Button: the two-segment row. SplitButtonLayout draws two independent buttons
 * `between-space` apart, each with its own pill corners, inner-corner morph, border and elevation;
 * this file binds the context, builds the model and composes the two halves and the attached menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 */

import type { ButtonTokenContract } from '../button/tokens'
import type { SplitButtonTokenContract } from './tokens'
import type { SplitButtonProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { BUTTON_TOKENS } from '../button/tokens'
import { SplitButtonAction } from './action-button'
import { SplitButtonMenu } from './menu'
import { SplitButtonMenuTrigger } from './menu-trigger'
import { createSplitButtonModel } from './model'
import { SPLIT_BUTTON_TOKEN_NAME, SPLIT_BUTTON_TOKENS } from './tokens'

/** An action + menu-toggle split button. */
export function SplitButton(props: SplitButtonProps) {
  const tokens = useCompTokens<SplitButtonTokenContract>(SPLIT_BUTTON_TOKEN_NAME, SPLIT_BUTTON_TOKENS)
  /** The Button family's color/state/elevation rows, read one-way (no cycle). */
  const buttonTokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const md = useMaterialTheme()
  const model = createSplitButtonModel(props, { tokens, buttonTokens, md })

  return (
    <View
      class={`relative self-start ${props.class ?? ''}`}
      style={props.style}
    >
      {/* SplitButtonLayout: two independent buttons `between-space` apart, each
          with its own pill corners, inner-corner morph, border and elevation. */}
      <View
        style={{
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'stretch',
          columnGap: model.betweenSpace(),
        }}
      >
        <SplitButtonAction model={model} />
        <SplitButtonMenuTrigger model={model} />
      </View>
      <SplitButtonMenu model={model} />
    </View>
  )
}
