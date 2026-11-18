/**
 * The Chip family's component tokens: four hub sets, each its own `comp.*` namespace.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 *
 * NOTE: assist/suggestion `selected` has no rows of its own — the legacy "styles as a selected filter
 * chip" borrow reads filterChip's selected/unselected COLOURS while keeping the set's own form ladder.
 * NOTE: neither set publishes a trailing-icon row, so the API's general trailing slot reads the
 * COMPONENT-EXTENSION `withTrailingIcon.*` rows.
 * NOTE: the hub's shadow-color / surface-tint / superseded generic rows are never emitted (the shadow
 * follows the tinted md.sys.elevation rows), and `dragged.*` stays addressable with no consumer — nsh
 * has no drag interaction.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import { colorRef, columnsAt, elevationRef as sharedElevationRef, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** The registration key IS the override address: `md.comp.assistChip.*`. */
export const ASSIST_CHIP_TOKEN_NAME = 'assistChip'
/** `md.comp.filter-chip` → `md.comp.filterChip.*`. */
export const FILTER_CHIP_TOKEN_NAME = 'filterChip'
/** `md.comp.input-chip` → `md.comp.inputChip.*`. */
export const INPUT_CHIP_TOKEN_NAME = 'inputChip'
/** `md.comp.suggestion-chip` → `md.comp.suggestionChip.*`. */
export const SUGGESTION_CHIP_TOKEN_NAME = 'suggestionChip'

/**
 * The hub's `label-text` row: five columns plus the `type` aggregate the renderer hands the Text
 * (every chip set prints label-large).
 */
export interface ChipLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One interaction row's state layer (`<state>.state-layer.*`). */
export interface ChipStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

/** `container.{shape,height}` — the 32dp corner-small frame (all four sets). */
export interface ChipContainerTokenContract {
  /** `md.sys.shape.corner.*` — resolved through `cornerRadius`. */
  readonly shape: CornerToken
  readonly height: number
}

/** One outline row: the `borderColor` slot and the stroke width. */
export interface ChipOutlineTokenContract {
  /** The View `borderColor` slot (animatable). */
  readonly color: AnimatedColor
  readonly width: number
}

/**
 * The hub's `focus.indicator.*` rows. A `null` thickness/offset means the pinned sys rows publish no
 * value; the renderer falls back to the specs.md 3dp / 2dp.
 */
export interface ChipFocusIndicatorTokenContract {
  /** Static: the native static outline color slot. */
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** One disabled colour + opacity pair (composed with `withAlpha` at the consuming site). */
export interface ChipDisabledColorTokenContract {
  /** Static: composed through `withAlpha` at the consuming site. */
  readonly color: StaticColor
  readonly opacity: number
}

/** One interaction row's label color (`<state>.label-text.color`). */
export interface ChipInteractionLabelTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
}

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

/** One selection state's interaction rows (`<selection>.<state>.*`). */
export interface ChipSelectionInteractionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly stateLayer: ChipStateLayerTokenContract
}

/** One selection state's full row set (filter). */
export interface FilterChipSelectionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly hover: ChipSelectionInteractionTokenContract
  readonly focus: ChipSelectionInteractionTokenContract
  readonly pressed: ChipSelectionInteractionTokenContract
  readonly dragged: ChipSelectionInteractionTokenContract
}

/** One selection state's icon rows (`with-leading-icon.<selection>.*`). */
export interface FilterChipLeadingIconRowTokenContract {
  readonly leadingIcon: { readonly color: StaticColor }
}

/** One selection state's trailing-icon rows. */
export interface FilterChipTrailingIconRowTokenContract {
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The four interaction states of one selection's icon row. */
export interface FilterChipIconInteractionTokenContract {
  readonly hover: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly focus: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly pressed: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly dragged: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
}

/** `md.comp.filterChip.*` — the Filter chip's PUBLIC value contract. */
export interface FilterChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: {
    readonly container: { readonly elevation: ElevationRow }
    readonly unselected: {
      readonly outline: ChipOutlineTokenContract
      readonly hover: { readonly container: { readonly elevation: ElevationRow } }
      readonly focus: {
        readonly outline: { readonly color: AnimatedColor }
        readonly container: { readonly elevation: ElevationRow }
      }
      readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    }
    readonly selected: {
      readonly container: { readonly color: StaticColor }
      readonly outline: { readonly width: number }
      readonly hover: { readonly container: { readonly elevation: ElevationRow } }
      readonly focus: { readonly container: { readonly elevation: ElevationRow } }
      readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    }
    readonly disabled: {
      readonly unselected: { readonly outline: ChipDisabledColorTokenContract }
      readonly selected: { readonly container: ChipDisabledColorTokenContract }
    }
  }
  readonly elevated: {
    readonly container: { readonly elevation: ElevationRow }
    readonly unselected: { readonly container: { readonly color: StaticColor } }
    readonly selected: { readonly container: { readonly color: StaticColor } }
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
  readonly labelText: ChipLabelTextTokenContract
  readonly unselected: FilterChipSelectionTokenContract
  readonly selected: FilterChipSelectionTokenContract
  readonly withIcon: { readonly icon: { readonly size: number } }
  readonly withLeadingIcon: FilterChipIconInteractionTokenContract & {
    readonly selected: FilterChipLeadingIconRowTokenContract
    readonly unselected: FilterChipLeadingIconRowTokenContract
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  readonly withTrailingIcon: {
    readonly selected: FilterChipTrailingIconRowTokenContract
    readonly unselected: FilterChipTrailingIconRowTokenContract
    readonly hover: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly focus: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly pressed: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly dragged: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: { readonly labelText: ChipDisabledColorTokenContract }
  readonly focus: { readonly indicator: ChipFocusIndicatorTokenContract }
  readonly dragged: { readonly container: { readonly elevation: ElevationRow } }
}

/** One selection state's interaction rows (input). */
export interface InputChipSelectionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly hover: ChipSelectionInteractionTokenContract
  readonly focus: ChipSelectionInteractionTokenContract
  readonly pressed: ChipSelectionInteractionTokenContract
  readonly dragged: ChipSelectionInteractionTokenContract
}

/** One selection state's leading-icon rows. */
export interface InputChipLeadingIconRowTokenContract {
  readonly leadingIcon: { readonly color: StaticColor }
}

/** One selection state's trailing-icon rows. */
export interface InputChipTrailingIconRowTokenContract {
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The four interaction states of one selection's leading-icon row. */
export interface InputChipLeadingIconInteractionTokenContract {
  readonly hover: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly focus: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly pressed: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly dragged: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
}

/** The four interaction states of one selection's trailing-icon row. */
export interface InputChipTrailingIconInteractionTokenContract {
  readonly hover: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly focus: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly pressed: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly dragged: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
}

/** `md.comp.inputChip.*` — the Input chip's PUBLIC value contract. */
export interface InputChipTokenContract {
  readonly container: ChipContainerTokenContract & { readonly elevation: ElevationRow }
  readonly unselected: InputChipSelectionTokenContract & {
    readonly outline: ChipOutlineTokenContract
    readonly focus: ChipSelectionInteractionTokenContract & {
      readonly outline: { readonly color: AnimatedColor }
    }
  }
  readonly selected: InputChipSelectionTokenContract & {
    readonly container: { readonly color: StaticColor }
    readonly outline: { readonly width: number }
  }
  readonly labelText: ChipLabelTextTokenContract
  readonly withLeadingIcon: InputChipLeadingIconInteractionTokenContract & {
    readonly leadingIcon: { readonly size: number }
    readonly selected: InputChipLeadingIconRowTokenContract
    readonly unselected: InputChipLeadingIconRowTokenContract
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  readonly withTrailingIcon: InputChipTrailingIconInteractionTokenContract & {
    readonly trailingIcon: { readonly size: number }
    readonly selected: InputChipTrailingIconRowTokenContract
    readonly unselected: InputChipTrailingIconRowTokenContract
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: {
    readonly unselected: { readonly outline: ChipDisabledColorTokenContract }
    readonly selected: { readonly container: ChipDisabledColorTokenContract }
    readonly labelText: ChipDisabledColorTokenContract
    readonly leadingIcon: ChipDisabledColorTokenContract
    readonly trailingIcon: ChipDisabledColorTokenContract
  }
  readonly withAvatar: {
    readonly avatar: { readonly size: number, readonly shape: CornerToken | 'full' }
    readonly disabled: { readonly avatar: { readonly opacity: number } }
  }
  readonly focus: { readonly indicator: ChipFocusIndicatorTokenContract }
  readonly dragged: { readonly container: { readonly elevation: ElevationRow } }
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = {
  hover: 'hover',
  focus: 'focus',
  pressed: 'pressed',
  dragged: 'dragged',
} as const

/** The sys state-layer opacity row for one interaction. */
function stateOpacity(state: keyof typeof STATE_KEY) {
  return (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

/** The sys focus-indicator rows (both `null` by default — no invented numbers; a theme may assign them). */
const FOCUS_INDICATOR: ComponentDefaults<ChipFocusIndicatorTokenContract> = {
  color: colorRef('secondary'),
  thickness: md => md.sys.state.focusIndicator.thickness,
  outline: {
    offset: md => md.sys.state.focusIndicator.outerOffset,
  },
}

/** The hub's `label-text.*` row: the five columns over label-large plus the derived `type` aggregate. */
const LABEL_COLUMNS = columnsAt('labelText')

const LABEL_ROLE: TypeRole = 'labelLarge'

function labelTextColumns() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, LABEL_ROLE), LABEL_COLUMNS(comp))),
  }
}

/** One sys elevation row from the levels this family's tables use. */
const elevationRef = (level: 'level0' | 'level1' | 'level2' | 'level4') => sharedElevationRef(level)

/** The two non-selectable sets' shared LENGTH / ELEVATION / SHAPE rows. */
const PLAIN_CONTAINER: ComponentDefaults<ChipContainerTokenContract> = {
  shape: 'small',
  height: 32,
}

/** The assist/suggestion shared `flat.disabled` row. */
function plainFlatTail() {
  return {
    disabled: {
      outline: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  }
}

/** The elevated container's interaction elevation rows (assist and suggestion alike). */
function plainElevatedTail() {
  return {
    hover: {
      container: {
        elevation: elevationRef('level2'),
      },
    },
    focus: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    pressed: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    disabled: {
      container: {
        elevation: elevationRef('level0'),
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  }
}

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

/**
 * The filter set's per-selection interaction rows: the PRESSED rows SWAP (unselected pressed layers
 * on-secondary-container, selected pressed on on-surface-variant).
 */
function filterSelectionRows(selection: 'unselected' | 'selected') {
  const label = selection === 'unselected'
    ? 'onSurfaceVariant'
    : 'onSecondaryContainer'
  const pressLayer = selection === 'unselected'
    ? 'onSecondaryContainer'
    : 'onSurfaceVariant'
  return {
    labelText: {
      color: colorRef(label),
    },
    hover: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('hover'),
      },
    },
    focus: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('focus'),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(pressLayer),
        opacity: stateOpacity('pressed'),
      },
    },
    dragged: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('dragged'),
      },
    },
  } as const
}

/** One filter leading-icon interaction block: unselected primary, selected on-secondary-container. */
function filterLeadingIconInteraction() {
  return {
    selected: {
      leadingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
  } as const
}

/** One filter trailing-icon block: unselected on-surface-variant, selected on-secondary-container. */
function filterTrailingIconInteraction() {
  return {
    selected: {
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      trailingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

export const FILTER_CHIP_TOKENS: ComponentDefaults<FilterChipTokenContract> = {
  container: PLAIN_CONTAINER,
  flat: {
    container: {
      elevation: elevationRef('level0'),
    },
    unselected: {
      outline: {
        color: colorRef('outlineVariant'),
        width: 1,
      },
      hover: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
      focus: {
        outline: {
          color: colorRef('onSurfaceVariant'),
        },
        container: {
          elevation: elevationRef('level0'),
        },
      },
      pressed: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
      },
      outline: { width: 0 },
      // The selected flat chip's hover row lifts to level1.
      hover: {
        container: {
          elevation: elevationRef('level1'),
        },
      },
      focus: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
      pressed: {
        container: {
          elevation: elevationRef('level0'),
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
    },
  },
  elevated: {
    container: {
      elevation: elevationRef('level1'),
    },
    unselected: {
      container: {
        color: colorRef('surfaceContainerLow'),
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
      },
    },
    hover: {
      container: {
        elevation: elevationRef('level2'),
      },
    },
    focus: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    pressed: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    disabled: {
      container: {
        elevation: elevationRef('level0'),
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  },
  labelText: labelTextColumns(),
  unselected: filterSelectionRows('unselected'),
  selected: filterSelectionRows('selected'),
  withIcon: {
    icon: { size: 18 },
  },
  withLeadingIcon: {
    ...filterLeadingIconInteraction(),
    hover: filterLeadingIconInteraction(),
    focus: filterLeadingIconInteraction(),
    pressed: filterLeadingIconInteraction(),
    dragged: filterLeadingIconInteraction(),
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  withTrailingIcon: {
    ...filterTrailingIconInteraction(),
    hover: filterTrailingIconInteraction(),
    focus: filterTrailingIconInteraction(),
    pressed: filterTrailingIconInteraction(),
    dragged: filterTrailingIconInteraction(),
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
  focus: { indicator: FOCUS_INDICATOR },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
  },
}

/**
 * One input selection's interaction rows. NOTE: no pressed swap here — hover, focus and pressed all
 * agree with the selection's own row (unlike the filter set).
 */
function inputSelectionRows(selection: 'unselected' | 'selected') {
  const label = selection === 'unselected'
    ? 'onSurfaceVariant'
    : 'onSecondaryContainer'
  return {
    labelText: {
      color: colorRef(label),
    },
    hover: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('hover'),
      },
    },
    focus: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('focus'),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('pressed'),
      },
    },
    dragged: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('dragged'),
      },
    },
  } as const
}

/** One input leading-icon block: unselected on-surface-variant, selected primary (the icon stays). */
function inputLeadingIconInteraction() {
  return {
    selected: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    unselected: {
      leadingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

/** One input trailing-icon block: unselected on-surface-variant, selected on-secondary-container. */
function inputTrailingIconInteraction() {
  return {
    selected: {
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      trailingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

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
