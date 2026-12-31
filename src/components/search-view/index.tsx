/* Material 3 docked and full-screen search views.
 *
 * The family is split by layer: `types` (props + unions), `tokens` (values), `data` (resolvers over
 * the token tree), `geometry`/`layout` (pure value and placement math), `model` (the refs, the
 * built-in rows' roving focus and the reads over props/tokens), `motion` (the surface timeline and
 * its exit bookkeeping), `a11y`/`keys` (the open focus pass, the result announcement and the Escape
 * binding) and one file per rendered layer (`action-target`, `back-affordance`, `bar-header`,
 * `divided-header`, `divider`, `result-rows`, `results`, `docked-frame`, `docked-surface`,
 * `full-screen-surface`, `surface`). This file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchViewProps } from './types'

import { Keyboard } from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import { createMountLatch } from '../../foundation/motion'
import { bindSearchViewKeys } from './keys'
import { SearchSurface } from './surface'

export * from './tokens'

export type { SearchResultItem, SearchViewLayout, SearchViewProps, SearchViewVariant } from './types'

/** Renders the docked or full-screen Material 3 search surface with a query field and results. */
export function SearchView(props: SearchViewProps) {
  const mount = createMountLatch(() => props.open)

  const close = () => {
    Keyboard.dismiss()
    props.onOpenChange?.(false)
  }
  bindSearchViewKeys(props, close)

  const onExited = () => {
    mount.markExited()
    const returnFocus = props.returnFocus
    if (returnFocus === undefined)
      return
    // After the unmount commit: the trigger sits outside the native modal's
    // focus scope until then.
    setTimeout(() => {
      if (!props.open)
        returnFocus()
    }, 0)
  }

  return (
    <If when={mount.mounted()}>
      <ModalSurface
        open={mount.mounted()}
        onDismissAttempt={close}
        placement="center"
      >
        <SearchSurface {...props} onClose={close} onExited={onExited} />
      </ModalSurface>
    </If>
  )
}
