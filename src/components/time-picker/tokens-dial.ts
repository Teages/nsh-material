/**
 * `md.comp.time-picker.*` — the DIAL set's token definitions (container, clock dial, display row,
 * period column, caption) composed with its two extension groups.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TimePickerTokenContract } from './tokens-contracts'
import { colorRef, typescaleColumns } from '../../foundation/token/component-refs'
import {
  pickClockDialLabel,
  pickDialHeadline,
  pickDialPeriodLabel,
  pickDialSupporting,
  pickTimeSelectorLabel,
  pickTimeSelectorSeparator,
  stateColors,
  stateOpacities,
} from './tokens-common'
import { TIME_PICKER_SCROLL_DEF, TIME_PICKER_VIBRANT_DEF } from './tokens-dial-expressive'

/** The dial set's registration key / override address (`md.comp.timePicker.*`). */
export const TIME_PICKER_TOKEN_NAME = 'timePicker'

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
    // androidx `PeriodSelectorOutlineColor/Width` are still generated, but no renderer reads them:
    // the AM/PM toggle "no longer renders a border" (TimePicker.kt `periodSelectorBorderColor`).
    // The row stays for a caller that opts into `PeriodSelector`'s `outlineWidth`.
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
  scroll: TIME_PICKER_SCROLL_DEF,
  vibrant: TIME_PICKER_VIBRANT_DEF,
}

/**
 * `md.comp.time-picker.*` — the DIAL set's token definitions. NOTE: the re-assertion below is
 * a CAST, not a `satisfies`: the definition publishes transcript rows the contract does not
 * declare (the hub's `periodSelector.<side>.<state>.*` copies), so a structural check would
 * fail on the extras rather than catch a missing row.
 */
export const TIME_PICKER_TOKENS = TIME_PICKER_TOKENS_DEF as unknown as ComponentDefaults<TimePickerTokenContract>
