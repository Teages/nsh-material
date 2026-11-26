/**
 * `md.comp.inputChip.*`: the Input chip's value table.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { InputChipTokenContract } from './tokens-input'
import { colorRef } from '../../foundation/token/component-refs'
import { elevationRef, FOCUS_INDICATOR, labelTextColumns, PLAIN_CONTAINER } from './tokens-common'
import { inputLeadingIconInteraction, inputSelectionRows, inputTrailingIconInteraction } from './tokens-selection-rows'

export const INPUT_CHIP_TOKENS: ComponentDefaults<InputChipTokenContract> = {
  container: {
    ...PLAIN_CONTAINER,
    elevation: elevationRef('level0'),
  },
  unselected: {
    ...inputSelectionRows('unselected'),
    outline: {
      color: colorRef('outlineVariant'),
      width: 1,
    },
    focus: {
      ...inputSelectionRows('unselected').focus,
      outline: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  },
  selected: {
    ...inputSelectionRows('selected'),
    container: {
      color: colorRef('secondaryContainer'),
    },
    outline: { width: 0 },
  },
  labelText: labelTextColumns(),
  withLeadingIcon: {
    ...inputLeadingIconInteraction(),
    leadingIcon: { size: 18 },
    hover: inputLeadingIconInteraction(),
    focus: inputLeadingIconInteraction(),
    pressed: inputLeadingIconInteraction(),
    dragged: inputLeadingIconInteraction(),
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  withTrailingIcon: {
    ...inputTrailingIconInteraction(),
    trailingIcon: { size: 18 },
    hover: inputTrailingIconInteraction(),
    focus: inputTrailingIconInteraction(),
    pressed: inputTrailingIconInteraction(),
    dragged: inputTrailingIconInteraction(),
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  disabled: {
    unselected: {
      outline: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
    selected: {
      container: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    leadingIcon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    trailingIcon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  withAvatar: {
    avatar: { size: 24, shape: 'full' },
    disabled: {
      avatar: { opacity: 0.38 },
    },
  },
  focus: { indicator: FOCUS_INDICATOR },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
  },
}
