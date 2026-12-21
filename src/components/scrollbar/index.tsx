/**
 * MD3 scrollbars and scroll area: the visual-only bar and the interactive one (androidx
 * `nonInteractiveScrollbar` / `interactiveScrollbar`), each over a scroll host's metrics, plus
 * `ScrollArea`, the native Scroll host that draws either.
 *
 * The family is split by layer: `types` (props + the reported metrics), `geometry` (pure value
 * math), `pointer` (the interactive bar's pure pointer math), `layout` (pure placement math),
 * `model` (the bar's token reads and the scroll area's metrics and visibility), `gesture` (the
 * interactive bar's pointer state machine), `fade` (the auto-hide timing) and one file per rendered
 * layer (`bar` = the visual-only overlay, `interactive-bar` = the one that takes presses, `track`,
 * `thumb`, `scroll-area` = the real Scroll host). This file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 * NOTE: m3.material.io has no scrollbar page.
 */

export { Scrollbar } from './bar'
export type { ScrollbarGeometryInput, ScrollbarThumbGeometry } from './geometry'
export { scrollbarThumbGeometry } from './geometry'
export { InteractiveScrollbar } from './interactive-bar'
export * from './pointer'
export { ScrollArea } from './scroll-area'
export * from './tokens'
export type {
  InteractiveScrollbarProps,
  ScrollAreaMetrics,
  ScrollAreaProps,
  ScrollbarDirection,
  ScrollbarMetricsProps,
  ScrollbarOrientation,
  ScrollbarProps,
  ScrollbarThumbInteraction,
} from './types'
