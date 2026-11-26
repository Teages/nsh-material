/**
 * The shared token defaults both TextField hub namespaces build from (the typescale columns, the
 * disabled pair and the typography rows).
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
 */

import type {
  ComponentDefaults,
  ComponentTokenNode,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  TextFieldDisabledColorTokenContract,
  TextFieldInputTextTokenContract,
  TextFieldLabelTextTokenContract,
  TextFieldSupportingTextTokenContract,
} from './tokens-contracts'
import { colorRef, columnsAt, typescaleColumns, typescaleRowFrom } from '../../foundation/token/component-refs'

const STATE_KEY = { hover: 'hover', focus: 'focus' } as const

export function stateOpacity(state: keyof typeof STATE_KEY) {
  return (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

export const FILLED_LABEL = columnsAt('labelText')
export const FILLED_INPUT = columnsAt('inputText')
export const FILLED_SUPPORTING = columnsAt('supportingText')
export const OUTLINED_LABEL = columnsAt('labelText')
export const OUTLINED_INPUT = columnsAt('inputText')
export const OUTLINED_SUPPORTING = columnsAt('supportingText')

/** `label-text.*`: body-large columns, on-surface-variant, populated body-small. */
export function labelTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldLabelTextTokenContract> {
  return {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('bodyLarge', pick),
    populated: {
      lineHeight: md => typescaleRowFrom(md, 'bodySmall').lineHeight,
      size: md => typescaleRowFrom(md, 'bodySmall').size,
    },
  }
}

/** `input-text.*`: body-large columns, on-surface, on-surface-variant sub-rows. */
export function inputTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldInputTextTokenContract> {
  return {
    color: colorRef('onSurface'),
    ...typescaleColumns('bodyLarge', pick),
    prefix: {
      color: colorRef('onSurfaceVariant'),
    },
    suffix: {
      color: colorRef('onSurfaceVariant'),
    },
    placeholder: {
      color: colorRef('onSurfaceVariant'),
    },
  }
}

/** `supporting-text.*`: body-small columns, on-surface-variant. */
export function supportingTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldSupportingTextTokenContract> {
  return {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('bodySmall', pick),
  }
}

/** One disabled content pair: on-surface at the given opacity. */
export function disabledPair(opacity: number): ComponentDefaults<TextFieldDisabledColorTokenContract> {
  return {
    color: colorRef('onSurface'),
    opacity,
  }
}
