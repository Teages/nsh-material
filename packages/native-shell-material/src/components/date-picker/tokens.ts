/**
 * The Date Picker family's component tokens: the hub's three date sets — `comp.datePicker.{docked,modal}`
 * and `comp.dateInput.modal` (its own namespace, not a picker child).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{DatePicker,DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The calendar picker's registration key / override address: `comp.datePicker.*`. */
export const DATE_PICKER_TOKEN_NAME = 'datePicker'

/** The modal date input's registration key: `comp.dateInput.*` (its own component). */
export const DATE_INPUT_TOKEN_NAME = 'dateInput'

/** One hub TYPOGRAPHY row: the five columns plus the `type` aggregate. */
export interface DatePickerTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One state-layer row (`{hover,focus,pressed}.stateLayer`); `StaticColor` as every consumer composes it. */
export interface DatePickerStateLayerTokenContract {
  readonly color: StaticColor
}

export interface DatePickerStateLayerOpacityTokenContract {
  readonly stateLayer: { readonly opacity: number }
}

export interface DatePickerOutsideMonthTokenContract {
  readonly labelText: { readonly color: AnimatedColor, readonly opacity: number }
}

/** The day grid of one set (`md.comp.date-picker.<docked|modal>.date.*`); the modal set omits `outsideMonth`. */
export interface DatePickerDateTokenContract {
  /** `md.sys.shape.corner.full` — a circle at the cell size. */
  readonly container: {
    readonly shape: CornerToken | 'full'
    readonly width: number
    readonly height: number
  }
  readonly labelText: DatePickerTypeTokenContract
  readonly unselected: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract }
  }
  readonly today: {
    readonly container: {
      readonly outline: { readonly color: AnimatedColor, readonly width: number }
    }
    readonly labelText: { readonly color: AnimatedColor }
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract }
  }
  readonly selected: {
    /** Static: pre-blended into the hover/focus composite. */
    readonly container: { readonly color: StaticColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract }
  }
  readonly hover: DatePickerStateLayerOpacityTokenContract
  readonly focus: DatePickerStateLayerOpacityTokenContract
  readonly pressed: DatePickerStateLayerOpacityTokenContract
  /** NOTE: no hub disabled day row; androidx `DisabledAlpha` 0.38 supplies it. */
  readonly disabled: { readonly labelText: { readonly color: AnimatedColor } }
}

/** The docked grid: the base rows plus the docked-only `unselected.outsideMonth` group. */
export interface DatePickerDockedDateTokenContract extends DatePickerDateTokenContract {
  readonly unselected: DatePickerDateTokenContract['unselected'] & {
    readonly outsideMonth: DatePickerOutsideMonthTokenContract
  }
}

export interface DatePickerWeekdaysTokenContract {
  readonly labelText: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
}

export interface DatePickerContainerTokenContract {
  readonly color: AnimatedColor
  /** The whole `md.sys.elevation.level3` node (dp + boxShadow). */
  readonly elevation: ElevationRow
  readonly shape: CornerToken | 'full'
  readonly width: number
  readonly height: number
}

export interface DatePickerHeaderTextTokenContract {
  readonly headline: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
  readonly supportingText: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
}

export interface DatePickerDockedTokenContract {
  readonly container: DatePickerContainerTokenContract
  readonly header: { readonly height: number }
  readonly menuButton: {
    /** NOTE: the month label is the hub's menu-button label — there is no dropdown API. */
    readonly labelText: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
  }
  readonly date: DatePickerDockedDateTokenContract
  readonly weekdays: DatePickerWeekdaysTokenContract
}

export interface DatePickerModalTokenContract {
  readonly container: DatePickerContainerTokenContract
  readonly header: DatePickerHeaderTextTokenContract & {
    readonly container: { readonly width: number, readonly height: number }
  }
  readonly date: DatePickerDateTokenContract
  readonly weekdays: DatePickerWeekdaysTokenContract
}

export interface DatePickerTokenContract {
  readonly docked: DatePickerDockedTokenContract
  readonly modal: DatePickerModalTokenContract
  /** NOTE: no hub scrim row; androidx `ScrimDefaults` (scrim @0.32) supplies it. */
  readonly scrim: AnimatedColor
}

export interface DateInputTokenContract {
  readonly modal: {
    readonly container: DatePickerContainerTokenContract
    readonly header: DatePickerHeaderTextTokenContract & {
      readonly container: { readonly width: number, readonly height: number }
    }
  }
}

/** `md.sys.shape.corner.full` (a circle at the cell size). */
const FULL: CornerToken | 'full' = 'full'

/** The column-node addresses of this family's typography rows (`comp.datePicker.<path>`). */
const dockedDateColumns = columnsAt('docked', 'date', 'labelText')
const dockedWeekdayColumns = columnsAt('docked', 'weekdays', 'labelText')
const dockedMenuColumns = columnsAt('docked', 'menuButton', 'labelText')
const modalDateColumns = columnsAt('modal', 'date', 'labelText')
const modalWeekdayColumns = columnsAt('modal', 'weekdays', 'labelText')
const modalHeadlineColumns = columnsAt('modal', 'header', 'headline')
const modalSupportingColumns = columnsAt('modal', 'header', 'supportingText')
const inputHeadlineColumns = columnsAt('modal', 'header', 'headline')
const inputSupportingColumns = columnsAt('modal', 'header', 'supportingText')

/** The hub's three state-layer color rows for one date state (all three repeat the color). */
function stateColors(role: RoleName) {
  return {
    hover: {
      stateLayer: {
        color: colorRef(role),
      },
    },
    focus: {
      stateLayer: {
        color: colorRef(role),
      },
    },
    pressed: {
      stateLayer: {
        color: colorRef(role),
      },
    },
  }
}

/** One date grid: identical rows except the cell size and the docked-only outside-month group. */
function dateGrid(
  size: number,
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerDateTokenContract> {
  return {
    container: { shape: FULL, width: size, height: size },
    labelText: typescaleColumns('bodyLarge', columns),
    unselected: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateColors('onSurfaceVariant'),
    },
    today: {
      container: {
        outline: {
          color: colorRef('primary'),
          width: 1,
        },
      },
      labelText: {
        color: colorRef('primary'),
      },
      ...stateColors('primary'),
    },
    selected: {
      container: {
        color: colorRef('primary'),
      },
      labelText: {
        color: colorRef('onPrimary'),
      },
      ...stateColors('onPrimary'),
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
    // NOTE: neither date set publishes disabled day rows; androidx `DisabledAlpha` 0.38 supplies them.
    disabled: {
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
      },
    },
  }
}

/** The docked grid: `dateGrid` plus `unselected.outsideMonth` = on-surface @0.38 (derived), docked only. */
function dockedDateGrid(
  size: number,
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerDockedDateTokenContract> {
  const grid = dateGrid(size, columns)
  return {
    ...grid,
    unselected: {
      ...(grid.unselected as ComponentDefaults<DatePickerDateTokenContract['unselected']>),
      outsideMonth: {
        labelText: {
          color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
          opacity: 0.38,
        },
      },
    },
  } as ComponentDefaults<DatePickerDockedDateTokenContract>
}

function weekdays(
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerWeekdaysTokenContract> {
  return {
    labelText: {
      ...typescaleColumns('bodyLarge', columns),
      color: colorRef('onSurface'),
    },
  }
}

export const DATE_PICKER_TOKENS: ComponentDefaults<DatePickerTokenContract> = {
  docked: {
    container: {
      color: colorRef('surfaceContainerHigh'),
      elevation: md => md.sys.elevation.level3,
      shape: 'large',
      width: 360,
      height: 456,
    },
    header: { height: 64 },
    menuButton: {
      labelText: {
        ...typescaleColumns('labelLarge', dockedMenuColumns),
        color: colorRef('onSurfaceVariant'),
      },
    },
    date: dockedDateGrid(48, dockedDateColumns),
    weekdays: weekdays(dockedWeekdayColumns),
  },
  modal: {
    container: {
      color: colorRef('surfaceContainerHigh'),
      elevation: md => md.sys.elevation.level3,
      shape: 'extraLarge',
      width: 360,
      height: 524,
    },
    header: {
      container: { width: 360, height: 120 },
      headline: {
        ...typescaleColumns('headlineLarge', modalHeadlineColumns),
        color: colorRef('onSurfaceVariant'),
      },
      supportingText: {
        ...typescaleColumns('labelLarge', modalSupportingColumns),
        color: colorRef('onSurfaceVariant'),
      },
    },
    date: dateGrid(40, modalDateColumns),
    weekdays: weekdays(modalWeekdayColumns),
  },
  scrim: derive(md => withAlpha(md.sys.color.scrim(), 0.32)),
}

export const DATE_INPUT_TOKENS: ComponentDefaults<DateInputTokenContract> = {
  modal: {
    container: {
      color: colorRef('surfaceContainerHigh'),
      elevation: md => md.sys.elevation.level3,
      shape: 'extraLarge',
      width: 328,
      height: 512,
    },
    header: {
      container: { width: 328, height: 120 },
      headline: {
        ...typescaleColumns('headlineLarge', inputHeadlineColumns),
        color: colorRef('onSurfaceVariant'),
      },
      supportingText: {
        ...typescaleColumns('labelLarge', inputSupportingColumns),
        color: colorRef('onSurfaceVariant'),
      },
    },
  },
}
