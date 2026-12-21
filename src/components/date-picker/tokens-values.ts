/**
 * The Date Picker family's two `md.comp.*` default sets: the docked and modal calendar sets and the
 * modal date input's set, written at their leaves.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { DateInputTokenContract, DatePickerTokenContract } from './tokens-contracts'

import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'
import { dateGrid, dockedDateGrid, weekdays } from './tokens-grids'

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
      icon: {
        size: 18,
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
