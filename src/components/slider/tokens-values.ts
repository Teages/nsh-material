/**
 * The Slider's literal rows (the hub's own table) and the mixed-scale value-indicator typography.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SliderTokens.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import { columnsAt, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

const valueLabelColumns = columnsAt('valueIndicator', 'label', 'labelText')

/**
 * The hub mixes scales VERBATIM: size/line-height/font from label-large, weight/tracking from
 * body-large.
 */
export function valueIndicatorTypography() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').font,
    size: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, 'bodyLarge').tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, 'bodyLarge').weight,
    // Composed from exactly the columns above, so a column override cannot disagree; a direct `type` wins.
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, 'labelLarge'), valueLabelColumns(comp)),
    ),
  }
}

/** The hub's own literal rows, collected so the defaults read as the spec's table. */
export const LENGTH = {
  stopIndicatorSize: 4,
  stopIndicatorTrailingSpace: 4,
  trackHeight: 16,
  handleHeight: 44,
  handleWidth: 4,
  handleSpace: 6,
  handlePadding: 6,
  activeStopOpacity: 1,
  disabledActiveTrackOpacity: 0.38,
  disabledInactiveTrackOpacity: 0.12,
  disabledHandleOpacity: 0.38,
  disabledHandleWidth: 4,
  interactedHandleWidth: 2,
  hoverHandleWidth: 4,
  valueIndicatorBottomSpace: 12,
  innerCorner: 2,
} as const
