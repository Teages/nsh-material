/**
 * The button family's pure value math: the icon button's 48dp press frame and the visual box a
 * caller style pins.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 */

import { SYS_A11Y } from '../../foundation/theme/tokens/sys'

function readStyleLength(style: unknown, key: 'width' | 'height'): number | undefined {
  if (Array.isArray(style)) {
    let found: number | undefined
    for (const entry of style)
      found = readStyleLength(entry, key) ?? found
    return found
  }
  if (style !== null && typeof style === 'object' && key in style) {
    const value = (style as Record<string, unknown>)[key]
    if (typeof value === 'number')
      return value
  }
  return undefined
}

/** The box the web press host grows to, with the margins that keep the visual box in place. */
export interface IconButtonTouchFrame {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
}

/**
 * NOTE: web hit-tests `elementFromPoint` against the border box (`hitSlop` never
 * grows it), so the press host grows to the 48dp target (specs.md "Target
 * sizes") and equal negative margins keep the margin box on the visual box.
 */
export function iconButtonTouchFrame(
  width: number,
  height: number,
  minTarget: number = SYS_A11Y.minTouchTarget,
): IconButtonTouchFrame {
  const targetWidth = Math.max(width, minTarget)
  const targetHeight = Math.max(height, minTarget)
  return {
    width: targetWidth,
    height: targetHeight,
    marginTop: (height - targetHeight) / 2,
    marginRight: (width - targetWidth) / 2,
    marginBottom: (height - targetHeight) / 2,
    marginLeft: (width - targetWidth) / 2,
  }
}

/** The drawn box: a caller `style` width/height wins over the size row's. */
export function iconButtonVisualSize(
  style: unknown,
  width: number,
  height: number,
): { width: number, height: number } {
  return {
    width: readStyleLength(style, 'width') ?? width,
    height: readStyleLength(style, 'height') ?? height,
  }
}
