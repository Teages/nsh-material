/**
 * The Time picker family's component tokens: TWO independent hub sets, each its own
 * registration / override namespace — `md.comp.time-picker` (the DIAL picker,
 * `comp.timePicker.*`) and `md.comp.time-input` (the TEXT-ENTRY picker, `comp.timeInput.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 *
 * NOTE: the rows below the hub's published sets are documented extensions, not
 * transcriptions: `surface-tint-layer.color` is [Deprecated] and has no consumer;
 * `dialog.*` copies the md.comp.dialog roles (a component token may only reference
 * SYSTEM roles); `timeInputField.supportingText.error` is androidx's invalid-range hint;
 * `timePicker.supportingText.*` is the dial's caption; `scroll.*` is androidx's
 * ScrollField; `vibrant.*` is the Expressive style (the pinned hub is silent on it).
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The dial set's registration key / override address (`md.comp.timePicker.*`). */
export const TIME_PICKER_TOKEN_NAME = 'timePicker'

/** The input set's registration key / override address (`md.comp.timeInput.*`). */
export const TIME_INPUT_TOKEN_NAME = 'timeInput'

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate. */
export interface TimeTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One side (selected / unselected) in one interaction state; the STATE sits under the SIDE. */
export interface TimeInteractionStateTokenContract {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor }
}

/** One side's three interaction states (`selected.{hover,focus,pressed}`). */
export interface TimeSelectionStateContract {
  readonly hover: TimeInteractionStateTokenContract
  readonly focus: TimeInteractionStateTokenContract
  readonly pressed: TimeInteractionStateTokenContract
}

/** The state-layer OPACITY rows (`<row>.hover.stateLayer.opacity`). */
export interface TimeStateOpacityContract {
  readonly hover: { readonly stateLayer: { readonly opacity: number } }
  readonly focus: { readonly stateLayer: { readonly opacity: number } }
  readonly pressed: { readonly stateLayer: { readonly opacity: number } }
}

/** One interaction row: both sides' states plus the three opacity rows. */
export interface TimeInteractionTokenContract extends TimeStateOpacityContract {
  readonly selected: TimeSelectionStateContract
  readonly unselected: TimeSelectionStateContract
}

/** The dial's period selector (no unselected container row — transparent). */
export interface TimePickerPeriodSelectorTokenContract {
  readonly container: { readonly shape: CornerToken | 'full' }
  readonly vertical: { readonly container: { readonly width: number, readonly height: number } }
  readonly horizontal: { readonly container: { readonly width: number, readonly height: number } }
  readonly outline: { readonly color: StaticColor, readonly width: number }
  readonly labelText: TimeTypeTokenContract
  readonly selected: {
    readonly container: { readonly color: StaticColor }
    readonly labelText: { readonly color: StaticColor }
  }
  readonly unselected: { readonly labelText: { readonly color: StaticColor } }
  readonly hover: TimeInteractionTokenContract
  readonly focus: TimeInteractionTokenContract
  readonly pressed: TimeInteractionTokenContract
}

/** The input's period selector (base 52×72 container + the same halves). */
export interface TimeInputPeriodSelectorTokenContract {
  readonly container: {
    readonly shape: CornerToken | 'full'
    readonly width: number
    readonly height: number
  }
  readonly outline: { readonly color: StaticColor, readonly width: number }
  readonly labelText: TimeTypeTokenContract
  readonly selected: {
    readonly container: { readonly color: StaticColor }
    readonly labelText: { readonly color: StaticColor }
  }
  readonly unselected: { readonly labelText: { readonly color: StaticColor } }
  readonly hover: TimeInteractionTokenContract
  readonly focus: TimeInteractionTokenContract
  readonly pressed: TimeInteractionTokenContract
}

/** The androidx Expressive dial/scroll style (hub-silent). */
export interface TimePickerVibrantTokenContract {
  readonly container: AnimatedColor
  readonly clockDial: {
    readonly container: StaticColor
    readonly selected: StaticColor
    readonly unselected: StaticColor
  }
  readonly selector: StaticColor
  readonly timeSelector: {
    readonly selectedContainer: AnimatedColor
    readonly unselectedContainer: AnimatedColor
    readonly selectedLabel: StaticColor
    readonly unselectedLabel: StaticColor
  }
  readonly periodSelector: {
    readonly selectedContainer: StaticColor
    readonly unselectedContainer: StaticColor
    readonly selectedLabel: StaticColor
    readonly unselectedLabel: StaticColor
    readonly outline: StaticColor
  }
  readonly scroll: {
    readonly container: { readonly color: AnimatedColor }
    readonly content: { readonly color: StaticColor }
    readonly selectedContent: { readonly color: StaticColor }
  }
  readonly fieldWidth: number
  readonly fieldWidthPortrait24h: number
  readonly fieldHeight: number
  readonly separatorWidth: number
  readonly periodSelectorWidth: number
  readonly periodSelectorHeight: number
  /** The uncontained toggle's 140dp form (androidx UncontainedToggleHeight). */
  readonly uncontainedToggleHeight: number
  readonly fieldShape: CornerToken | 'full'
  readonly periodSelectorShape: CornerToken | 'full'
  readonly verticalGap: number
  readonly bottomMargin: number
  readonly periodTogglePadding: number
  readonly periodToggleLargePadding: number
}

/** The androidx TimeScroll geometry/colors (hub-silent). */
export interface TimeScrollTokenContract {
  readonly container: { readonly color: AnimatedColor }
  readonly content: { readonly color: StaticColor }
  readonly selectedContent: { readonly color: StaticColor }
  readonly fieldWidth: number
  readonly fieldHeight: number
  readonly fieldHeightUncontained: number
  readonly itemHeight: number
  readonly itemHeightUncontained: number
  readonly separatorWidth: number
}

/** `md.comp.time-picker.*` — the DIAL set's PUBLIC value contract. */
export interface TimePickerTokenContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly elevation: ElevationRow
    readonly shape: CornerToken | 'full'
  }
  readonly clockDial: {
    readonly color: StaticColor
    readonly shape: CornerToken | 'full'
    readonly container: { readonly size: number }
    readonly labelText: TimeTypeTokenContract
    readonly selected: { readonly labelText: { readonly color: StaticColor } }
    readonly unselected: { readonly labelText: { readonly color: StaticColor } }
    readonly selector: {
      readonly handle: {
        readonly container: {
          readonly color: StaticColor
          readonly shape: CornerToken | 'full'
          readonly size: number
        }
      }
      readonly center: {
        readonly container: {
          readonly color: StaticColor
          readonly shape: CornerToken | 'full'
          readonly size: number
        }
      }
      readonly track: {
        readonly container: { readonly color: StaticColor, readonly width: number }
      }
    }
  }
  readonly timeSelector: {
    readonly 'container': {
      readonly shape: CornerToken | 'full'
      readonly width: number
      readonly height: number
    }
    readonly '24hVertical': { readonly container: { readonly width: number } }
    readonly 'labelText': TimeTypeTokenContract
    readonly 'selected': {
      readonly container: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: StaticColor }
    }
    readonly 'unselected': {
      readonly container: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: StaticColor }
    }
    readonly 'separator': TimeTypeTokenContract & {
      readonly color: StaticColor
      /** androidx DisplaySeparatorWidth (the hub publishes no width row). */
      readonly width: number
    }
    readonly 'hover': TimeInteractionTokenContract
    readonly 'focus': TimeInteractionTokenContract
    readonly 'pressed': TimeInteractionTokenContract
  }
  readonly periodSelector: TimePickerPeriodSelectorTokenContract
  readonly headline: TimeTypeTokenContract & { readonly color: StaticColor }
  /** Extension: the dial set publishes no supporting-text rows. */
  readonly supportingText: TimeTypeTokenContract & {
    readonly color: StaticColor
    readonly error: AnimatedColor
  }
  /** Extension: the Expressive scroll wheel (androidx ScrollField). */
  readonly scroll: TimeScrollTokenContract
  /** Extension: the androidx Expressive style (hub-silent). */
  readonly vibrant: TimePickerVibrantTokenContract
}

/** `md.comp.time-input.*` — the INPUT set's PUBLIC value contract. */
export interface TimeInputTokenContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly elevation: ElevationRow
    readonly shape: CornerToken | 'full'
  }
  readonly timeInputField: {
    readonly container: {
      readonly color: StaticColor
      readonly shape: CornerToken | 'full'
      readonly width: number
      readonly height: number
    }
    readonly labelText: TimeTypeTokenContract & { readonly color: StaticColor }
    readonly supportingText: TimeTypeTokenContract & {
      readonly color: StaticColor
      /** Extension: androidx's invalid range hint (hub publishes no error row). */
      readonly error: AnimatedColor
    }
    readonly separator: TimeTypeTokenContract & {
      readonly color: StaticColor
      /** androidx DisplaySeparatorWidth (the hub publishes no width row). */
      readonly width: number
    }
    readonly hover: {
      readonly labelText: { readonly color: StaticColor }
      readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    }
    readonly focus: {
      readonly container: { readonly color: AnimatedColor }
      readonly outline: { readonly color: AnimatedColor, readonly width: number }
      readonly labelText: { readonly color: AnimatedColor }
    }
  }
  readonly periodSelector: TimeInputPeriodSelectorTokenContract
  readonly headline: TimeTypeTokenContract & { readonly color: AnimatedColor }
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
  /** Extension: the family's own copies of the md.comp.dialog roles. */
  readonly dialog: {
    readonly title: AnimatedColor
    readonly supportingText: AnimatedColor
    readonly scrim: AnimatedColor
  }
  /** Extension: the androidx Expressive text fields (hub-silent). */
  readonly vibrant: {
    readonly fieldContainer: StaticColor
    readonly fieldFocusContainer: AnimatedColor
    readonly fieldFocusOutline: AnimatedColor
    readonly fieldLabel: StaticColor
    readonly fieldFocusLabel: AnimatedColor
    readonly fieldErrorContainer: AnimatedColor
    readonly fieldErrorOutline: AnimatedColor
    readonly separator: StaticColor
    readonly periodSelector: {
      readonly selectedContainer: StaticColor
      readonly unselectedContainer: StaticColor
      readonly selectedLabel: StaticColor
      readonly unselectedLabel: StaticColor
      readonly outline: StaticColor
    }
    readonly fieldWidth: number
    readonly fieldWidthPortrait24h: number
    readonly fieldHeight: number
    readonly separatorWidth: number
    readonly periodSelectorWidth: number
    readonly periodSelectorHeight: number
    readonly fieldShape: CornerToken | 'full'
    readonly periodSelectorShape: CornerToken | 'full'
  }
}

// ---------------------------------------------------------------------------
// Shared value helpers
// ---------------------------------------------------------------------------

/** One side's rest + state colors; the hub repeats the rest label role in every state row. */
function stateColors(role: keyof BaseTheme['sys']['color']) {
  const entry = () => ({
    labelText: {
      color: colorRef(role),
    },
    stateLayer: {
      color: colorRef(role),
    },
  })
  return {
    hover: entry(),
    focus: entry(),
    pressed: entry(),
  }
}

/** The three state-layer OPACITY rows of one interaction row. */
function stateOpacities(): ComponentDefaults<TimeStateOpacityContract> {
  const opacity = (state: 'hover' | 'focus' | 'pressed') => ({
    stateLayer: {
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
  })
  return {
    hover: opacity('hover'),
    focus: opacity('focus'),
    pressed: opacity('pressed'),
  }
}

// Column pickers (the `type` aggregate reads its own row through these).
const pickClockDialLabel = columnsAt('clockDial', 'labelText')
const pickTimeSelectorLabel = columnsAt('timeSelector', 'labelText')
const pickTimeSelectorSeparator = columnsAt('timeSelector', 'separator')
const pickDialPeriodLabel = columnsAt('periodSelector', 'labelText')
const pickDialHeadline = columnsAt('headline')
const pickDialSupporting = columnsAt('supportingText')
const pickFieldLabel = columnsAt('timeInputField', 'labelText')
const pickFieldSupporting = columnsAt('timeInputField', 'supportingText')
const pickFieldSeparator = columnsAt('timeInputField', 'separator')
const pickInputPeriodLabel = columnsAt('periodSelector', 'labelText')
const pickInputHeadline = columnsAt('headline')

// ---------------------------------------------------------------------------
// md.comp.time-picker — the DIAL set
// ---------------------------------------------------------------------------

/** `md.comp.time-picker.*` — the DIAL set's definitions. */
const TIME_PICKER_TOKENS_DEF = {
  container: {
    color: colorRef('surfaceContainerHigh'),
    elevation: (md: BaseTheme) => md.sys.elevation.level3,
    shape: 'extraLarge',
  },
  clockDial: {
    color: colorRef('surfaceContainerHighest'),
    shape: 'full',
    container: { size: 256 },
    labelText: typescaleColumns('bodyLarge', pickClockDialLabel),
    selected: {
      labelText: {
        color: colorRef('onPrimary'),
      },
    },
    unselected: {
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    selector: {
      handle: {
        container: {
          color: colorRef('primary'),
          shape: 'full',
          size: 48,
        },
      },
      center: {
        container: {
          color: colorRef('primary'),
          shape: 'full',
          size: 8,
        },
      },
      track: {
        container: {
          color: colorRef('primary'),
          width: 2,
        },
      },
    },
  },
  timeSelector: {
    'container': { shape: 'small', width: 96, height: 80 },
    '24hVertical': {
      container: { width: 114 },
    },
    'labelText': typescaleColumns('displayLarge', pickTimeSelectorLabel),
    'selected': {
      container: {
        color: colorRef('primaryContainer'),
      },
      labelText: {
        color: colorRef('onPrimaryContainer'),
      },
      ...stateColors('onPrimaryContainer'),
    },
    'unselected': {
      container: {
        color: colorRef('surfaceContainerHighest'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateColors('onSurface'),
    },
    'separator': {
      color: colorRef('onSurface'),
      // androidx DisplaySeparatorWidth = 24dp (the hub publishes no width).
      width: 24,
      ...typescaleColumns('displayLarge', pickTimeSelectorSeparator),
    },
    ...stateOpacities(),
  },
  periodSelector: {
    container: { shape: 'small' },
    vertical: {
      container: { width: 52, height: 80 },
    },
    horizontal: {
      container: { width: 216, height: 38 },
    },
    outline: {
      color: colorRef('outline'),
      width: 1,
    },
    labelText: typescaleColumns('titleMedium', pickDialPeriodLabel),
    selected: {
      container: {
        color: colorRef('tertiaryContainer'),
      },
      labelText: {
        color: colorRef('onTertiaryContainer'),
      },
      ...stateColors('onTertiaryContainer'),
    },
    // No unselected container row exists (androidx paints transparent).
    unselected: {
      labelText: {
        color: colorRef('onSurfaceVariant'),
      },
      ...stateColors('onSurfaceVariant'),
    },
    ...stateOpacities(),
  },
  headline: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('labelMedium', pickDialHeadline),
  },
  // Extension: the dial's optional caption (the dial set publishes no supporting-text rows).
  supportingText: {
    color: colorRef('onSurfaceVariant'),
    error: colorRef('error'),
    ...typescaleColumns('bodySmall', pickDialSupporting),
  },
  // Extension: androidx ScrollField geometry/colors for TimeScroll.
  scroll: {
    container: {
      color: colorRef('surfaceContainerLowest'),
    },
    content: {
      color: colorRef('outline'),
    },
    selectedContent: {
      color: colorRef('onSurface'),
    },
    fieldWidth: 100,
    fieldHeight: 120,
    fieldHeightUncontained: 136,
    itemHeight: 52,
    itemHeightUncontained: 60,
    separatorWidth: 16,
  },
  // Extension: androidx Expressive style (hub-silent).
  vibrant: {
    container: colorRef('surfaceContainer'),
    clockDial: {
      container: colorRef('surfaceContainerLowest'),
      selected: colorRef('onPrimary'),
      unselected: colorRef('onSurface'),
    },
    selector: colorRef('primary'),
    timeSelector: {
      selectedContainer: colorRef('surfaceContainerLowest'),
      unselectedContainer: colorRef('surfaceContainerLowest'),
      selectedLabel: colorRef('primary'),
      unselectedLabel: colorRef('onSurface'),
    },
    periodSelector: {
      selectedContainer: colorRef('primaryContainer'),
      unselectedContainer: colorRef('surfaceContainerLowest'),
      selectedLabel: colorRef('onPrimaryContainer'),
      unselectedLabel: colorRef('onSurfaceVariant'),
      outline: colorRef('outline'),
    },
    scroll: {
      container: {
        color: colorRef('surfaceContainerLowest'),
      },
      content: {
        color: colorRef('outline'),
      },
      selectedContent: {
        color: colorRef('onSurface'),
      },
    },
    fieldWidth: 100,
    fieldWidthPortrait24h: 132,
    fieldHeight: 120,
    separatorWidth: 16,
    periodSelectorWidth: 56,
    periodSelectorHeight: 120,
    uncontainedToggleHeight: 140,
    fieldShape: 'large',
    periodSelectorShape: 'full',
    verticalGap: 12,
    bottomMargin: 0,
    periodTogglePadding: 8,
    periodToggleLargePadding: 16,
  },
}

// ---------------------------------------------------------------------------
// md.comp.time-input — the INPUT set
// ---------------------------------------------------------------------------

/** `md.comp.time-input.*` — the INPUT set's definitions. */
const TIME_INPUT_TOKENS_DEF = {
  container: {
    color: colorRef('surfaceContainerHigh'),
    elevation: (md: BaseTheme) => md.sys.elevation.level3,
    shape: 'extraLarge',
  },
  timeInputField: {
    container: {
      color: colorRef('surfaceContainerHighest'),
      shape: 'small',
      width: 96,
      height: 72,
    },
    labelText: {
      color: colorRef('onSurface'),
      ...typescaleColumns('displayMedium', pickFieldLabel),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
      // androidx error hint (hub publishes no error row) — a Text color.
      error: colorRef('error'),
      ...typescaleColumns('bodySmall', pickFieldSupporting),
    },
    separator: {
      color: colorRef('onSurface'),
      // androidx DisplaySeparatorWidth = 24dp.
      width: 24,
      ...typescaleColumns('displayLarge', pickFieldSeparator),
    },
    hover: {
      labelText: {
        color: colorRef('onSurface'),
      },
      stateLayer: {
        color: colorRef('onSurface'),
        opacity: (md: BaseTheme) => md.sys.state.hover.stateLayerOpacity,
      },
    },
    focus: {
      container: {
        color: colorRef('primaryContainer'),
      },
      outline: {
        color: colorRef('primary'),
        width: 2,
      },
      labelText: {
        color: colorRef('onPrimaryContainer'),
      },
    },
  },
  periodSelector: {
    container: { shape: 'small', width: 52, height: 72 },
    outline: {
      color: colorRef('outline'),
      width: 1,
    },
    labelText: typescaleColumns('titleMedium', pickInputPeriodLabel),
    selected: {
      container: {
        color: colorRef('tertiaryContainer'),
      },
      labelText: {
        color: colorRef('onTertiaryContainer'),
      },
      ...stateColors('onTertiaryContainer'),
    },
    unselected: {
      labelText: {
        color: colorRef('onSurfaceVariant'),
      },
      ...stateColors('onSurfaceVariant'),
    },
    ...stateOpacities(),
  },
  headline: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns('labelMedium', pickInputHeadline),
  },
  // The sys thickness/offset are unpublished (`null`), so no ring renders by default.
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: (md: BaseTheme) => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: (md: BaseTheme) => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  // Extension: the family's own copies of the md.comp.dialog roles.
  dialog: {
    title: colorRef('onSurface'),
    supportingText: colorRef('onSurfaceVariant'),
    // androidx ScrimTokens.ContainerColor (scrim) at 0.32 opacity.
    scrim: derive(md => withAlpha(md.sys.color.scrim(), 0.32)),
  },
  // Extension: androidx Expressive text fields (hub-silent).
  vibrant: {
    fieldContainer: colorRef('surfaceContainerLowest'),
    fieldFocusContainer: colorRef('surfaceContainerLowest'),
    fieldFocusOutline: colorRef('primary'),
    fieldLabel: colorRef('onSurface'),
    fieldFocusLabel: colorRef('primary'),
    fieldErrorContainer: colorRef('errorContainer'),
    fieldErrorOutline: colorRef('error'),
    separator: colorRef('onSurface'),
    periodSelector: {
      selectedContainer: colorRef('primaryContainer'),
      unselectedContainer: colorRef('surfaceContainerLowest'),
      selectedLabel: colorRef('onPrimaryContainer'),
      unselectedLabel: colorRef('onSurfaceVariant'),
      outline: colorRef('outline'),
    },
    fieldWidth: 100,
    fieldWidthPortrait24h: 132,
    fieldHeight: 120,
    separatorWidth: 16,
    periodSelectorWidth: 56,
    periodSelectorHeight: 120,
    fieldShape: 'large',
    periodSelectorShape: 'full',
  },
}

/**
 * `md.comp.time-picker.*` — the DIAL set's token definitions. NOTE: the re-assertion below is
 * a CAST, not a `satisfies`: the definition publishes transcript rows the contract does not
 * declare (the hub's `periodSelector.<side>.<state>.*` copies), so a structural check would
 * fail on the extras rather than catch a missing row.
 */
export const TIME_PICKER_TOKENS = TIME_PICKER_TOKENS_DEF as unknown as ComponentDefaults<TimePickerTokenContract>

/** `md.comp.time-input.*` — the INPUT set's token definitions. */
export const TIME_INPUT_TOKENS = TIME_INPUT_TOKENS_DEF as unknown as ComponentDefaults<TimeInputTokenContract>

/**
 * The time-input set's `focus.indicator.*` rows as an nsh OUTLINE. The pinned sys
 * thickness/offset are `null` (no ring by default); a theme that assigns both is consumed.
 */
export function timeInputFocusIndicator(tokens: {
  focus: {
    indicator: {
      thickness: () => number | null
      outline: { offset: () => number | null }
      color: () => string
    }
  }
}): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
