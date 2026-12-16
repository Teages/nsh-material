/**
 * The RichTooltip's public surface types: the props, the optional action and the inline link, plus
 * the internal props a mounted pill receives from the wrapper.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { TooltipCaretPlacement } from '../tooltip'

/** The rich tooltip's optional action: pressed while the tooltip shows. */
export interface RichTooltipAction {
  label: string
  onPress: () => void
}

/** One inline link in the rich tooltip (guidelines §Usage: hyperlinks). */
export interface RichTooltipLink {
  label: string
  /** Runs on press; unlike an action, the tooltip stays shown. */
  onPress: () => void
}

export interface RichTooltipProps {
  /** Optional headline line (title-small; the hub's subhead slot). */
  headline?: string
  /** The tooltip's body text (the hub's supporting text); omit it for a `content` body. */
  text?: string
  /**
   * The tooltip's body line in place of `text`, under the `headline`: any content, in the same
   * pill (its container, caret, link and actions, motion and dismissal paths), with its own spacing.
   * With neither `headline` nor `text`, give the pill its spoken text through `accessibilityLabel`.
   */
  content?: JSX.Element
  /**
   * What the show edge announces when the body is a `content` with no `headline`/`text` to read
   * (the pill itself stays unlabeled: a labelled container would hide its interactive children).
   */
  accessibilityLabel?: string
  /** First text button; hides the tooltip after `onPress` (rendered before `secondaryAction`). */
  action?: RichTooltipAction
  /** Second text button ("up to two"); either action keeps a no-`autoHideMs` tooltip persistent. */
  secondaryAction?: RichTooltipAction
  /** `role="link"` stop between body and buttons (accessibility.md §Focus order); keeps it shown. */
  link?: RichTooltipLink
  /** Opt-in caret triangle pointing at the anchor (default: none, as in androidx). */
  caret?: TooltipCaretPlacement
  /** Observes the caret's real rendered frame within the pill (the headless-evidence channel). */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  /**
   * `"longpress"` (default) reveals on long press/hover/tap, and on the keyboard focus.
   * `"hover"`: the pointer alone reveals. Only hover enter/leave are attached — no press, long
   * press, focus or accessibility action on the wrapper — so a control inside keeps all of its own
   * (the wrapper is neutral, whatever `wrapper` says). A pointer going down inside hides the tooltip
   * without taking the press.
   * `"controlled"` shows while `open`.
   */
  trigger?: 'longpress' | 'hover' | 'controlled'
  /**
   * The anchor's name when the content has no readable text (an icon-only tile). Ignored by
   * `"neutral"`, `"hover"` and `"controlled"`, which leave the name to the control inside.
   */
  anchorLabel?: string
  /**
   * `"anchor"` (default): the wrapper is one accessibility element that offers the tooltip as a
   * labeled action. `"neutral"`: it stays out of the tree and the Tab order, so a control inside
   * keeps its own role and focus (drive the reveal with `trigger="hover"` or `"controlled"`).
   */
  wrapper?: 'anchor' | 'neutral'
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /**
   * Every hide request: the pointer leaving a transient tooltip, a pointer going down under
   * `"hover"`, Escape, an action press, the transient running out, or another tooltip taking the slot.
   */
  onDismiss?: () => void
  /** Auto-hide delay in ms, default 1500; with a link or action the tooltip is persistent instead. */
  autoHideMs?: number
  /**
   * Hover reveal delay in ms, default 0 (the hover reveals at once). The pointer leaving first
   * cancels it. A fresh reveal's only: skipped while another tooltip is shown and for a short
   * moment after one closed (the pointer moving on from one tooltip to the next), and cancelled by
   * a pointer going down.
   */
  delay?: number
  /**
   * Off: the tooltip shows nothing (a controlled `open` included), ignores every trigger, and hides
   * what it was showing. The caller turns it back on; nothing reports a hide.
   */
  disabled?: boolean
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string
  /** Style passthrough for the wrapper. */
  style?: any
}

/** The rich tooltip's own props plus the mounted pill's shown state, hide path and reports. */
export type RichTooltipPillProps = RichTooltipProps & {
  shown: boolean
  /** What the show edge announces: the headline and the body, either alone, the caller's `accessibilityLabel`, or '' (nothing to read). */
  announcement: string
  anchorMid?: number
  /** The surrounding Overlay places the pill; it stays in normal flow. */
  portaled?: boolean
  onHide: () => void
  onActionFocus: () => void
  onActionBlur: () => void
  onLinkFocus: () => void
  onLinkBlur: () => void
  onPillRef: (node: ViewRef) => void
  onPillSize: (size: { width: number, height: number }) => void
  onExited: () => void
}
