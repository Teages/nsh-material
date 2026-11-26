/**
 * The standard Side sheet: the inline dock with the content column, no scrim and no motion — the
 * root mounts it while the caller keeps it open.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { SideSheetTokenContract } from './tokens'
import type { SideSheetProps } from './types'

import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SideSheetContent } from './content'
import { SideSheetDock } from './dock'
import { createSideSheetModel } from './model'
import { SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS } from './tokens'

/** The standard dock: the inline sheet the caller's `open` gates. */
export function SideSheetStandard(props: SideSheetProps) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  const md = useMaterialTheme()
  const model = createSideSheetModel(props, tokens, md)
  return (
    <SideSheetDock model={model}>
      <SideSheetContent {...props} />
    </SideSheetDock>
  )
}
