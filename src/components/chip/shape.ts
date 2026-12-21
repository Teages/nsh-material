/**
 * Chip's shape resolution: which ladder is in play (the caller's, the expressive set's or none),
 * the per-state corner pick and the container transition that carries the morph.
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
import type { SpringSpec } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ChipContainerTokenContract } from './tokens'
import type { ChipAppearance, ChipCorner, ChipShapes, ChipTokenTrees, ChipVariant } from './types'
import { springTransition } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { chipContainer, hasChipShapeLadder } from './data'

/** The M3 Expressive ladder (`md.comp.chips.*`, androidx `ChipsTokens`): 12dp unselected, full when selected, 8dp pressed. */
export const CHIP_SHAPES: Required<ChipShapes> = {
  shape: 'medium',
  selectedShape: 'full',
  pressedShape: 'small',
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
  /** The caller's ladder; it replaces the appearance's default. */
  shapes?: ChipShapes
  /** The appearance of the two selectable variants (default `"expressive"`). */
  appearance?: ChipAppearance
  /** The input chip's avatar is mounted: its unselected corner is the people chip's pill. */
  avatar?: boolean
}

/**
 * The ladder a chip morphs through, or `undefined` when it keeps the static container corner.
 *
 * Precedence: assist and suggestion have none; then the caller's `shapes`; then — under the
 * expressive appearance — the set's own (`md.comp.chips.*`: 12dp unselected, fully rounded when
 * selected, 8dp pressed; an input chip with an avatar rests fully rounded, overview.md §People
 * chips). `appearance="baseline"` without `shapes` keeps the hub's static 8dp corner. Without
 * the expressive tree (a legacy four-set caller), the published values stand in.
 */
export function chipLadder(state: ChipShapeState, trees?: ChipTokenTrees): ChipShapes | undefined {
  const variant = state.variant ?? 'assist'
  if (!hasChipShapeLadder(variant))
    return undefined
  if (state.shapes !== undefined)
    return state.shapes
  if ((state.appearance ?? 'expressive') === 'baseline')
    return undefined
  const chips = trees?.chips
  if (chips === undefined) {
    return {
      shape: variant === 'input' && state.avatar === true
        ? 'full'
        : CHIP_SHAPES.shape,
      selectedShape: CHIP_SHAPES.selectedShape,
      pressedShape: CHIP_SHAPES.pressedShape,
    }
  }
  return {
    shape: variant === 'input' && state.avatar === true
      ? chips.input.withAvatar.unselected.container.shape()
      : chips.unselected.container.shape(),
    selectedShape: chips.selected.container.shape(),
    pressedShape: chips.pressed.container.shape(),
  }
}

export interface ChipShapeResolution {
  /** The resolved corner token/radius. */
  corner: ChipCorner
  /** The resolved point radius. */
  radius: number
  /** True when a ladder applies (the two selectable variants, morphing). */
  morph: boolean
  selected: boolean
  pressed: boolean
}

/** Whether the shape resolver's third argument is the legacy container row rather than token trees. */
function isContainerContract(
  tokens: ChipContainerTokenContract | ChipTokenTrees,
): tokens is ChipContainerTokenContract {
  return 'shape' in tokens
}

/**
 * A chip's corner from selection/press (androidx precedence: pressed > selected > rest,
 * Chip.kt:4275-4282). The corner NAMES come from the ladder in play (`chipLadder`); the theme's
 * corner SCALE (what a name resolves to in dp) is the token core's.
 */
export function chipShape(
  md: BaseTheme,
  state: ChipShapeState,
  container: ChipContainerTokenContract,
): ChipShapeResolution
export function chipShape(
  md: BaseTheme,
  state: ChipShapeState,
  trees: ChipTokenTrees,
): ChipShapeResolution
export function chipShape(
  md: BaseTheme,
  state: ChipShapeState,
  tokens: ChipContainerTokenContract | ChipTokenTrees,
): ChipShapeResolution {
  const variant = state.variant ?? 'assist'
  const selected = state.selected ?? false
  const pressed = state.pressed ?? false
  let container: ChipContainerTokenContract
  let ladder: ChipShapes | undefined
  if (isContainerContract(tokens)) {
    // The legacy third argument is the variant's container row: with no token trees in hand the
    // only ladder is the caller's own (androidx `ChipShapes`), as before the expressive set.
    container = tokens
    if (hasChipShapeLadder(variant))
      ladder = state.shapes
    else
      ladder = undefined
  }
  else {
    container = chipContainer(tokens, variant)
    ladder = chipLadder(state, tokens)
  }
  if (ladder === undefined) {
    const corner = container.shape as ChipCorner
    return {
      corner,
      radius: chipCornerRadius(md, corner, container.height),
      morph: false,
      selected,
      pressed,
    }
  }
  const corner = pressed
    ? ladder.pressedShape ?? ladder.selectedShape
    : selected
      ? ladder.selectedShape
      : ladder.shape
  return {
    corner,
    radius: chipCornerRadius(md, corner, container.height),
    morph: true,
    selected,
    pressed,
  }
}

export interface ChipShapeMotionState {
  variant?: ChipVariant
  shapes?: ChipShapes
  appearance?: ChipAppearance
  reducedMotion?: boolean
  /** The reading scope (the Chip passes its `useMaterialTheme()`). */
  md: BaseTheme
  /** The family's token trees; omit it for the legacy androidx ladder and transition. */
  trees?: ChipTokenTrees
}

/**
 * The container transition. A morphing chip adds `borderRadius` (nsh's SHAPE group): the
 * expressive appearance on its own pressed-shape motion (`md.comp.chips.pressed.container.shape.
 * motion`, the STANDARD scheme's fast spatial spring), the baseline opt-in ladder on androidx's
 * fast spatial row (Chip.kt:3312). Reduced motion zeroes the morph's duration — a CSS transition
 * does not follow the setting on its own.
 *
 * Without `trees` the pre-expressive behaviour stands (`shapes` alone opts into morphing on
 * androidx's fast spatial row); positional `(md, trees?)` is accepted for callers that only have
 * the theme to hand.
 */
export function chipShapeMotion(md: BaseTheme, trees?: ChipTokenTrees): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
>
export function chipShapeMotion(state: ChipShapeMotionState): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
>
export function chipShapeMotion(
  stateOrMd: ChipShapeMotionState | BaseTheme,
  trees?: ChipTokenTrees,
): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  const state: ChipShapeMotionState = 'md' in stateOrMd
    ? stateOrMd
    : { md: stateOrMd, trees }
  const md = state.md
  const variant = state.variant ?? 'assist'
  const legacy = state.trees === undefined
  // The avatar only swaps the unselected corner, so whether a ladder applies is answered without it.
  let morph: boolean
  if (legacy) {
    morph = hasChipShapeLadder(variant) && state.shapes !== undefined
  }
  else {
    morph = chipLadder(
      { variant: state.variant, shapes: state.shapes, appearance: state.appearance },
      state.trees,
    ) !== undefined
  }
  if (!morph) {
    return {
      transitionProperty: 'backgroundColor, borderColor, boxShadow',
      ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
    }
  }
  let spring: SpringSpec
  if (legacy) {
    spring = springFrom(md, 'fastSpatial')
  }
  else if ((state.appearance ?? 'expressive') === 'baseline') {
    spring = springFrom(md, 'fastSpatial')
  }
  else {
    spring = state.trees?.chips?.pressed.container.shapeMotion()
      ?? springFrom(md, 'fastSpatial', 'standard')
  }
  return {
    transitionProperty: 'backgroundColor, borderColor, boxShadow, borderRadius',
    ...springTransition(spring, bezierFrom(md, 'standard')),
    ...(state.reducedMotion
      ? { transitionDuration: 0 }
      : {}),
  }
}
