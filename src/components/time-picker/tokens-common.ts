/**
 * The time-picker sets' shared value helpers: the state-colour rows, the state-layer opacities and
 * the typescale column pickers both value tables are built from.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type {
  ComponentDefaults,
} from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TimeStateOpacityContract } from './tokens-contracts'
import { colorRef, columnsAt } from '../../foundation/token/component-refs'

/** One side's rest + state colors; the hub repeats the rest label role in every state row. */
export function stateColors(role: keyof BaseTheme['sys']['color']) {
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
export function stateOpacities(): ComponentDefaults<TimeStateOpacityContract> {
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
export const pickClockDialLabel = columnsAt('clockDial', 'labelText')
export const pickTimeSelectorLabel = columnsAt('timeSelector', 'labelText')
export const pickTimeSelectorSeparator = columnsAt('timeSelector', 'separator')
export const pickDialPeriodLabel = columnsAt('periodSelector', 'labelText')
export const pickDialHeadline = columnsAt('headline')
export const pickDialSupporting = columnsAt('supportingText')
export const pickFieldLabel = columnsAt('timeInputField', 'labelText')
export const pickFieldSupporting = columnsAt('timeInputField', 'supportingText')
export const pickFieldSeparator = columnsAt('timeInputField', 'separator')
export const pickInputPeriodLabel = columnsAt('periodSelector', 'labelText')
export const pickInputHeadline = columnsAt('headline')
