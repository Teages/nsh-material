/**
 * Button Group's pure silhouette placement: one segment's four-corner radii through the connected
 * rows, the standard form's single flipped corner, the corner mask every painted frame wears and
 * the 1dp outline.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ButtonGroupShape } from './types'
import { buttonGroupStandardRadius } from './geometry'

/** `OutlinedSegmentedButtonTokens.OutlineWidth` (1dp): the hub publishes no button-group color rows. */
const OUTLINE_WIDTH = 1

/** No stroke when `outline` is null (the selected fill is the container). */
export function containerOutline(outline: string | null): ViewStyle {
  if (outline == null)
    return { borderWidth: 0 }
  return { borderWidth: OUTLINE_WIDTH, borderColor: outline }
}

/** Where a segment sits in the silhouette: the first and last round outward, the middle inward. */
export type ButtonGroupSegmentPosition = 'start' | 'middle' | 'end' | 'single'

/** The radius rows of the connected silhouette (the square form takes its outer from `inner`). */
export interface ButtonGroupRadiiRows {
  readonly outer: number
  readonly inner: number
  readonly pressedInner: number
  readonly selectedInner: number
}

/**
 * The CONNECTED silhouette's radii through the published rows: outer corners
 * are `container.shape` (round) or the `inner-corner` row (square).
 */
export function buttonGroupSegmentRadii(
  position: ButtonGroupSegmentPosition,
  shape: ButtonGroupShape,
  selected: boolean,
  pressed: boolean,
  rows: ButtonGroupRadiiRows,
  vertical: boolean,
): ViewStyle {
  const outer = shape === 'square'
    ? rows.inner
    : rows.outer
  const inner = pressed
    ? rows.pressedInner
    : selected
      ? rows.selectedInner
      : rows.inner
  return segmentRadii(position, outer, inner, vertical)
}

/** The four-corner radii of one segment at its row position (`vertical` transposes it). */
function segmentRadii(
  position: ButtonGroupSegmentPosition,
  outer: number,
  inner: number,
  vertical: boolean,
): ViewStyle {
  if (position === 'single')
    return { borderRadius: outer }
  if (vertical) {
    if (position === 'start') {
      return {
        borderTopLeftRadius: outer,
        borderTopRightRadius: outer,
        borderBottomLeftRadius: inner,
        borderBottomRightRadius: inner,
      }
    }
    if (position === 'end') {
      return {
        borderBottomLeftRadius: outer,
        borderBottomRightRadius: outer,
        borderTopLeftRadius: inner,
        borderTopRightRadius: inner,
      }
    }
    return { borderRadius: inner }
  }
  if (position === 'start') {
    return {
      borderTopLeftRadius: outer,
      borderBottomLeftRadius: outer,
      borderTopRightRadius: inner,
      borderBottomRightRadius: inner,
    }
  }
  if (position === 'end') {
    return {
      borderTopRightRadius: outer,
      borderBottomRightRadius: outer,
      borderTopLeftRadius: inner,
      borderBottomLeftRadius: inner,
    }
  }
  return { borderRadius: inner }
}

/** Everything one segment's corner mask takes from the layout, the live state and the theme. */
export interface ButtonGroupSegmentMaskInput {
  /** The standard variant paints one flipped corner instead of the connected silhouette. */
  standard: boolean
  shape: ButtonGroupShape
  selected: boolean
  /** The held frame takes the pressed inner-corner row (the `activeStyle` mask). */
  pressed: boolean
  position: ButtonGroupSegmentPosition
  vertical: boolean
  rows: ButtonGroupRadiiRows
  /** The square form's corner (`cornerRadiusFrom(md, content.squareCorner, height)`). */
  squareRadius: number
  /** `container.height` — the standard form's full-radius baseline. */
  height: number
}

/** The corner mask of one segment: the standard form's single corner, or the connected silhouette. */
export function buttonGroupSegmentMask(input: ButtonGroupSegmentMaskInput): ViewStyle {
  if (input.standard) {
    return {
      borderRadius: buttonGroupStandardRadius(
        input.shape,
        input.selected,
        input.squareRadius,
        input.height / 2,
      ),
    }
  }
  return buttonGroupSegmentRadii(
    input.position,
    input.shape,
    input.selected,
    input.pressed,
    input.rows,
    input.vertical,
  )
}

/**
 * The keyboard focus ring a segment and the overflow trigger share: outward around
 * the focused item's own box, so a `null` sys row draws none.
 *
 * NOTE: no button-group `focus.indicator` row exists; the ring reads the sys rows.
 */
export function buttonGroupFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
