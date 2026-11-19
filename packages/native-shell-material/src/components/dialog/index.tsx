/**
 * MD3 dialogs: `Dialog` (a modal card over a scrim) and `FullScreenDialog`.
 *
 * The family is split by layer: `types` (props), `tokens` (values), `data` (the action-row
 * projection), `model` (the mount latch, the dismissal path and the surfaces' reads), `motion` (the
 * scrim/card/surface timelines and their exit bookkeeping), `keys`/`focus` (the Escape binding and
 * the open focus pass), `icon-slot`/`action-theme`/`focus-trap` (the shared slots) and one file per
 * rendered layer (`scrim`, `card`, `headline`, `content`, `actions`, `surface`,
 * `full-screen-surface`, `full-screen-header`), with one root per variant (`dialog`,
 * `full-screen`). This file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

export { Dialog } from './dialog'
export { FullScreenDialog } from './full-screen'
export * from './tokens'
export type { DialogAction, DialogIcon, DialogProps, FullScreenDialogProps } from './types'
