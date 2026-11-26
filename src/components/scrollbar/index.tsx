/**
 * MD3 non-interactive scrollbar and scroll area.
 *
 * The family is split by layer: `types` (props + the reported metrics), `geometry` (pure value
 * math), `layout` (pure placement math), `model` (the bar's prop/token reads and the scroll area's
 * metrics and visibility), `fade` (the auto-hide timing) and one file per rendered layer (`bar` =
 * the Scrollbar overlay, `track`, `thumb`, `scroll-area` = the real Scroll host). This file
 * preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 * NOTE: m3.material.io has no scrollbar page.
 */

export { Scrollbar } from './bar'
export type { ScrollbarGeometryInput, ScrollbarThumbGeometry } from './geometry'
export { scrollbarThumbGeometry } from './geometry'
export { ScrollArea } from './scroll-area'
export * from './tokens'
export type {
  ScrollAreaMetrics,
  ScrollAreaProps,
  ScrollbarDirection,
  ScrollbarOrientation,
  ScrollbarProps,
} from './types'
