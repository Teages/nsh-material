/**
 * The standard dock's read model: the peek/expanded anchors (controlled or internal), the measured
 * body, the handle block and the height clamp the live drag paints.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {BottomSheet,SheetDefaults}.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SheetBottomTokenContract } from './tokens'
import type { BottomSheetProps } from './types'

import { createAnimatedValue, effect, signal } from 'nsh'
import { sheetDragHandleBlock } from './data'
import { sheetDockAnchors, sheetDockHeights, sheetHasTwoAnchors } from './geometry'

export function createDockModel(
  props: BottomSheetProps,
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
) {
  /** The collapsed (peek) anchor; invalid values (absent, non-finite, ≤ 0) leave the dock one-anchored. */
  const peek = () => {
    const value = props.peekHeight
    return typeof value === 'number' && Number.isFinite(value) && value > 0
      ? value
      : undefined
  }
  const anchored = () => peek() !== undefined
  const internalExpanded = signal(false)
  const isExpanded = () => anchored() && (props.expanded ?? internalExpanded())
  const bodyNatural = signal(0)
  /** The pinned slots' measured heights: they belong to the dock at every anchor, so its expanded height counts them. */
  const headerBlock = signal(0)
  const footerBlock = signal(0)
  const pinnedBlock = () => headerBlock() + footerBlock()
  const handleBlock = sheetDragHandleBlock(tokens)
  /**
   * A slot removed while the dock stays mounted takes its measuring view with it, so nothing would
   * write its block again: the absent slot is no block at all, never the height it last had.
   */
  effect(() => {
    if (props.header === undefined)
      headerBlock.set(0)
  })
  effect(() => {
    if (props.footer === undefined)
      footerBlock.set(0)
  })
  /** Whether a partial anchor exists at all: androidx builds it only when `peekHeightPx != sheetHeight`. */
  const twoAnchors = () =>
    anchored() && sheetHasTwoAnchors(handleBlock + pinnedBlock() + bodyNatural(), peek() ?? 0)

  const askExpanded = (next: boolean) => {
    if (!anchored() || next === isExpanded())
      return
    if (props.expanded === undefined)
      internalExpanded.set(next)
    props.onExpandedChange?.(next)
  }
  const handlePress = () => {
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    if (!twoAnchors())
      return
    askExpanded(!isExpanded())
  }

  /**
   * The dock's own drag: the SAME pinned 56dp/125dp·s⁻¹ rule as the modal. The inline dock has
   * no Hidden anchor, so a downward drag settles instead of dismissing. Height cannot bind an
   * animated value, so the live drag is a plain offset (`lift`).
   */
  const dragY = createAnimatedValue(0)
  const lift = signal(0)

  /** The frame the dock paints: the resting anchor plus the live lift, clamped between the anchors. */
  const shownHeight = () => sheetDockHeights({
    peek: peek() ?? 0,
    handleBlock,
    pinnedBlock: pinnedBlock(),
    bodyNatural: bodyNatural(),
    expanded: isExpanded(),
    lift: lift(),
  }).shown
  const dragAnchors = () => sheetDockAnchors({
    peek: peek() ?? 0,
    handleBlock,
    pinnedBlock: pinnedBlock(),
    bodyNatural: bodyNatural(),
  })
  const currentOffset = () => (isExpanded()
    ? dragAnchors().expanded
    : dragAnchors().partial)

  return {
    anchored,
    isExpanded,
    bodyNatural,
    headerBlock,
    footerBlock,
    twoAnchors,
    askExpanded,
    handlePress,
    dragY,
    lift,
    shownHeight,
    dragAnchors,
    currentOffset,
  }
}

export type DockModel = ReturnType<typeof createDockModel>
