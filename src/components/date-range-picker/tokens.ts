/**
 * The Date Range Picker's component tokens (`comp.dateRangePicker.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DateRangePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 *
 * NOTE: the hub publishes no range-picker namespace; these rows live inside its modal set as
 * `md.comp.date-picker.modal.{range-selection,date,weekdays}.*` and are republished here under the
 * family's own namespace with the hub's row names.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The registration key / override address: `comp.dateRangePicker.*`. */
export const DATE_RANGE_PICKER_TOKEN_NAME = 'dateRangePicker'

/** One hub typography row: its five columns plus the derived `type` aggregate. */
export interface DateRangePickerTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One interaction row: the state-layer color plus its sys opacity. */
export interface DateRangePickerStateLayerTokenContract {
  /** Static: `withAlpha`, `ripple.ink` and the hover/focus blend. */
  readonly color: StaticColor
  /** The sys `<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

/** The three interaction rows a day state publishes (the hub repeats the enabled row). */
export interface DateRangePickerStateTokenContract {
  readonly hover: { readonly stateLayer: DateRangePickerStateLayerTokenContract }
  readonly focus: { readonly stateLayer: DateRangePickerStateLayerTokenContract }
  readonly pressed: { readonly stateLayer: DateRangePickerStateLayerTokenContract }
}

/** A plain day row: the label color plus the three interaction rows. */
export interface DateRangePickerDayStateTokenContract
  extends DateRangePickerStateTokenContract {
  /** The cell Text's `color` (animated). */
  readonly labelText: { readonly color: AnimatedColor }
}

/** The today row adds the ring every non-selected today cell draws. */
export interface DateRangePickerTodayTokenContract
  extends DateRangePickerDayStateTokenContract {
  readonly container: {
    readonly outline: {
      /** The cell View's `borderColor` (animated). */
      readonly color: AnimatedColor
      readonly width: number
    }
  }
}

/** A filled day row (the selected endpoint). */
export interface DateRangePickerSelectedTokenContract
  extends DateRangePickerDayStateTokenContract {
  readonly container: {
    /** Static: the fill is also pre-blended into the hover/focus composite. */
    readonly color: StaticColor
  }
}

/** NOTE: no hub disabled day row; androidx `DisabledAlpha` 0.38 supplies these addressable rows. */
export interface DateRangePickerDisabledTokenContract {
  readonly labelText: {
    /** The plain disabled label (`onSurface` @ 0.38). */
    readonly color: AnimatedColor
  }
  /** The disabled endpoint circle (`primary` @ 0.38). */
  readonly selectedContainer: StaticColor
  /** The disabled endpoint's label (`onPrimary` @ 0.38). */
  readonly selectedContent: AnimatedColor
}

/** `comp.dateRangePicker.date.*`: the shared modal date grid rows. */
export interface DateRangePickerDateTokenContract {
  readonly container: {
    /** `md.sys.shape.corner.full` — the endpoint circle. */
    readonly shape: CornerToken | 'full'
    readonly width: number
    readonly height: number
  }
  readonly labelText: DateRangePickerTypeTokenContract
  readonly unselected: DateRangePickerDayStateTokenContract
  readonly today: DateRangePickerTodayTokenContract
  readonly selected: DateRangePickerSelectedTokenContract
  /** The in-range row: label + state layers; the band fill is `rangeSelection.activeIndicator`. */
  readonly inRange: DateRangePickerDayStateTokenContract
  readonly disabled: DateRangePickerDisabledTokenContract
  /** The shared per-state opacities (`date.<state>.stateLayer.opacity`). */
  readonly hover: { readonly stateLayer: { readonly opacity: number } }
  readonly focus: { readonly stateLayer: { readonly opacity: number } }
  readonly pressed: { readonly stateLayer: { readonly opacity: number } }
}

/**
 * The range header: the 128dp box and the title-large headline row.
 *
 * NOTE: the headline color has no range-selection row of its own; androidx passes the modal set's
 * `headlineContentColor` (on-surface-variant) into it.
 */
export interface DateRangePickerHeaderTokenContract {
  readonly container: { readonly height: number }
  readonly headline: DateRangePickerTypeTokenContract & {
    /** The headline Text's `color` (animated). */
    readonly color: AnimatedColor
  }
}

export interface DateRangePickerRangeSelectionTokenContract {
  readonly header: DateRangePickerHeaderTokenContract
  readonly activeIndicator: {
    readonly container: {
      /** The in-range band fill (secondary-container). */
      readonly color: StaticColor
      /** The hub's row (`full`); the renderer draws the band as a rect — the endpoint circles round it. */
      readonly shape: CornerToken | 'full'
      readonly height: number
    }
  }
  readonly month: { readonly subhead: DateRangePickerTypeTokenContract & {
    /** The month subhead Text's `color` (animated). */
    readonly color: AnimatedColor
  } }
}

/** The Date Range Picker's public value contract. */
export interface DateRangePickerTokenContract {
  readonly date: DateRangePickerDateTokenContract
  readonly rangeSelection: DateRangePickerRangeSelectionTokenContract
  readonly weekdays: {
    readonly labelText: DateRangePickerTypeTokenContract & {
      /** The weekday Text's `color` (animated). */
      readonly color: AnimatedColor
    }
  }
}

const DATE_COLUMNS = columnsAt('date', 'labelText')
const SUBHEAD_COLUMNS = columnsAt('rangeSelection', 'month', 'subhead')
const HEADLINE_COLUMNS = columnsAt('rangeSelection', 'header', 'headline')
const WEEKDAY_COLUMNS = columnsAt('weekdays', 'labelText')

/** The sys typescale roles the hub rows use. */
const DATE_ROLE: TypeRole = 'bodyLarge'
const SUBHEAD_ROLE: TypeRole = 'titleSmall'
const HEADLINE_ROLE: TypeRole = 'titleLarge'
const WEEKDAY_ROLE: TypeRole = 'bodyLarge'

/** One state-layer row: the sys color reference plus its own sys rate. */
function stateLayer(
  role: 'onSurfaceVariant' | 'primary' | 'onPrimary' | 'onPrimaryContainer',
  state: 'hover' | 'focus' | 'pressed',
): ComponentDefaults<DateRangePickerStateLayerTokenContract> {
  return {
    color: (md: BaseTheme) => md.sys.color[role],
    opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
  }
}

/** A day state's three interaction rows. */
function states(role: 'onSurfaceVariant' | 'primary' | 'onPrimary' | 'onPrimaryContainer') {
  return {
    hover: {
      stateLayer: stateLayer(role, 'hover'),
    },
    focus: {
      stateLayer: stateLayer(role, 'focus'),
    },
    pressed: {
      stateLayer: stateLayer(role, 'pressed'),
    },
  }
}

export const DATE_RANGE_PICKER_TOKENS: ComponentDefaults<DateRangePickerTokenContract> = {
  date: {
    container: { shape: 'full', width: 40, height: 40 },
    labelText: typescaleColumns(DATE_ROLE, DATE_COLUMNS),
    unselected: {
      labelText: {
        color: md => md.sys.color.onSurface,
      },
      ...states('onSurfaceVariant'),
    },
    today: {
      container: {
        outline: {
          color: md => md.sys.color.primary,
          width: 1,
        },
      },
      labelText: {
        color: md => md.sys.color.primary,
      },
      ...states('primary'),
    },
    selected: {
      container: {
        color: md => md.sys.color.primary,
      },
      labelText: {
        color: md => md.sys.color.onPrimary,
      },
      ...states('onPrimary'),
    },
    inRange: {
      labelText: {
        color: md => md.sys.color.onSecondaryContainer,
      },
      ...states('onPrimaryContainer'),
    },
    // NOTE: no hub disabled day rows; androidx `DisabledAlpha` 0.38 supplies them.
    disabled: {
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
      },
      selectedContainer: derive(md => withAlpha(md.sys.color.primary(), 0.38)),
      selectedContent: derive(md => withAlpha(md.sys.color.onPrimary(), 0.38)),
    },
    hover: {
      stateLayer: {
        opacity: md => md.sys.state.hover.stateLayerOpacity,
      },
    },
    focus: {
      stateLayer: {
        opacity: md => md.sys.state.focus.stateLayerOpacity,
      },
    },
    pressed: {
      stateLayer: {
        opacity: md => md.sys.state.pressed.stateLayerOpacity,
      },
    },
  },
  rangeSelection: {
    header: {
      container: { height: 128 },
      headline: {
        ...typescaleColumns(HEADLINE_ROLE, HEADLINE_COLUMNS),
        color: md => md.sys.color.onSurfaceVariant,
      },
    },
    activeIndicator: {
      container: {
        color: md => md.sys.color.secondaryContainer,
        shape: 'full',
        height: 40,
      },
    },
    month: {
      subhead: {
        ...typescaleColumns(SUBHEAD_ROLE, SUBHEAD_COLUMNS),
        color: md => md.sys.color.onSurfaceVariant,
      },
    },
  },
  weekdays: {
    labelText: {
      ...typescaleColumns(WEEKDAY_ROLE, WEEKDAY_COLUMNS),
      color: md => md.sys.color.onSurface,
    },
  },
}
