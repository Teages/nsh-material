/**
 * The filled text field's token definitions: `md.comp.filledTextField.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-3/references/androidx-material3/TextField.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/FilledTextFieldTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { FilledTextFieldTokenContract } from './tokens-contracts'
import { colorRef } from '../../foundation/token/component-refs'
import {
  disabledPair,
  FILLED_INPUT,
  FILLED_LABEL,
  FILLED_SUPPORTING,
  inputTextDefaults,
  labelTextDefaults,
  stateOpacity,
  supportingTextDefaults,
} from './tokens-shared'

/** The hub's `md.comp.filled-text-field` registration key. */
export const FILLED_TEXT_FIELD_TOKEN_NAME = 'filledTextField'

/** `md.comp.filledTextField.*` — the Filled text field's token definitions. */
export const FILLED_TEXT_FIELD_TOKENS: ComponentDefaults<FilledTextFieldTokenContract> = {
  container: {
    color: colorRef('surfaceContainerHighest'),
    height: 56,
    // md.sys.shape.corner.extra-small.top — the sys tree models `extraSmall`; the renderer
    // squares the filled bottom corners.
    shape: 'extraSmall',
  },
  density: {
    dense: {
      containerHeight: 48,
      verticalPadding: 4,
    },
  },
  labelText: labelTextDefaults(FILLED_LABEL),
  leadingIcon: {
    color: colorRef('onSurfaceVariant'),
    size: 24,
  },
  trailingIcon: {
    color: colorRef('onSurfaceVariant'),
    size: 24,
  },
  activeIndicator: {
    height: 1,
    color: colorRef('onSurfaceVariant'),
  },
  supportingText: supportingTextDefaults(FILLED_SUPPORTING),
  inputText: inputTextDefaults(FILLED_INPUT),
  caret: {
    color: colorRef('primary'),
  },
  disabled: {
    container: {
      color: colorRef('onSurface'),
      opacity: 0.04,
    },
    labelText: disabledPair(0.38),
    leadingIcon: disabledPair(0.38),
    trailingIcon: disabledPair(0.38),
    supportingText: disabledPair(0.38),
    inputText: disabledPair(0.38),
    activeIndicator: {
      height: 1,
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  hover: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('hover'),
    },
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    inputText: {
      color: colorRef('onSurface'),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
    },
    activeIndicator: {
      height: 1,
      color: colorRef('onSurface'),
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
    inputText: {
      color: colorRef('onSurface'),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
    },
    activeIndicator: {
      height: 2,
      color: colorRef('primary'),
      // NOTE: `focus.activeIndicator.thickness` reads `md.sys.state.focus-indicator.thickness`,
      // null in the pinned snapshot; an assigned value wins over the 2dp height row.
      thickness: md => md.sys.state.focusIndicator.thickness,
    },
  },
  error: {
    activeIndicator: {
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
      activeIndicator: {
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
      activeIndicator: {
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
      stateLayer: {
        color: colorRef('onSurface'),
        opacity: stateOpacity('hover'),
      },
    },
  },
}
