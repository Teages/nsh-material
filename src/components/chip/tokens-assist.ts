/**
 * `md.comp.assistChip.*`: the Assist chip's token contract and its value table.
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
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { ChipContainerTokenContract, ChipDisabledColorTokenContract, ChipFocusIndicatorTokenContract, ChipInteractionLabelTokenContract, ChipLabelTextTokenContract, ChipOutlineTokenContract, ChipStateLayerTokenContract } from './tokens-common'
import { colorRef } from '../../foundation/token/component-refs'
import { elevationRef, FOCUS_INDICATOR, labelTextColumns, PLAIN_CONTAINER, plainElevatedTail, plainFlatTail, stateOpacity } from './tokens-common'

/** `md.comp.assistChip.*` — the Assist chip's PUBLIC value contract. */
export interface AssistChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: {
    readonly container: { readonly elevation: ElevationRow }
    readonly outline: ChipOutlineTokenContract
    readonly focus: { readonly outline: { readonly color: AnimatedColor } }
    readonly disabled: { readonly outline: ChipDisabledColorTokenContract }
  }
  readonly elevated: {
    readonly container: { readonly elevation: ElevationRow, readonly color: StaticColor }
    readonly hover: { readonly container: { readonly elevation: ElevationRow } }
    readonly focus: { readonly container: { readonly elevation: ElevationRow } }
    readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    readonly disabled: {
      readonly container: {
        readonly elevation: ElevationRow
        readonly color: StaticColor
        readonly opacity: number
      }
    }
  }
  readonly labelText: ChipLabelTextTokenContract & { readonly color: AnimatedColor }
  readonly withIcon: {
    readonly icon: { readonly size: number, readonly color: StaticColor }
    readonly hover: { readonly icon: { readonly color: StaticColor } }
    readonly focus: { readonly icon: { readonly color: StaticColor } }
    readonly pressed: { readonly icon: { readonly color: StaticColor } }
    readonly dragged: { readonly icon: { readonly color: StaticColor } }
    readonly disabled: { readonly icon: ChipDisabledColorTokenContract }
  }
  /** COMPONENT EXTENSION: the general trailing slot — the hub publishes no assist trailing-icon row. */
  readonly withTrailingIcon: {
    readonly trailingIcon: { readonly color: StaticColor }
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: { readonly labelText: ChipDisabledColorTokenContract }
  readonly hover: ChipInteractionLabelTokenContract & {
    readonly stateLayer: ChipStateLayerTokenContract
  }
  readonly focus: ChipInteractionLabelTokenContract & {
    readonly indicator: ChipFocusIndicatorTokenContract
    readonly stateLayer: ChipStateLayerTokenContract
  }
  readonly pressed: ChipInteractionLabelTokenContract & {
    readonly stateLayer: ChipStateLayerTokenContract
  }
  readonly dragged: ChipInteractionLabelTokenContract & {
    readonly container: { readonly elevation: ElevationRow }
    readonly stateLayer: ChipStateLayerTokenContract
  }
}

/** The registration key IS the override address: `md.comp.assistChip.*`. */
export const ASSIST_CHIP_TOKEN_NAME = 'assistChip'

/** `md.comp.assistChip.*`: the Assist chip's token definitions. */
export const ASSIST_CHIP_TOKENS: ComponentDefaults<AssistChipTokenContract> = {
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
        color: colorRef('onSurface'),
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
    color: colorRef('onSurface'),
  },
  withIcon: {
    icon: {
      size: 18,
      color: colorRef('primary'),
    },
    hover: {
      icon: {
        color: colorRef('primary'),
      },
    },
    focus: {
      icon: {
        color: colorRef('primary'),
      },
    },
    pressed: {
      icon: {
        color: colorRef('primary'),
      },
    },
    dragged: {
      icon: {
        color: colorRef('primary'),
      },
    },
    disabled: {
      icon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  // COMPONENT EXTENSION (no hub assist trailing-icon row): the legacy
  // on-surface-variant slot, kept for the API's general trailing icon.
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
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('hover'),
    },
  },
  focus: {
    indicator: FOCUS_INDICATOR,
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('focus'),
    },
  },
  pressed: {
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('pressed'),
    },
  },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('dragged'),
    },
  },
}
