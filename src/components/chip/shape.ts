/**
 * Chip's shape resolution: the androidx ChipsTokens ladder, the per-state corner pick and the
 * container transition that carries the morph.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ChipContainerTokenContract } from './tokens'
import type { ChipCorner, ChipShapes, ChipVariant } from './types'
import { springTransition } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'

/** androidx's ChipsTokens ladder: 12dp unselected, full when selected, 8dp pressed. */
export const CHIP_SHAPES: Required<ChipShapes> = {
  shape: 'medium',
  selectedShape: 'full',
  pressedShape: 'small',
}

/** androidx gives only filter and input a `shapes` parameter (Chip.kt:734/1009/1302). */
function supportsChipShapes(variant: ChipVariant): boolean {
  return variant === 'filter' || variant === 'input'
}

/** A corner value as a point radius (`"full"` = half the container's smaller side). */
export function chipCornerRadius(md: BaseTheme, corner: ChipCorner, containerMinSide: number): number {
  return typeof corner === 'number'
    ? corner
    : cornerRadiusFrom(md, corner, containerMinSide)
}

export interface ChipShapeState {
  variant?: ChipVariant
  selected?: boolean
  pressed?: boolean
  shapes?: ChipShapes
}

export interface ChipShapeResolution {
  /** The resolved corner token/radius. */
  corner: ChipCorner
  /** The resolved point radius. */
  radius: number
  /** True when `shapes` applies (a selectable variant with the prop set). */
  morph: boolean
  selected: boolean
  pressed: boolean
}

/**
 * A chip's corner from selection/press (androidx precedence: pressed > selected > rest,
 * Chip.kt:4275-4282). Assist/suggestion have no `shapes` overload and keep the hub's corner.
 */
export function chipShape(
  md: BaseTheme,
  state: ChipShapeState,
  container: ChipContainerTokenContract,
): ChipShapeResolution {
  const height = container.height
  const variant = state.variant ?? 'assist'
  const selected = state.selected ?? false
  const pressed = state.pressed ?? false
  const shapes = supportsChipShapes(variant)
    ? state.shapes
    : undefined
  if (!shapes) {
    const corner = container.shape as ChipCorner
    return {
      corner,
      radius: chipCornerRadius(md, corner, height),
      morph: false,
      selected,
      pressed,
    }
  }
  const corner = pressed
    ? shapes.pressedShape ?? shapes.selectedShape
    : selected
      ? shapes.selectedShape
      : shapes.shape
  return {
    corner,
    radius: chipCornerRadius(md, corner, height),
    morph: true,
    selected,
    pressed,
  }
}

/**
 * The container transition. The morph path adds `borderRadius` (nsh's SHAPE group) with androidx's
 * FastSpatial spring (Chip.kt:3312); reduced motion zeroes its duration — a CSS transition does
 * not follow the setting on its own.
 */
export function chipShapeMotion(state: {
  variant?: ChipVariant
  shapes?: ChipShapes
  reducedMotion?: boolean
  /** The reading scope (the Chip passes its `useMaterialTheme()`). */
  md: BaseTheme
}): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  const morph
    = supportsChipShapes(state.variant ?? 'assist') && state.shapes !== undefined
  if (!morph) {
    return {
      transitionProperty: 'backgroundColor, borderColor, boxShadow',
      ...springTransition(springFrom(state.md, 'fastEffects'), bezierFrom(state.md, 'standard')),
    }
  }
  return {
    transitionProperty: 'backgroundColor, borderColor, boxShadow, borderRadius',
    ...springTransition(springFrom(state.md, 'fastSpatial'), bezierFrom(state.md, 'standard')),
    ...(state.reducedMotion
      ? { transitionDuration: 0 }
      : {}),
  }
}
