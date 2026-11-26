/**
 * `md.comp.time-picker`'s two extension groups: the androidx ScrollField rows (`scroll.*`, read by
 * TimeScroll) and the Expressive style (`vibrant.*`, hub-silent).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import { colorRef } from '../../foundation/token/component-refs'

/** Extension: androidx ScrollField geometry/colors for TimeScroll. */
export const TIME_PICKER_SCROLL_DEF = {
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
}

/** Extension: androidx Expressive style (hub-silent). */
export const TIME_PICKER_VIBRANT_DEF = {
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
}
