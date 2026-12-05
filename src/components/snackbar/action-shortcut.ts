/**
 * Web Alt+G focuses the most recently shown actionable snackbar.
 *
 * accessibility.md: appearing never moves focus; a shortcut moves it to an
 * actionable snackbar. Several pills can be open, so each records itself and
 * every binding focuses the latest record.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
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
