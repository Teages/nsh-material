/**
 * The date-grid construction the docked and modal token sets share: one 42-day grid except the cell
 * size and the docked-only outside-month group.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type {
  ComponentDefaults,
  ComponentTokenNode,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName } from '../../foundation/token/keys'
import type {
  DatePickerDateTokenContract,
  DatePickerDockedDateTokenContract,
  DatePickerWeekdaysTokenContract,
} from './tokens-contracts'
import { withAlpha } from '../../foundation/style'
import { colorRef, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** `md.sys.shape.corner.full` (a circle at the cell size). */
const FULL: CornerToken | 'full' = 'full'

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
export function dateGrid(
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
export function dockedDateGrid(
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

export function weekdays(
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerWeekdaysTokenContract> {
  return {
    labelText: {
      ...typescaleColumns('bodyLarge', columns),
      color: colorRef('onSurface'),
    },
  }
}
