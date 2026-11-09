/**
 * The Date Range Picker's component tokens (namespace `comp.dateRangePicker.*`).
 * The hub has no range-picker namespace: the rows live inside the modal set as
 * `md.comp.date-picker.modal.{range-selection,date,weekdays}.*` and are
 * published here under the family's own namespace with the hub's row names.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DatePicker.kt,DateRangePicker.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/DatePickerModalTokens.kt
 *
 * Override paths:
 *
 *   comp.dateRangePicker.date.container.{shape,width,height}
 *   comp.dateRangePicker.date.labelText.{font,size,lineHeight,tracking,weight,type}
 *   comp.dateRangePicker.date.unselected.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.today.container.outline.{color,width}
 *   comp.dateRangePicker.date.today.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.selected.container.color
 *   comp.dateRangePicker.date.selected.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.inRange.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.{hover,focus,pressed}.stateLayer.opacity
 *   comp.dateRangePicker.rangeSelection.activeIndicator.container.{color,shape,height}
 *   comp.dateRangePicker.rangeSelection.header.container.height
 *   comp.dateRangePicker.rangeSelection.header.headline.{font,size,lineHeight,tracking,weight,type,color}
 *   comp.dateRangePicker.rangeSelection.month.subhead.{font,size,lineHeight,tracking,weight,type,color}
 *   comp.dateRangePicker.weekdays.labelText.{font,size,lineHeight,tracking,weight,type,color}
 *   comp.dateRangePicker.date.disabled.{labelText.color,selectedContainer,selectedContent}
 *
 * The disabled rows are NOT hub rows: they are the androidx `DisabledAlpha`
 * 0.38 evidence. Typography rows publish the five columns plus the derived
 * `type` aggregate; state-layer opacities use the sys rates.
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

/** The registration key / override address (`md.comp.dateRangePicker.*`). */
export const DATE_RANGE_PICKER_TOKEN_NAME = 'dateRangePicker'

/**
 * One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text.
 */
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

/**
 * One interaction row (`hover.*` / `focus.*` / `pressed.*`): the state
 * layer color plus its sys opacity.
 */
export interface DateRangePickerStateLayerTokenContract {
  /** Static: `withAlpha`, `ripple.ink` and the hover/focus blend. */
  readonly color: StaticColor
  /** The sys `<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

/**
 * The three interaction rows a day state publishes (the hub repeats the
 * enabled row for every state).
 */
export interface DateRangePickerStateTokenContract {
  readonly hover: { readonly stateLayer: DateRangePickerStateLayerTokenContract }
  readonly focus: { readonly stateLayer: DateRangePickerStateLayerTokenContract }
  readonly pressed: { readonly stateLayer: DateRangePickerStateLayerTokenContract }
}

/** A plain day row: the label color + the three interaction rows. */
export interface DateRangePickerDayStateTokenContract
  extends DateRangePickerStateTokenContract {
  /** The cell Text's `color` (animated). */
  readonly labelText: { readonly color: AnimatedColor }
}

/** The today row adds the ring that draws on every non-selected today cell. */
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
    /**
     * Static: the fill is also pre-blended into the hover/focus composite
     * (`stateLayerBackground` → `blend`).
     */
    readonly color: StaticColor
  }
}

/**
 * A disabled day row — NOT a hub row: the androidx `DisabledAlpha` 0.38
 * evidence, kept as its own addressable rows (the labels are Texts, the
 * endpoint circle a View fill).
 */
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

/** `comp.dateRangePicker.date.*` — the shared modal date grid rows. */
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
  /**
   * The in-range row: label + state layers; the band FILL is
   * `rangeSelection.activeIndicator.container.color`.
   */
  readonly inRange: DateRangePickerDayStateTokenContract
  readonly disabled: DateRangePickerDisabledTokenContract
  /** The shared per-state opacities (`date.hover.stateLayer.opacity`). */
  readonly hover: { readonly stateLayer: { readonly opacity: number } }
  readonly focus: { readonly stateLayer: { readonly opacity: number } }
  readonly pressed: { readonly stateLayer: { readonly opacity: number } }
}

/**
 * `comp.dateRangePicker.rangeSelection.*` — the hub's range-selection
 * override rows that the bare grid renders.
 */
/**
 * The range header (the hub's "Headline" / "Selected date range" anatomy, the
 * start–end display of androidx's `DateRangePickerDefaults.DateRangePickerHeadline`,
 * DateRangePicker.kt:414-522): the 128dp header box and the title-large
 * headline row. The color has no range-selection row of its own — androidx
 * passes the modal set's `headlineContentColor`
 * (`DatePickerModalTokens.HeaderHeadlineColor`, on-surface-variant) into the
 * headline (`DateRangePicker.kt:420`).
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
      readonly shape: CornerToken | 'full'
      readonly height: number
    }
  }
  readonly month: { readonly subhead: DateRangePickerTypeTokenContract & {
    /** The month subhead Text's `color` (animated). */
    readonly color: AnimatedColor
  } }
}

/**
 * `md.comp.date-range-picker.*` — the Date Range Picker's public value
 * contract, declared BEFORE its defaults.
 */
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

/** One state layer row: the sys color reference plus its own sys rate. */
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

/**
 * `comp.dateRangePicker.*` — the Date Range Picker's token definitions,
 * CHECKED against the contract above.
 */
export const DATE_RANGE_PICKER_TOKENS: ComponentDefaults<DateRangePickerTokenContract> = {
  date: {
    // md.comp.date-picker.modal.date.container.* — the 40dp modal cell.
    container: { shape: 'full', width: 40, height: 40 },
    // md.comp.date-picker.modal.date.label-text.* = body-large.
    labelText: typescaleColumns(DATE_ROLE, DATE_COLUMNS),
    unselected: {
      // md...modal.date.unselected.label-text.color = on-surface.
      labelText: {
        color: md => md.sys.color.onSurface,
      },
      // md...modal.date.unselected.<state>.state-layer.color =
      // on-surface-variant.
      ...states('onSurfaceVariant'),
    },
    today: {
      container: {
        outline: {
          // md...modal.date.today.container.outline.color / .width.
          color: md => md.sys.color.primary,
          width: 1,
        },
      },
      // md...modal.date.today.label-text.color = primary.
      labelText: {
        color: md => md.sys.color.primary,
      },
      // md...modal.date.today.<state>.state-layer.color = primary.
      ...states('primary'),
    },
    selected: {
      container: {
        // md...modal.date.selected.container.color = primary (STATIC: the
        // fill is pre-blended into the hover/focus composite).
        color: md => md.sys.color.primary,
      },
      // md...modal.date.selected.label-text.color = on-primary.
      labelText: {
        color: md => md.sys.color.onPrimary,
      },
      // md...modal.date.selected.<state>.state-layer.color = on-primary.
      ...states('onPrimary'),
    },
    inRange: {
      // range-selection.date.in-range.label-text.color = on-secondary-container.
      labelText: {
        color: md => md.sys.color.onSecondaryContainer,
      },
      // range-selection.date.in-range.<state>.state-layer.color =
      // on-primary-container.
      ...states('onPrimaryContainer'),
    },
    // NOT hub rows — androidx DisabledAlpha evidence (see the header).
    disabled: {
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
      },
      selectedContainer: derive(md => withAlpha(md.sys.color.primary(), 0.38)),
      selectedContent: derive(md => withAlpha(md.sys.color.onPrimary(), 0.38)),
    },
    // md...modal.date.<state>.state-layer.opacity.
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
      // range-selection.header.container.height = 128dp.
      container: { height: 128 },
      // range-selection.header.headline.* = title-large + the modal
      // headline content color (see the contract's note).
      headline: {
        ...typescaleColumns(HEADLINE_ROLE, HEADLINE_COLUMNS),
        color: md => md.sys.color.onSurfaceVariant,
      },
    },
    activeIndicator: {
      container: {
        // range-selection.active-indicator.container.color =
        // secondary-container (STATIC: the band fill feeds the blend).
        color: md => md.sys.color.secondaryContainer,
        // range-selection.active-indicator.container.shape = corner.full.
        shape: 'full',
        // range-selection.active-indicator.container.height = 40dp.
        height: 40,
      },
    },
    month: {
      subhead: {
        // range-selection.month.subhead.* = title-small + on-surface-variant.
        ...typescaleColumns(SUBHEAD_ROLE, SUBHEAD_COLUMNS),
        color: md => md.sys.color.onSurfaceVariant,
      },
    },
  },
  weekdays: {
    labelText: {
      // md...modal.weekdays.label-text.* = body-large + on-surface.
      ...typescaleColumns(WEEKDAY_ROLE, WEEKDAY_COLUMNS),
      color: md => md.sys.color.onSurface,
    },
  },
}
