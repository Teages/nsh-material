/**
 * The M3 Expressive text field's token definition: `md.comp.textFields.*` — the hub's ONE
 * `md.comp.text-fields` set (50 tokens), shared by the filled and the outlined variant.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {overview.md §M3 Expressive update,specs.md §Tokens & specs,accessibility.md}
 * - .agents/skills/material-design/tokens/data/text-fields.json (the 50 rows, transcribed)
 * - .agents/skills/material-implementation/source/androidx-material3/TextFieldDefaults.kt
 *   (`tonalColors` / `roundedShape`: androidx's Expressive opt-in)
 *
 * The baseline sets (./tokens-filled, ./tokens-outlined) stay the `appearance: "baseline"` rows;
 * this set is the default. What it changes: no active indicator, a `corner.medium` container whose
 * bottom corners round too, `surface-container` / `outline-variant` / `error-container` fills, an
 * inset 3dp focus indicator in place of a thickened underline or border, label-small floating
 * labels and supporting text, 16dp side padding beside icons as well, and a 2dp supporting gap.
 *
 * NOTE: the hub aliases the six `disabled.*.opacity` rows to
 * `md.sys.state.disabled.state-layer-opacity`, a row the sys tree does not publish (M3 has no
 * disabled state layer), so each is the 0.38 the hub resolves it to. `disabled.activeIndicator
 * .opacity` has no channel in a field without an indicator; it is transcribed for its address.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, SpacingToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  TextFieldIconTokenContract,
  TextFieldInputTextTokenContract,
  TextFieldSupportingTextTokenContract,
  TextFieldTypeTokenContract,
} from './tokens-contracts'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { stateOpacity } from './tokens-shared'

/** The hub's `md.comp.text-fields` registration key (`comp.textFields.*`). */
export const EXPRESSIVE_TEXT_FIELD_TOKEN_NAME = 'textFields'

/** `label-text.*`: label-small (the floating label) plus the placeholder-less resting row. */
export interface ExpressiveTextFieldLabelTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
  /** `label-text.without-placeholder.*`: the resting label of a field without a hint, body-large. */
  readonly withoutPlaceholder: TextFieldTypeTokenContract
}

/** `supporting-text.*`: the row, its colour and the two layout rows the hub nests under it. */
export interface ExpressiveTextFieldSupportingTextTokenContract
  extends TextFieldSupportingTextTokenContract {
  /** `supporting-text.padding.horizontal`. */
  readonly padding: { readonly horizontal: number }
  /** `supporting-text.gap.horizontal`: the character counter's gap. */
  readonly gap: { readonly horizontal: number }
}

/** `md.comp.textFields.*` — the M3 Expressive text field's public value contract. */
export interface ExpressiveTextFieldTokenContract {
  /** The one filled-only row. */
  readonly filled: {
    readonly container: {
      readonly color: StaticColor
    }
  }
  readonly container: {
    /** `md.sys.shape.corner.medium`. */
    readonly shape: CornerToken
    readonly minHeight: number
  }
  /** The outlined stroke, at rest, hovered and disabled (focus draws the indicator instead). */
  readonly outline: {
    readonly color: StaticColor
    readonly width: number
  }
  readonly inputText: TextFieldInputTextTokenContract
  readonly labelText: ExpressiveTextFieldLabelTextTokenContract
  readonly supportingText: ExpressiveTextFieldSupportingTextTokenContract
  readonly leadingIcon: TextFieldIconTokenContract
  readonly trailingIcon: TextFieldIconTokenContract
  readonly caret: {
    readonly color: StaticColor
  }
  /** `state-layer.color`: the hover and focus layer over either container. */
  readonly stateLayer: {
    readonly color: StaticColor
  }
  readonly disabled: {
    readonly activeIndicator: { readonly opacity: number }
    readonly labelText: { readonly opacity: number }
    readonly inputText: { readonly opacity: number }
    readonly supportingText: { readonly opacity: number }
    readonly leadingIcon: { readonly opacity: number }
    readonly trailingIcon: { readonly opacity: number }
    /** `disabled.container.opacity`: the filled container at rest. */
    readonly container: { readonly opacity: number }
  }
  readonly focused: {
    readonly stateLayer: { readonly opacity: number }
    readonly indicator: {
      readonly color: StaticColor
      /** The sys `focus-indicator.thickness` it aliases; `null` = the theme draws no ring. */
      readonly thickness: number | null
      readonly outline: {
        /** The sys `focus-indicator.inner-offset` it aliases: the ring sits inside the edge. */
        readonly offset: number | null
      }
    }
  }
  readonly hovered: {
    readonly stateLayer: { readonly opacity: number }
  }
  readonly error: {
    /** `error.container.color` (the filled fill) and `error.container.outline` (the stroke). */
    readonly container: {
      readonly color: StaticColor
      readonly outline: StaticColor
    }
    readonly labelText: { readonly color: AnimatedColor }
    readonly inputText: {
      readonly color: AnimatedColor
      readonly placeholder: { readonly color: StaticColor }
    }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly caret: { readonly color: StaticColor }
    /** `error.state-layer.color`: `on-error`, the layer over the error container. */
    readonly stateLayer: { readonly color: StaticColor }
  }
  /** `with-input-text.padding.vertical`: the top + bottom padding of a label-less field. */
  readonly withInputText: {
    readonly padding: { readonly vertical: number }
  }
  readonly padding: {
    readonly horizontal: number
    readonly vertical: number
  }
  readonly gap: {
    /** Between an icon and the text. */
    readonly horizontal: number
    /** `gap.container-supporting-text`: the supporting row's top padding. */
    readonly containerSupportingText: number
  }
}

/** A reference to one `md.sys.measurement.<name>` spacing row. */
function spacingRef(name: SpacingToken) {
  return (md: BaseTheme) => md.sys.measurement[name]
}

/** `md.comp.textFields.*` — the M3 Expressive text field's token definitions. */
export const EXPRESSIVE_TEXT_FIELD_TOKENS: ComponentDefaults<ExpressiveTextFieldTokenContract> = {
  filled: {
    container: {
      color: colorRef('surfaceContainer'),
    },
  },
  container: {
    shape: 'medium',
    minHeight: 56,
  },
  outline: {
    color: colorRef('outlineVariant'),
    width: 1,
  },
  inputText: {
    color: colorRef('onSurface'),
    ...typescaleColumns('bodyLarge', columnsAt('inputText')),
    placeholder: {
      color: colorRef('onSurfaceVariant'),
    },
    prefix: {
      color: colorRef('onSurface'),
    },
    suffix: {
      color: colorRef('onSurface'),
    },
  },
  labelText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('labelSmall', columnsAt('labelText')),
    withoutPlaceholder: typescaleColumns(
      'bodyLarge',
      columnsAt('labelText', 'withoutPlaceholder'),
    ),
  },
  supportingText: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('labelSmall', columnsAt('supportingText')),
    padding: {
      horizontal: spacingRef('space200'),
    },
    gap: {
      horizontal: spacingRef('space200'),
    },
  },
  leadingIcon: {
    color: colorRef('onSurfaceVariant'),
    size: 24,
  },
  trailingIcon: {
    color: colorRef('onSurfaceVariant'),
    size: 24,
  },
  caret: {
    color: colorRef('primary'),
  },
  stateLayer: {
    color: colorRef('onSurface'),
  },
  disabled: {
    activeIndicator: {
      opacity: 0.38,
    },
    labelText: {
      opacity: 0.38,
    },
    inputText: {
      opacity: 0.38,
    },
    supportingText: {
      opacity: 0.38,
    },
    leadingIcon: {
      opacity: 0.38,
    },
    trailingIcon: {
      opacity: 0.38,
    },
    container: {
      opacity: 0.1,
    },
  },
  focused: {
    stateLayer: {
      opacity: stateOpacity('focus'),
    },
    indicator: {
      color: colorRef('primary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.innerOffset,
      },
    },
  },
  hovered: {
    stateLayer: {
      opacity: stateOpacity('hover'),
    },
  },
  error: {
    container: {
      color: colorRef('errorContainer'),
      outline: colorRef('error'),
    },
    labelText: {
      color: colorRef('error'),
    },
    inputText: {
      color: colorRef('onSurface'),
      placeholder: {
        color: colorRef('onSurfaceVariant'),
      },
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
    stateLayer: {
      color: colorRef('onError'),
    },
  },
  withInputText: {
    padding: {
      vertical: spacingRef('space200'),
    },
  },
  padding: {
    horizontal: spacingRef('space200'),
    vertical: spacingRef('space100'),
  },
  gap: {
    horizontal: spacingRef('space200'),
    containerSupportingText: spacingRef('space25'),
  },
}
