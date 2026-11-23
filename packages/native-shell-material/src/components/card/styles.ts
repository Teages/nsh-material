/**
 * The Card press host's state styles, as pure functions of each state's own resolved token row.
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/specs.md
 */

import type { ViewStyle } from 'nsh'

import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'

/** Level 0 draws no shadow, and `none` also cancels an inherited one. */
function shadow(row: ElevationRow): { boxShadow: string } {
  return { boxShadow: row.boxShadow ?? 'none' }
}

export function cardHoverStyle(stateLayer: string, elevation: ElevationRow): ViewStyle {
  return {
    backgroundColor: stateLayer,
    ...shadow(elevation),
  }
}

export function cardFocusIndicator(
  color: string,
  thickness: number | null,
  offset: number | null,
): ViewStyle {
  if (thickness === null || offset === null || thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: color,
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

export function cardFocusStyle(
  stateLayer: string,
  elevation: ElevationRow,
  outline: AnimatedColor | undefined,
): ViewStyle {
  return {
    backgroundColor: stateLayer,
    ...shadow(elevation),
    ...(outline === undefined
      ? {}
      : { borderColor: outline }),
  }
}

export function cardActiveStyle(elevation: ElevationRow, outline: AnimatedColor | undefined): ViewStyle {
  return {
    ...shadow(elevation),
    ...(outline === undefined
      ? {}
      : { borderColor: outline }),
  }
}

export function cardDisabledStyle(
  container: string | undefined,
  border: string | undefined,
  elevation: ElevationRow,
): ViewStyle {
  return {
    ...(container === undefined
      ? {}
      : { backgroundColor: container }),
    ...(border === undefined
      ? {}
      : { borderColor: border }),
    ...shadow(elevation),
  }
}
