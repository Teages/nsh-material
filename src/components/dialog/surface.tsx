/**
 * The basic dialog's mounted surface: it binds the token tree and theme source, creates the card and
 * scrim transition, binds the open focus pass, and composes the scrim and card layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { DialogTokenContract } from './tokens'
import type { DialogOverlayProps } from './types'

import { createCentredModalTransition } from '../../foundation/modal-transition'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { DialogCard } from './card'
import { bindDialogOpenFocus } from './focus'
import { createDialogModel } from './model'
import { DialogScrim } from './scrim'
import { DIALOG_TOKEN_NAME, DIALOG_TOKENS } from './tokens'

/**
 * The dialog surface: scrim + card, each with its own motion. Mounted fresh per
 * open, so the enter motions animate every opening.
 */
export function DialogSurface(props: DialogOverlayProps) {
  const themeSource = useMaterialThemeSource()
  const tokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const md = useMaterialTheme()
  const { card, scrim } = createCentredModalTransition(md, {
    open: () => props.open,
    onExited: () => props.onExited(),
  })
  const model = createDialogModel(props, { md, tokens, themeSource, card, scrim })

  bindDialogOpenFocus(model)

  return (
    <>
      <DialogScrim model={model} />
      <DialogCard model={model} />
    </>
  )
}
