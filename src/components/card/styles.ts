/**
 * The Card press-host's interaction styles, as PURE functions of the values
 * its token rows resolve to.
 *
 * A card with `onPress` renders four nsh state styles (`hoverStyle`,
 * `focusStyle`, `activeStyle`, `disabledStyle`). Each one owns its state's
 * ELEVATION row — not just the rest row: `md.comp.*-card.<state>.container
 * .elevation` is an addressable token per state, so a theme that overrides
 * (say) `focus.container.elevation` must change what focus draws. The rows are
 * the whole `md.sys.elevation.level*` value (dp + the nsh `boxShadow`
 * channel); `boxShadow: null` (level 0) is emitted as `"none"` so a state row
 * also CLEARS a shadow a higher-priority state left behind (a pressed/focus
 * card must not keep the hover lift).
 *
 * Keeping the mapping here (instead of inline in the component) makes the
 * state → row wiring directly assertable: the tests feed each builder a row
 * with a distinctive shadow and the real elevation rows, and the component
 * calls the same functions with the resolved token nodes. Reactivity stays at
 * the CALL SITE (`t.<state>.container.elevation()` is read inside the JSX
 * expression), so a theme/appearance switch still re-resolves.
 *
 * The border/container channels are omitted when absent (`undefined`), which
 * keeps the base style in charge for cards that have no outline / disabled
 * row (filled and elevated cards, the outlined card's kept container).
 */

import type { ViewStyle } from 'nsh'

import type { AnimatedColor } from '../../foundation/component-tokens'
import type { ElevationRow } from '../../foundation/material-theme'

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
