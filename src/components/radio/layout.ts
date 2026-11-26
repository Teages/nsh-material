/**
 * Radio's pure placement math: the 48dp row's boxes, the web hit-target frame and the bare host's
 * circle. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { ViewStyle } from 'nsh'
import { platform } from 'nsh'
import { SYS_A11Y } from '../../foundation/theme/tokens/sys'
import { radioTouchInset } from './geometry'

const ROW_HEIGHT = 48
/** NOTE: renderer-only row metrics — the hub publishes no token rows for them. */
const LABEL_GAP = 12
const ROW_PADDING = 8

/** Web hit-tests the border box, so `hitSlop` never grows it (see `radioTouchFrame`). */
const IS_WEB = platform.os === 'web'

/**
 * NOTE: web hit-tests the border box, so the press host grows to the 48dp target
 * with equal negative margins (native keeps `hitSlop`).
 */
export interface RadioTouchFrame {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
}

/** The grown web host, or `undefined` when the visual box already reaches the target. */
export function radioTouchFrame(visual: number): RadioTouchFrame | undefined {
  if (!IS_WEB || visual >= SYS_A11Y.minTouchTarget)
    return undefined
  const inset = radioTouchInset(visual, SYS_A11Y.minTouchTarget)
  return {
    width: SYS_A11Y.minTouchTarget,
    height: SYS_A11Y.minTouchTarget,
    marginTop: inset,
    marginRight: inset,
    marginBottom: inset,
    marginLeft: inset,
  }
}

/** The ink's local offset into the grown host: the `visual` box sits half the overshoot in from it. */
export function radioFrameOffset(
  frame: RadioTouchFrame,
  visual: number,
): { dx: number, dy: number } {
  return {
    dx: -radioTouchInset(visual, frame.width),
    dy: -radioTouchInset(visual, frame.height),
  }
}

export interface RadioRowPlacement {
  /**
   * The group row pads its glyph in from both edges; the labelled row needs none — the glyph's
   * 40dp circle supplies the leading inset.
   */
  padded: boolean
}

/** The 48dp row: tall enough to BE the press target (no hitSlop), glyph then label. */
export function radioRowPlacement(p: RadioRowPlacement): ViewStyle {
  return {
    minHeight: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: LABEL_GAP,
    ...(p.padded
      ? { paddingLeft: ROW_PADDING, paddingRight: ROW_PADDING }
      : {}),
  }
}

export interface RadioHostPlacement {
  /** The glyph circle's diameter (`stateLayer.size`). */
  visual: number
  /** `visual`'s corner radius, already resolved from the full shape token. */
  radius: number
  /** The grown web host, when the platform needs one. */
  frame: RadioTouchFrame | undefined
}

/** The bare control's press host: the grown web box, or the circle the ink is clipped by. */
export function radioHostStyle(p: RadioHostPlacement): ViewStyle {
  if (p.frame) {
    return {
      width: p.frame.width,
      height: p.frame.height,
      marginTop: p.frame.marginTop,
      marginRight: p.frame.marginRight,
      marginBottom: p.frame.marginBottom,
      marginLeft: p.frame.marginLeft,
      alignItems: 'center',
      justifyContent: 'center',
    }
  }
  return {
    width: p.visual,
    height: p.visual,
    borderRadius: p.radius,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  }
}

/** The 40dp state-layer circle the glyph draws in (its paint colour comes from the layer). */
export function radioStateLayerCircleStyle(p: { size: number, radius: number }): ViewStyle {
  return {
    width: p.size,
    height: p.size,
    borderRadius: p.radius,
    alignItems: 'center',
    justifyContent: 'center',
  }
}
