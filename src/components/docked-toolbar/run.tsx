/**
 * The docked run's row layer: the caller's rows in order — an action cell, a custom slot or a
 * decorative divider — each carrying the run's trailing space and the roving group's item wiring.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { RovingFocus, RovingWebHandoff } from '../../foundation/roving-focus'
import type { DockedToolbarModel } from './model'

import { View } from 'nsh'
import { Divider } from '../divider'
import { DockedToolbarActionCell } from './item'
import {
  dockedToolbarDividerBox,
  dockedToolbarRowTrailingSpace,
  dockedToolbarSlotBox,
} from './layout'

/**
 * The divider rule's height: the toolbars pages publish none, so this HOUSE value
 * is half the 48dp action cell.
 */
const DIVIDER_HEIGHT = 24

export function DockedToolbarRun(props: {
  model: DockedToolbarModel
  roving: RovingFocus
  /** The run's per-item wiring, with web's refocus after a stop moves. */
  itemProps: RovingWebHandoff['itemProps']
}) {
  const m = props.model
  const roving = props.roving
  const rowsData = () => m.rows().rows
  const rowTrailingSpace = (index: number) => dockedToolbarRowTrailingSpace({
    index,
    count: rowsData().length,
    overflowing: m.overflowing(),
    betweenSpace: m.betweenSpace(),
  })

  return (
    <Each of={rowsData()} key={row => row.item.id}>
      {(row, index) => {
        const data = row()
        if (data.kind === 'divider') {
          // Decorative (divider/accessibility.md): the wrapper keeps it out of the
          // accessibility tree and the roving group.
          return (
            <View
              testID={m.props.testID
                ? `${m.props.testID}-${data.item.id}`
                : undefined}
              focusable={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={dockedToolbarDividerBox(rowTrailingSpace(index()))}
            >
              <Divider
                orientation="vertical"
                style={{ height: DIVIDER_HEIGHT }}
              />
            </View>
          )
        }
        if (data.kind === 'slot') {
          // The caller's element as-is (guidelines §Flexibility & slots); its own
          // controls keep their own Tab stops, so the roving group never claims it.
          return (
            <View
              testID={m.props.testID
                ? `${m.props.testID}-${data.item.id}`
                : undefined}
              style={dockedToolbarSlotBox(rowTrailingSpace(index()))}
            >
              {data.item.slot}
            </View>
          )
        }
        const rovingIndex = data.rovingIndex
        const rovingItem = rovingIndex >= 0
          ? props.itemProps(rovingIndex)
          : undefined
        return (
          <DockedToolbarActionCell
            item={() => data.item}
            variant={m.variant}
            selected={() => m.props.value === data.item.id}
            selectable={m.selectable}
            disabled={() => m.props.disabledIds?.includes(data.item.id) ?? false}
            testID={() => (m.props.testID
              ? `${m.props.testID}-${data.item.id}`
              : data.item.id)}
            onPress={m.press}
            trailingSpace={() => rowTrailingSpace(index())}
            onItemLayout={m.props.onItemLayout}
            tabStop={() => rovingIndex >= 0 && roving.isStop(rovingIndex)}
            itemRef={rovingItem?.ref}
            itemOnFocus={rovingItem?.onFocus}
            itemOnBlur={rovingItem?.onBlur}
          />
        )
      }}
    </Each>
  )
}
