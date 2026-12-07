/**
 * The Checkbox's pure placement math: the 18dp box, the resident mark's overlay, the 40dp circle,
 * the labelled row, the clipped ink and the focus indicator's outline. Numbers in, style objects
 * out.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { CheckboxFocusRing } from './data'
import { CHECKBOX_DASH } from './geometry'

/** The labelled row's height (the hub's 48dp target) and the gap after the circle. */
const ROW_HEIGHT = 48
const LABEL_GAP = 8

/**
 * The `focus.indicator.*` ring as an outline outside the 40dp state layer.
 *
 * NOTE: no `outlineStyle` here. The labelled row's projected circle is no focus stop, so its ring
 * follows the row's `focus-visible` through the `group-focus-visible/md-checkbox:` class, and its
 * resting `outline-none` is the one switch: the inline width, colour and offset paint only while
 * a class says the outline is solid.
 */
export function checkboxFocusRingStyle(ring: CheckboxFocusRing | null): ViewStyle | null {
  if (ring === null || ring.thickness <= 0)
    return null
  return {
    outlineWidth: ring.thickness,
    outlineColor: ring.color,
    outlineOffset: ring.offset,
  }
}

/** The ring as a self-switching outline: the host is the focus stop, so `focusVisibleStyle` opens it. */
export function checkboxFocusIndicator(ring: CheckboxFocusRing | null): ViewStyle {
  const outline = checkboxFocusRingStyle(ring)
  if (outline === null)
    return { outlineStyle: 'none', outlineWidth: 0 }
  return {
    ...outline,
    outlineStyle: 'solid',
  }
}

/** The 40dp corner-full circle: the press host, or the glyph's frame in the row. */
export function checkboxCircleFrame(size: number, shape: number): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: shape,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The labelled row: the box's circle leading, the label after it, one 48dp control. */
export function checkboxRowFrame(): ViewStyle {
  return {
    minHeight: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    // The circle supplies the leading inset; the ring sits on it.
    columnGap: LABEL_GAP,
    outlineStyle: 'none',
  }
}

/** The 18dp box: the selection fill and the per-state outline around it. */
export function checkboxBoxFrame(input: {
  size: number
  shape: number
  outlineWidth: number
  /** null = no outline (a selected box's width row is 0). */
  outline: AnimatedColor | null
  /** null = transparent (no unselected container token). */
  fill: AnimatedColor | null
  /** `transitionDuration` / `transitionTimingFunction` for the fill and the outline. */
  transition: ViewStyle
}): ViewStyle {
  return {
    width: input.size,
    height: input.size,
    borderRadius: input.shape,
    borderWidth: input.outline ? input.outlineWidth : 0,
    borderColor: input.outline ?? undefined,
    backgroundColor: input.fill ?? undefined,
    alignItems: 'center',
    justifyContent: 'center',
    // NOTE: androidx transitions FastEffects out / DefaultEffects in; a CSS
    // transition cannot branch per direction, so both ways are FastEffects.
    transitionProperty: 'backgroundColor, borderColor',
    ...input.transition,
  }
}

/** The resident mark's overlay: absolute so it takes no layout space and the dash stays centered. */
export function checkboxMarkFrame(): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The indeterminate bar under the plain mark (the rounded-strokes Canvas draws its own). */
export function checkboxDashFrame(mark: string): ViewStyle {
  return {
    width: CHECKBOX_DASH.dashWidth,
    height: CHECKBOX_DASH.dashHeight,
    backgroundColor: mark,
  }
}

/** The pressed ink, clipped to the 40dp circle the ripple measured. */
export function checkboxInkFrame(shape: number): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: shape,
    overflow: 'hidden',
    pointerEvents: 'none',
  }
}
