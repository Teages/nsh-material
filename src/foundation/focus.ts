/**
 * Silent programmatic focus: the focus a component moves itself — a modal's open pass onto its
 * close button, the `initialFocus` a dialog honours — is no person's keyboard navigation, so a
 * tooltip on the node it lands on reveals nothing for that focus edge. A pill shown with a
 * dialog's initial focus holds the newest Escape binding, and the user's first Escape only
 * dismisses the pill instead of reaching the dialog.
 *
 * `focusSilently` marks the node and focuses it; `consumeSilentFocus` is the one read — a
 * control's own focus handler asks it before it reveals — and the mark is spent by that read. A
 * Tab onto the same node later is an ordinary keyboard reveal: it carries no mark.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/accessibility.md (the keyboard
 *   focus is the reveal channel; a focus the library sets is not a person navigating)
 * - nsh's website/elements/view.md (`ViewRef.focus()` delivers `onFocus` "as Tab does")
 */

import type { ViewRef } from 'nsh'

/**
 * How long a mark waits for its focus edge. A focus the platform refuses or drops (a node that is
 * not a stop yet, a disabled control) delivers no `onFocus`, so the mark lapses by itself rather
 * than swallowing a later keyboard reveal on the same node.
 */
const SILENT_FOCUS_TTL_MS = 500

/** The nodes focused silently and when: a `WeakMap`, so a node that goes takes its mark with it. */
const silentFocus = new WeakMap<ViewRef, number>()

/** Focuses `node` as the library's own act: a tooltip on it reveals nothing for this focus edge. */
export function focusSilently(node: ViewRef | undefined): void {
  if (node === undefined)
    return
  silentFocus.set(node, Date.now())
  node.focus()
}

/**
 * Whether the focus edge on `node` is a silent one: true once per `focusSilently` call, and only
 * within the TTL — a stale mark (the focus was refused or dropped) reads false and is dropped.
 */
export function consumeSilentFocus(node: ViewRef | undefined): boolean {
  if (node === undefined)
    return false
  const at = silentFocus.get(node)
  if (at === undefined)
    return false
  silentFocus.delete(node)
  return Date.now() - at <= SILENT_FOCUS_TTL_MS
}
