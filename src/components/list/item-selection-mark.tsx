/**
 * ListItem's selection layer: a decorative radio (single) or checkbox (multiple) so selection is
 * not color alone. A render helper (not a component) so the call site stays a JSX binding.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { JSX } from 'nsh'
import type { ListItemModel } from './model'

import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'

/** The selection mark drawn beside a `selectionMode` row (20dp, the row's icon size). */
const SELECTION_MARK = 20

/** A decorative radio (single) or checkbox (multiple) so selection is not color alone. */
export function renderSelectionMark(m: ListItemModel): JSX.Element | null {
  const mode = m.selectionMode()
  if (mode === undefined)
    return null
  const color = m.colors().trailingIcon
  const on = m.props.selected === true
  if (mode === 'single') {
    return (
      <View style={{
        width: SELECTION_MARK,
        height: SELECTION_MARK,
        borderRadius: SELECTION_MARK / 2,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      >
        <If when={on}>
          <View style={{
            width: SELECTION_MARK / 2,
            height: SELECTION_MARK / 2,
            borderRadius: SELECTION_MARK / 4,
            backgroundColor: color,
          }}
          />
        </If>
      </View>
    )
  }
  return (
    <View style={{
      width: SELECTION_MARK,
      height: SELECTION_MARK,
      borderRadius: 2,
      borderWidth: on
        ? 0
        : 2,
      borderColor: color,
      backgroundColor: on
        ? color
        : 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    }}
    >
      <If when={on}>
        <InternalGlyph name="check" size={14} color={m.colors().container} />
      </If>
    </View>
  )
}
