/**
 * MD3 side sheets: a standard inline dock or a modal scrim overlay, docked to the trailing edge with
 * a headline, always-present close and optional actions.
 *
 * The family is split by layer: `types` (props), `tokens` (values), `geometry` (the width rule),
 * `data` (resolvers over the token rows), `layout` (placement math), `model` (the reads every layer
 * combines plus the one dismissal path), `motion` (the panel slide, the scrim fade and the exit
 * bookkeeping), `focus` (the open pass and the Tab cycle), `keys` (the focus-independent Escape
 * binding) and one file per rendered layer
 * (`dock`, `header`, `action-theme`, `actions`, `content`, `scrim`, `overlay`,
 * `standard-sheet`). This file owns the mount latch, composes those layers and preserves the
 * family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 *
 * No Compose SideSheet exists in the pinned snapshot (only the scrim does);
 * accessibility.md: the dock is a `dialog` named by the headline.
 */

import type { SideSheetProps } from './types'

import { effect, signal } from 'nsh'
import { SideSheetOverlay } from './overlay'
import { SideSheetStandard } from './standard-sheet'

export { sideSheetWidth } from './geometry'
export * from './tokens'
export type { SideSheetAction, SideSheetIcon, SideSheetProps, SideSheetVariant } from './types'

/** Side sheets: a standard inline dock or a modal scrim overlay. */
export function SideSheet(props: SideSheetProps) {
  const variant = () => props.variant
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'

  // The modal overlay stays mounted through its exit (the overlay reports via onExited).
  const mounted = signal(false)
  effect(() => {
    if (modal() && open())
      mounted.set(true)
  })

  return (
    <>
      <If when={!modal() && open()}>
        <SideSheetStandard {...props} />
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          <SideSheetOverlay {...props} onExited={() => mounted.set(false)} />
        </If>
      </If>
    </>
  )
}
