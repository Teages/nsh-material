/**
 * MD3 snackbar: a brief inverse-surface pill with an optional text action and
 * close affordance, anchored near the bottom edge.
 *
 * The family is split by layer: `types` (props + the mounted pill's contract), `data` (resolvers
 * over the token tree), `timing` (the auto-dismiss table), `motion` (the alpha/rise springs and
 * the exit bookkeeping), `layout` (the pill's frames, targets and text box), `model` (the open
 * latch, the announcement/timer/Escape effects and the pill's own signals) and one file per
 * rendered layer (`action`, `dismiss-action`, `body`, `pill`). This file composes those layers
 * and preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 *
 * Web: Alt+G focuses the latest actionable pill (accessibility.md; appearing
 * never moves focus). See ./action-shortcut.
 */

import type { SnackbarProps } from './types'

import { createSnackbarModel } from './model'
import { SnackbarPill } from './pill'

export { SnackbarAction } from './action'
export { SnackbarPillBody } from './body'
export { snackbarColors } from './data'
export type { SnackbarColors, SnackbarInteraction } from './data'
export { SnackbarDismissAction } from './dismiss-action'
export { snackbarContainerStyle } from './layout'
export { createSnackbarMotion } from './motion'
export { snackbarDurationMs } from './timing'
export * from './tokens'
export type { SnackbarDurationName, SnackbarProps } from './types'

/** A brief inverse-surface pill: supporting text, an optional action and a close affordance. */
export function Snackbar(props: SnackbarProps) {
  // The pill stays mounted past `open` until its exit finishes, so every close animates out.
  const model = createSnackbarModel(props)

  return (
    <If when={model.mounted()}>
      <SnackbarPill {...props} onExited={() => model.mounted.set(false)} />
    </If>
  )
}
