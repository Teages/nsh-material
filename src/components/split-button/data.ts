/**
 * The Split Button's resolvers over the token tree: its colors, read one-way from the Button
 * family's rows (the hub publishes no split-button color set), plus the platform flag its ink
 * chooses by.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ButtonTokenContract } from '../button/tokens'
import type { SplitButtonVariant } from './types'

import { platform } from 'nsh'
import { withAlpha } from '../../foundation/style'

/** Android draws the native ripple; other platforms render the ink. */
export const IS_ANDROID = platform.os === 'android'

/**
 * The SplitButton's colors, read one-way from the Button family's tree
 * (`md.comp.button.<variant>.*`) — null = transparent.
 */
export function splitButtonColors(
  variant: SplitButtonVariant,
  state: { disabled?: boolean } = {},
  tokens: ComponentTokenTree<ButtonTokenContract>,
): { container: string | null, content: string, stateLayer: string, outline: AnimatedColor | null } {
  const row = tokens[variant]
  if (state.disabled) {
    const container = row.disabled.container.color()
    return {
      container:
        container === null
          ? null
          : withAlpha(container, row.disabled.container.opacity()),
      content: withAlpha(row.disabled.labelText.color(), row.disabled.labelText.opacity()),
      // Unused while disabled (the engine skips hover/focus/active).
      stateLayer: row.hovered.stateLayer.color(),
      outline: row.disabled.outline.color(),
    }
  }
  const outline = row.outline.color()
  return {
    container: row.container.color(),
    content: row.labelText.color(),
    stateLayer: row.hovered.stateLayer.color(),
    outline,
  }
}
