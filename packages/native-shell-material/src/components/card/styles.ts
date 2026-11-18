/**
 * The Card press-host's state styles, as pure functions of each state's own
 * resolved token row. Level-0 rows emit `boxShadow: "none"` so a state clears
 * the hover lift; absent border/container channels stay `undefined` so the
 * base style keeps them. The focus indicator is an outline outside the
 * container (specs.md Focused › Focus indicator), separate from the state layer.
 */

import type { ViewStyle } from 'nsh'

import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'

/**
 * The nsh shadow channel of one elevation row; level 0 draws no shadow and
 * must also CANCEL an inherited one.
 */
function shadow(row: ElevationRow): { boxShadow: string } {
  return { boxShadow: row.boxShadow ?? 'none' }
}

/**
 * Hover: the flat state-layer blend on the element + the hover elevation
 * row (`md.comp.*-card.hover.container.elevation`; the one state that lifts).
 */
export function cardHoverStyle(stateLayer: string, elevation: ElevationRow): ViewStyle {
  return {
    backgroundColor: stateLayer,
    ...shadow(elevation),
  }
}

/**
 * specs.md Focused › Focus indicator, used when the sys thickness/offset rows
 * are still null.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The hub's focus-indicator ring as an nsh outline: a line outside the
 * container, so it never replaces the outlined card's own border. A theme
 * that assigns the thickness/offset rows wins; otherwise the specs.md 3dp
 * thickness and 2dp outer offset. A non-positive thickness draws nothing.
 */
export function cardFocusIndicator(
  color: string,
  thickness: number | null,
  offset: number | null,
): ViewStyle {
  const width = thickness ?? FOCUS_RING_THICKNESS
  if (width <= 0)
    return {}
  return {
    outlineWidth: width,
    outlineColor: color,
    outlineOffset: offset ?? FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/**
 * Focus: the flat focus blend, the focus elevation row
 * (`md.comp.*-card.focus.container.elevation`, equal to rest in every set) and
 * — outlined only — the focus border row.
 */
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

/**
 * Pressed: the pressed elevation row (equal to rest in every set; wins over
 * hover/focus so the lift is cancelled) and the pressed border row.
 */
export function cardActiveStyle(elevation: ElevationRow, outline: AnimatedColor | undefined): ViewStyle {
  return {
    ...shadow(elevation),
    ...(outline === undefined
      ? {}
      : { borderColor: outline }),
  }
}

/**
 * Disabled: the disabled container (when the set has one), the disabled
 * border (when it has one) and the disabled elevation row
 * (`md.comp.*-card.disabled.container.elevation`).
 */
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
