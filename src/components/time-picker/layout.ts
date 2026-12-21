/**
 * TimePicker's pure dial styling helpers: the dial number's 48dp box, the selector handle's
 * overlay offset, the label focus ring and the phase crossfade config. Numbers in, styles out.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { LayoutAnimationConfig, ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DialLabel } from './dial-labels'
import { springLayout } from '../../foundation/style'
import { springFrom } from '../../foundation/token/read'

/** A dial number's 48×48 target centered on its ring position. */
export function dialLabelBox(label: DialLabel, dialSize: number, box: number): ViewStyle {
  return {
    position: 'absolute',
    left: dialSize / 2 + label.x - box / 2,
    top: dialSize / 2 + label.y - box / 2,
    width: box,
    height: box,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/**
 * The dial label's keyboard focus ring: 3dp secondary drawn 2dp outside the
 * 48×48 target. NOTE: no time-picker clock-dial `focus.indicator` row exists;
 * the ring reads the sys rows, like the date cells' and scroll field's rings.
 */
export function dialLabelFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null || thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The hour↔minute face crossfade: androidx wraps the clock face in a Crossfade
 * on the DefaultEffects spring, so the numbers, selector track and handle of
 * the outgoing phase fade out while the incoming phase fades in (create/delete
 * opacity). The caller configures it behind `layoutAnimationAllowed()` so
 * reduced motion swaps the face immediately.
 */
export function dialPhaseLayout(md: BaseTheme): LayoutAnimationConfig {
  const spring = springLayout(springFrom(md, 'defaultEffects'))
  const phase = {
    type: 'spring' as const,
    springDamping: spring.springDamping,
    property: 'opacity' as const,
  }
  return {
    duration: spring.duration,
    create: phase,
    delete: phase,
  }
}

/** A centered overlay's offset on a dial point (the selector handle). */
export function dialPointBox(
  point: { x: number, y: number },
  dialSize: number,
  size: number,
): ViewStyle {
  return {
    position: 'absolute',
    left: dialSize / 2 + point.x - size / 2,
    top: dialSize / 2 + point.y - size / 2,
    width: size,
    height: size,
  }
}
