/**
 * Radio's pure placement math: the 48dp row's boxes, the bare host's circle, the shaped clip the
 * ink draws in, the state-layer circle the glyph draws in and the keyboard's focus ring. Numbers
 * in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

const ROW_HEIGHT = 48
/** NOTE: renderer-only row metrics — the hub publishes no token rows for them. */
const LABEL_GAP = 12
const ROW_PADDING = 8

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
}

/**
 * The bare control's press host: the drawn 40dp circle itself, grown to the 48dp target by
 * `hitSlop`. No clip here: a host that clips cuts its own web `hitSlop` with it (the ink draws in
 * `radioInkClip`).
 */
export function radioHostStyle(p: RadioHostPlacement): ViewStyle {
  return {
    width: p.visual,
    height: p.visual,
    borderRadius: p.radius,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The ink's shaped clip, inside a host that must not clip itself. */
export function radioInkClip(radius: number): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius,
    overflow: 'hidden',
    pointerEvents: 'none',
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

/**
 * The keyboard's focus ring: the sys indicator's `thickness`, anchored on the glyph's 20dp icon
 * box and drawn `outerOffset` outside it, in `secondary`.
 *
 * NOTE: no `outlineStyle` here. The glyph is no focus stop, so the ring follows the host's
 * `focus-visible` through the `group-focus-visible/md-radio:` class, and its resting
 * `outline-none` is the one switch: the inline width, colour and offset paint only while a class
 * says the outline is solid.
 */
export function radioFocusRing(md: BaseTheme): ViewStyle | null {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null || thickness <= 0 || offset <= 0)
    return null
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
  }
}
