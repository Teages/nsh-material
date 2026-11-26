/**
 * The outlined text field's token definitions: `md.comp.outlinedTextField.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/OutlinedTextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/OutlinedTextFieldTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { OutlinedTextFieldTokenContract } from './tokens-contracts'
import { colorRef } from '../../foundation/token/component-refs'
import {
  disabledPair,
  inputTextDefaults,
  labelTextDefaults,
  OUTLINED_INPUT,
  OUTLINED_LABEL,
  OUTLINED_SUPPORTING,
  supportingTextDefaults,
} from './tokens-shared'

/** The hub's `md.comp.outlined-text-field` registration key. */
export const OUTLINED_TEXT_FIELD_TOKEN_NAME = 'outlinedTextField'

/** `md.comp.outlinedTextField.*` — the Outlined text field's token definitions. */
export const OUTLINED_TEXT_FIELD_TOKENS: ComponentDefaults<OutlinedTextFieldTokenContract> = {
  container: {
    height: 56,
    shape: 'extraSmall',
  },
  density: {
    dense: {
      containerHeight: 48,
      verticalPadding: 4,
    },
  },
  outline: {
    width: 1,
    color: colorRef('outline'),
  },
  labelText: labelTextDefaults(OUTLINED_LABEL),
  leadingIcon: {
    color: colorRef('onSurfaceVariant'),
    size: 24,
  },
  trailingIcon: {
    color: colorRef('onSurfaceVariant'),
    size: 24,
  },
  supportingText: supportingTextDefaults(OUTLINED_SUPPORTING),
  inputText: inputTextDefaults(OUTLINED_INPUT),
  caret: {
    color: colorRef('primary'),
  },
  disabled: {
    labelText: disabledPair(0.38),
    leadingIcon: disabledPair(0.38),
    trailingIcon: disabledPair(0.38),
    outline: {
      width: 1,
      color: colorRef('onSurface'),
      opacity: 0.12,
    },
    supportingText: disabledPair(0.38),
    inputText: disabledPair(0.38),
  },
  hover: {
    labelText: {
      color: colorRef('onSurface'),
    },
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    outline: {
      width: 1,
      color: colorRef('onSurface'),
    },
    inputText: {
      color: colorRef('onSurface'),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
    },
  },
  focus: {
    labelText: {
      color: colorRef('primary'),
    },
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    outline: {
      width: 3,
      color: colorRef('primary'),
    },
    inputText: {
      color: colorRef('onSurface'),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
    },
  },
  error: {
    outline: {
      color: colorRef('error'),
    },
    labelText: {
      color: colorRef('error'),
    },
    inputText: {
      color: colorRef('onSurface'),
    },
    supportingText: {
      color: colorRef('error'),
    },
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    trailingIcon: {
      color: colorRef('error'),
    },
    focus: {
      outline: {
        color: colorRef('error'),
      },
      labelText: {
        color: colorRef('error'),
      },
      inputText: {
        color: colorRef('onSurface'),
      },
      supportingText: {
        color: colorRef('error'),
      },
      leadingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
      trailingIcon: {
        color: colorRef('error'),
      },
      caret: {
        color: colorRef('error'),
      },
    },
    hover: {
      outline: {
        color: colorRef('onErrorContainer'),
      },
      labelText: {
        color: colorRef('onErrorContainer'),
      },
      inputText: {
        color: colorRef('onSurface'),
      },
      supportingText: {
        color: colorRef('error'),
      },
      leadingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
      trailingIcon: {
        color: colorRef('onErrorContainer'),
      },
    },
  },
}
