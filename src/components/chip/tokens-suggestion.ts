/**
 * `md.comp.suggestionChip.*`: the Suggestion chip's token contract and its value table.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { AnimatedColor, ComponentDefaults, StaticColor } from '../../foundation/token/component-tokens'
import type { AssistChipTokenContract } from './tokens-assist'
import type { ChipContainerTokenContract, ChipDisabledColorTokenContract, ChipLabelTextTokenContract } from './tokens-common'
import { colorRef } from '../../foundation/token/component-refs'
import {
  elevationRef,
  FOCUS_INDICATOR,
  labelTextColumns,
  PLAIN_CONTAINER,
  plainElevatedTail,
  plainFlatTail,
  stateOpacity,
} from './tokens-common'

/** `md.comp.suggestionChip.*`: assist's rows, with the leading slot named `with-leading-icon.*`. */
export interface SuggestionChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: AssistChipTokenContract['flat']
  readonly elevated: AssistChipTokenContract['elevated']
  readonly labelText: ChipLabelTextTokenContract & { readonly color: AnimatedColor }
  readonly withLeadingIcon: {
    readonly leadingIcon: { readonly size: number, readonly color: StaticColor }
    readonly hover: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly focus: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly pressed: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly dragged: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  /** COMPONENT EXTENSION: the general trailing slot (no hub suggestion row). */
  readonly withTrailingIcon: AssistChipTokenContract['withTrailingIcon']
  readonly disabled: AssistChipTokenContract['disabled']
  readonly hover: AssistChipTokenContract['hover']
  readonly focus: AssistChipTokenContract['focus']
  readonly pressed: AssistChipTokenContract['pressed']
  readonly dragged: AssistChipTokenContract['dragged']
}

/** `md.comp.suggestion-chip` → `md.comp.suggestionChip.*`. */
export const SUGGESTION_CHIP_TOKEN_NAME = 'suggestionChip'

/** `md.comp.suggestionChip.*`: assist's shape with on-surface-variant content. */
export const SUGGESTION_CHIP_TOKENS: ComponentDefaults<SuggestionChipTokenContract> = {
  container: PLAIN_CONTAINER,
  flat: {
    container: {
      elevation: elevationRef('level0'),
    },
    // The hub's Aug 2024 stroke update: the flat outline is OUTLINE-VARIANT, not outline.
    outline: {
      color: colorRef('outlineVariant'),
      width: 1,
    },
    focus: {
      outline: {
        color: colorRef('onSurfaceVariant'),
      },
    },
    ...plainFlatTail(),
  },
  elevated: {
    container: {
      elevation: elevationRef('level1'),
      color: colorRef('surfaceContainerLow'),
    },
    ...plainElevatedTail(),
  },
  labelText: {
    ...labelTextColumns(),
    color: colorRef('onSurfaceVariant'),
  },
  withLeadingIcon: {
    leadingIcon: {
      size: 18,
      color: colorRef('primary'),
    },
    hover: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    focus: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    pressed: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    dragged: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  // COMPONENT EXTENSION (no hub suggestion trailing row).
  withTrailingIcon: {
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  disabled: {
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  hover: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('hover'),
    },
  },
  focus: {
    indicator: FOCUS_INDICATOR,
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('focus'),
    },
  },
  pressed: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('pressed'),
    },
  },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('dragged'),
    },
  },
}
