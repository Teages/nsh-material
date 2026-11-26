/**
 * The Split Button's reactive read model: the menu-open signal, the trailing segment's overlay
 * anchor and every read over props and the two token trees (its own size rows, the Button family's
 * colors, elevation and type) the two halves are painted from. Every member is a closure over the
 * SAME props object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { PressedLayer } from '../../foundation/ripple'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ButtonTokenContract } from '../button/tokens'
import type { SplitButtonTokenContract } from './tokens'
import type { SplitButtonProps, SplitButtonSize, SplitButtonVariant } from './types'

import { platform, signal } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { hitSlopForTarget, springTransition, stateLayerBackground } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { splitButtonColors } from './data'
import { SPLIT_BUTTON_SIZE_TOKENS } from './tokens'

/** guidelines.md Usage: Small (40dp) is the default of the five sizes. */
const DEFAULT_SIZE: SplitButtonSize = 'sm'

/** Web hit-tests the border box (`elementFromPoint` ignores `hitSlop`), so a sub-48dp segment grows it. */
const IS_WEB = platform.os === 'web'

export function createSplitButtonModel(
  props: SplitButtonProps,
  deps: {
    tokens: ComponentTokenTree<SplitButtonTokenContract>
    /** The Button family's color/state/elevation rows, read one-way (no cycle). */
    buttonTokens: ComponentTokenTree<ButtonTokenContract>
    md: BaseTheme
  },
) {
  // nsh looks a context up once: the caller binds `tokens`/`buttonTokens`/`md` in the component
  // body, so the model takes them as an argument rather than looking anything up itself.
  const { tokens, buttonTokens, md } = deps

  const open = signal(false)
  /** The trailing segment's node: the attached menu's overlay anchor. */
  const trailingHost: { node: ViewRef | undefined } = { node: undefined }

  const variant = (): SplitButtonVariant => props.variant ?? 'filled'
  const size = () => props.size ?? DEFAULT_SIZE
  const s = () => tokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  /** The cross-referenced Button size row (icon size, label type, gaps, stroke). */
  const b = () => buttonTokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  const colors = () => splitButtonColors(variant(), { disabled: props.disabled === true }, buttonTokens)
  const contentColor = () => colors().content
  const height = () => s().container.height()
  /** The pill radius: container.shape (corner.full → height/2) or the xsmall's explicit row. */
  const outerRadius = () =>
    s().outerCorner.cornerSize() ?? cornerRadiusFrom(md, s().container.shape(), height())
  const trailingWidth = () =>
    s().trailingButton.leadingSpace()
    + s().trailingButton.icon.size()
    + s().trailingButton.trailingSpace()
  /** The elevation row of the current variant/state (the Button set's). */
  const elevation = () =>
    props.disabled
      ? buttonTokens[variant()].disabled.container.elevation()
      : buttonTokens[variant()].container.elevation()
  const shadow = (): string | undefined => elevation().boxShadow ?? undefined
  const layerBg = (alpha: number) => stateLayerBackground(colors().container, colors().stateLayer, alpha)
  /**
   * The corner morph (androidx uses DefaultEffects, the hub publishes no row),
   * spatially transitioned so reduced motion lands it at once.
   */
  const morph = () => ({
    ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })
  /**
   * The trailing corner on the standard fast-spatial spring (same clock as the
   * chevron); on web the engine republishes the radius every frame.
   */
  const menuMorph = () => ({
    ...springTransition(springFrom(md, 'fastSpatial', 'standard'), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })
  /** Pressed and selected share this layer: SplitButton.kt draws the checked toggle at 10%. */
  const pressedFill = () => layerBg(stateLayerOpacityFrom(md, 'pressed'))
  /** The hover/focus state layers over the container (one composite for both halves). */
  const hoverFill = () => layerBg(stateLayerOpacityFrom(md, 'hover'))
  const focusFill = () => layerBg(stateLayerOpacityFrom(md, 'focus'))
  const disabledContainerBg = (): string | undefined =>
    colors().container ?? undefined
  /** The press feedback's one layer: the pressed state layer. */
  const pressedLayer = (): PressedLayer => ({
    color: colors().stateLayer,
    opacity: stateLayerOpacityFrom(md, 'pressed'),
  })
  /** Web outset matching the native hitSlop; 0 when the segment already meets 48dp. */
  const leadingOutset = () =>
    IS_WEB
      ? (hitSlopForTarget(height(), height()) ?? 0)
      : 0
  const trailingOutset = () =>
    IS_WEB
      ? (hitSlopForTarget(trailingWidth(), height()) ?? 0)
      : 0
  const restInner = () => cornerRadiusFrom(md, s().innerCorner.cornerSize(), height())
  const hoveredInner = () => cornerRadiusFrom(md, s().innerCorner.hovered.cornerSize(), height())
  const pressedInner = () => cornerRadiusFrom(md, s().innerCorner.pressed.cornerSize(), height())
  const selectedInner = () => s().trailingButton.innerCorner.selected.cornerSize()
  /** The row's `between-space`: the hub's 2dp gap between the two segments. */
  const betweenSpace = () => s().betweenSpace()
  const leadingSpace = () => s().leadingButton.leadingSpace()
  const leadingTrailingSpace = () => s().leadingButton.trailingSpace()
  const trailingIconSize = () => s().trailingButton.icon.size()
  const iconSize = () => b().icon.size()
  const iconLabelSpace = () => b().iconLabelSpace()
  const labelText = () => b().labelText()
  const outlineWidth = () => b().outlined.outline.width()

  return {
    props,
    open,
    trailingHost,
    size,
    colors,
    contentColor,
    hoverFill,
    focusFill,
    pressedFill,
    disabledContainerBg,
    pressedLayer,
    shadow,
    height,
    labelText,
    iconSize,
    iconLabelSpace,
    leadingSpace,
    leadingTrailingSpace,
    betweenSpace,
    outlineWidth,
    trailingWidth,
    trailingIconSize,
    outerRadius,
    restInner,
    hoveredInner,
    pressedInner,
    selectedInner,
    morph,
    menuMorph,
    leadingOutset,
    trailingOutset,
  }
}

export type SplitButtonModel = ReturnType<typeof createSplitButtonModel>
