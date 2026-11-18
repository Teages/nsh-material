/**
 * The TextField family's component tokens: the hub prints two independent sets, so the family owns
 * `md.comp.filledTextField.*` and `md.comp.outlinedTextField.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
 *
 * NOTE: no disabled prefix/suffix/caret rows exist — those borrow `disabled.inputText.*` and the
 * enabled caret row; outlined publishes no state-layer rows (`stateLayer` is null) and filled no
 * `error.container`/disabled container row, so the enabled fill carries.
 * NOTE: `focus.activeIndicator.thickness` reads `md.sys.state.focus-indicator.thickness`, null in
 * the pinned snapshot; an assigned value wins over the 2dp height row.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { colorRef, columnsAt, typescaleColumns, typescaleRowFrom } from '../../foundation/token/component-refs'

/** The hub's `md.comp.filled-text-field` registration key. */
export const FILLED_TEXT_FIELD_TOKEN_NAME = 'filledTextField'
/** The hub's `md.comp.outlined-text-field` registration key. */
export const OUTLINED_TEXT_FIELD_TOKEN_NAME = 'outlinedTextField'

/** One hub typography row: the five columns plus the derived `type` aggregate. */
export interface TextFieldTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/** The hub's `label-text.*` row plus the `populated` size/line-height pair. */
export interface TextFieldLabelTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
  readonly populated: { readonly lineHeight: number, readonly size: number }
}

/** The hub's `input-text.*` row plus the prefix/suffix/placeholder sub-rows. */
export interface TextFieldInputTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
  readonly prefix: { readonly color: AnimatedColor }
  readonly suffix: { readonly color: AnimatedColor }
  readonly placeholder: { readonly color: StaticColor }
}

/** The hub's `supporting-text.*` row. */
export interface TextFieldSupportingTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
}

export interface TextFieldIconTokenContract {
  readonly color: StaticColor
  readonly size: number
}

/**
 * NOTE: guidelines.md §Density publishes no numeric row; androidx's sample documents it as a
 * smaller content padding (TextField.kt:133-135) — 48dp target, 4dp vertical padding.
 */
export interface TextFieldDensityTokenContract {
  readonly dense: {
    readonly containerHeight: number
    readonly verticalPadding: number
  }
}

/** One disabled color + opacity pair; the renderer composes them with `withAlpha`. */
export interface TextFieldDisabledColorTokenContract {
  readonly color: StaticColor
  readonly opacity: number
}

export interface FilledActiveIndicatorTokenContract {
  readonly height: number
  readonly color: AnimatedColor
}

/** `md.comp.filledTextField.*` — the Filled text field's public value contract. */
export interface FilledTextFieldTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly height: number
    readonly shape: CornerToken
  }
  readonly density: TextFieldDensityTokenContract
  readonly labelText: TextFieldLabelTextTokenContract
  readonly leadingIcon: TextFieldIconTokenContract
  readonly trailingIcon: TextFieldIconTokenContract
  readonly activeIndicator: FilledActiveIndicatorTokenContract
  readonly supportingText: TextFieldSupportingTextTokenContract
  readonly inputText: TextFieldInputTextTokenContract
  readonly caret: { readonly color: StaticColor }
  readonly disabled: {
    readonly container: TextFieldDisabledColorTokenContract
    readonly labelText: TextFieldDisabledColorTokenContract
    readonly leadingIcon: TextFieldDisabledColorTokenContract
    readonly trailingIcon: TextFieldDisabledColorTokenContract
    readonly supportingText: TextFieldDisabledColorTokenContract
    readonly inputText: TextFieldDisabledColorTokenContract
    readonly activeIndicator: {
      readonly height: number
      readonly color: StaticColor
      readonly opacity: number
    }
  }
  readonly hover: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly activeIndicator: FilledActiveIndicatorTokenContract
  }
  readonly focus: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly activeIndicator: FilledActiveIndicatorTokenContract & {
      /** Null in the pinned snapshot; the 2dp height row is what draws. */
      readonly thickness: number | null
    }
  }
  readonly error: {
    readonly activeIndicator: { readonly color: AnimatedColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly focus: {
      readonly activeIndicator: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
      readonly caret: { readonly color: StaticColor }
    }
    readonly hover: {
      readonly activeIndicator: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
      readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    }
  }
}

/** `md.comp.outlinedTextField.*` — the Outlined text field's public value contract. */
export interface OutlinedTextFieldTokenContract {
  readonly container: {
    readonly height: number
    readonly shape: CornerToken
  }
  readonly density: TextFieldDensityTokenContract
  readonly outline: {
    readonly width: number
    /** Static: the Canvas `strokeStyle` (and the disabled `withAlpha` input). */
    readonly color: StaticColor
  }
  readonly labelText: TextFieldLabelTextTokenContract
  readonly leadingIcon: TextFieldIconTokenContract
  readonly trailingIcon: TextFieldIconTokenContract
  readonly supportingText: TextFieldSupportingTextTokenContract
  readonly inputText: TextFieldInputTextTokenContract
  readonly caret: { readonly color: StaticColor }
  readonly disabled: {
    readonly labelText: TextFieldDisabledColorTokenContract
    readonly leadingIcon: TextFieldDisabledColorTokenContract
    readonly trailingIcon: TextFieldDisabledColorTokenContract
    readonly outline: {
      readonly width: number
      readonly color: StaticColor
      readonly opacity: number
    }
    readonly supportingText: TextFieldDisabledColorTokenContract
    readonly inputText: TextFieldDisabledColorTokenContract
  }
  readonly hover: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly outline: { readonly width: number, readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
  }
  readonly focus: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly outline: { readonly width: number, readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
  }
  readonly error: {
    readonly outline: { readonly color: StaticColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly focus: {
      readonly outline: { readonly color: StaticColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
      readonly caret: { readonly color: StaticColor }
    }
    readonly hover: {
      readonly outline: { readonly color: StaticColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
    }
  }
}

const STATE_KEY = { hover: 'hover', focus: 'focus' } as const

function stateOpacity(state: keyof typeof STATE_KEY) {
  return (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

const FILLED_LABEL = columnsAt('labelText')
const FILLED_INPUT = columnsAt('inputText')
const FILLED_SUPPORTING = columnsAt('supportingText')
const OUTLINED_LABEL = columnsAt('labelText')
const OUTLINED_INPUT = columnsAt('inputText')
const OUTLINED_SUPPORTING = columnsAt('supportingText')

/** `label-text.*`: body-large columns, on-surface-variant, populated body-small. */
function labelTextDefaults(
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
function inputTextDefaults(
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
function supportingTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldSupportingTextTokenContract> {
  return {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('bodySmall', pick),
  }
}

/** One disabled content pair: on-surface at the given opacity. */
function disabledPair(opacity: number): ComponentDefaults<TextFieldDisabledColorTokenContract> {
  return {
    color: colorRef('onSurface'),
    opacity,
  }
}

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
