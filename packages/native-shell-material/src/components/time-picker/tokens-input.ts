/**
 * `md.comp.time-input.*` — the INPUT set's token definitions and the focus-indicator reader its
 * filled fields consume.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TimeInputTokenContract } from './tokens-contracts-input'
import { withAlpha } from '../../foundation/style'
import { colorRef, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'
import {
  pickFieldLabel,
  pickFieldSeparator,
  pickFieldSupporting,
  pickInputHeadline,
  pickInputPeriodLabel,
  stateColors,
  stateOpacities,
} from './tokens-common'

/** The input set's registration key / override address (`md.comp.timeInput.*`). */
export const TIME_INPUT_TOKEN_NAME = 'timeInput'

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
