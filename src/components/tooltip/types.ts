/**
 * Tooltip's public props plus the mounted pill's internal contract.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

import type { Bounds, JSX } from 'nsh'

/** Relation to the anchor (androidx TooltipAnchorPosition); start/end are LTR only (no direction channel). */
export type TooltipCaretPlacement = 'above' | 'below' | 'start' | 'end'

export interface TooltipProps {
  label: string
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  /** Opt-in caret triangle pointing at the anchor (default: none, as in androidx). */
  caret?: TooltipCaretPlacement
  /** `"longpress"` (default) times the reveal; `"controlled"` shows while `open`, no gestures. */
  trigger?: 'longpress' | 'controlled'
  /**
   * `"anchor"` (default): one element that reads the wrapped content and offers the tooltip as a
   * labeled action. `"neutral"`: out of the tree and the Tab order, so a control keeps its own focus.
   */
  wrapper?: 'anchor' | 'neutral'
  /** A caller's reveal reason, OR-ed into the channel; Escape suppresses it until it flips again. */
  reveal?: boolean
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /** The hide request when another tooltip takes the single open slot (guidelines §Behavior). */
  onDismiss?: () => void
  /** Observes the caret's real rendered frame within the pill (the headless-evidence channel). */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

/** The mounted pill: the wrapper's reveal state plus its own exit report. */
export type TooltipPillProps = TooltipProps & {
  shown: boolean
  onExited: () => void
}
