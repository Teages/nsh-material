/**
 * The button family's pure value math: the drawn box a caller style pins over an icon button's size
 * row.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 */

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
