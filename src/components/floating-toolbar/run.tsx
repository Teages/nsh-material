/**
 * The floating run's row layer: the caller's actions as 48dp cells, each wired to the roving group and
 * to the family's selection/press reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { RovingFocus } from '../../foundation/roving-focus'
import type { FloatingToolbarItem } from '../toolbar/action-model'
import type { FloatingToolbarModel } from './model'

import { FloatingToolbarItemCell } from './item'

/** The actions in the run, in caller order (the collapse survivor alone, or the fitting prefix). */
export function FloatingToolbarRun(props: {
  model: FloatingToolbarModel
  roving: RovingFocus
  items: () => FloatingToolbarItem[]
}) {
  const m = props.model

  return (
    <Each of={props.items()} key={item => item.id}>
      {(item, index) => (
        <FloatingToolbarItemCell
          item={item}
          horiz={m.horiz}
          expanded={m.labelsVisible}
          variant={m.variant}
          selected={() => m.selected(item().id)}
          selectable={m.selectable}
          disabled={() => m.disabled(item().id)}
          testID={() => m.itemTestID(item().id)}
          onPress={m.press}
          itemRef={props.roving.itemProps(index()).ref}
          itemOnFocus={props.roving.itemProps(index()).onFocus}
          itemOnBlur={props.roving.itemProps(index()).onBlur}
        />
      )}
    </Each>
  )
}
