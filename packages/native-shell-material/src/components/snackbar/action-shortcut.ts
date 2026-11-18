/**
 * Web Alt+G focuses the most recently shown actionable snackbar.
 *
 * accessibility.md: a shortcut such as Alt+G moves focus to a snackbar
 * that has an action, and appearing does not move focus by itself.
 * Several pills can be open on one catalog page. keymap match order
 * follows the tree, so each open pill records itself and every binding
 * focuses the latest record.
 */

let nextSeq = 0
const focuses = new Map<number, () => void>()

/** Record `focus` as the newest actionable snackbar. The return unregisters it. */
export function registerSnackbarActionFocus(focus: () => void): () => void {
  const seq = ++nextSeq
  focuses.set(seq, focus)
  return () => {
    focuses.delete(seq)
  }
}

/** Move focus to the actionable snackbar that appeared most recently. */
export function focusLatestSnackbarAction(): void {
  let best = -1
  let focus: (() => void) | undefined
  for (const [seq, fn] of focuses) {
    if (seq >= best) {
      best = seq
      focus = fn
    }
  }
  focus?.()
}
