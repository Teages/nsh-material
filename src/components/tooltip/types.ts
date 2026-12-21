/**
 * Tooltip's public props plus the mounted pill's internal contract.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt (§rememberTooltipState `isPersistent`)
 * - .agents/skills/material-implementation/source/androidx-material3/internal/BasicTooltip.kt
 */

import type { Bounds, JSX, ViewRef } from 'nsh'

/** Relation to the anchor (androidx TooltipAnchorPosition); start/end are LTR only (no direction channel). */
export type TooltipCaretPlacement = 'above' | 'below' | 'start' | 'end'

export interface TooltipProps {
  label: string
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  /**
   * Opt-in caret triangle pointing at the anchor (default: none, as in androidx). A caret pill keeps
   * its anchor-relative frame; a caret-less one is an Overlay — no ancestor's `overflow: hidden`
   * clips it, and it flips or slides to stay inside the viewport.
   */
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
  /**
   * Hover reveal delay in ms, default 400 (`TOOLTIP_HOVER_DELAY_MS`): nothing flashes when a
   * control slides under the pointer. `0` reveals at once. A fresh hover's only — skipped while
   * another tooltip is shown and for a short moment after one closed (the pointer moving on from
   * one tooltip to the next) — and cancelled by the pointer leaving or going down first.
   */
  delay?: number
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /**
   * Stays up until it is dismissed (androidx `isPersistent`; default `false`). Once revealed by any
   * channel — a hover, a focus, a long press, the AT action, a caller's `reveal` or a controlled
   * `open` — no transient timer runs, and neither the pointer leaving the anchor nor a blur hides
   * it. What dismisses it: Escape, a press outside the anchor, the anchor's own press (the wrapper's
   * toggle), another tooltip taking the single open slot, or a controlled `open` change.
   */
  persistent?: boolean
  /** The controlled hide request on Escape or when another tooltip takes the open slot. */
  onDismiss?: () => void
  /** Observes the caret's real rendered frame within the pill (the headless-evidence channel). */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

/** The mounted pill: the wrapper's reveal state, its placement owner and its own exit report. */
export type TooltipPillProps = TooltipProps & {
  shown: boolean
  /** The surrounding Overlay places the pill: it stays in normal flow, with no anchor-relative frame. */
  portaled?: boolean
  /** Reports the pill's root view for the trigger's `accessibilityDescribedBy`. */
  onPillRef?: (node: ViewRef) => void
  onExited: () => void
}
