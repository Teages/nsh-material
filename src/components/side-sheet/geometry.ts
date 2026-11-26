/**
 * The Side sheet's width rule: the caller's request (or the container default) capped at the hub's
 * 400dp maximum.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import { SIDE_SHEET_DEFAULT_WIDTH } from './tokens'

/** The hub's measurements table: 400dp max width. */
const MAX_WIDTH = 400

/** The requested width (default: the container.width token) capped at the hub's 400dp max. */
export function sideSheetWidth(
  requested?: number,
  fallback = SIDE_SHEET_DEFAULT_WIDTH,
): number {
  return Math.min(requested ?? fallback, MAX_WIDTH)
}
