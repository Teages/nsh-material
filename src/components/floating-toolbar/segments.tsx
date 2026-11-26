/**
 * The floating pill's segment layer: the caller's leading/content/trailing slots around the action
 * run, each slot measured into the overflow budget.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { JSX } from 'nsh'
import type { RovingFocus } from '../../foundation/roving-focus'
import type { FloatingToolbarItem } from '../toolbar/action-model'
import type { FloatingToolbarModel } from './model'

import { View } from 'nsh'
import { floatingToolbarSlotBox } from './layout'
import { FloatingToolbarRun } from './run'

/** A caller slot: its own wrapper, measured on the pill's main axis. */
function slotSegment(input: {
  model: FloatingToolbarModel
  element: JSX.Element | undefined
  testID: string
  measure: (main: number) => void
}): JSX.Element | null {
  const { model, element } = input
  if (element === undefined)
    return null
  return (
    <View
      testID={model.props.testID
        ? `${model.props.testID}-${input.testID}`
        : undefined}
      onLayout={({ bounds }) => input.measure(model.horiz()
        ? bounds.size.width
        : bounds.size.height)}
      style={floatingToolbarSlotBox()}
    >
      {element}
    </View>
  )
}

/**
 * The pill's segments in androidx's order: `leadingContent`, the run (with the
 * caller's `content`), `trailingContent`; only `content` is always visible.
 */
export function FloatingToolbarSegments(props: {
  model: FloatingToolbarModel
  roving: RovingFocus
  items: () => FloatingToolbarItem[]
}) {
  const m = props.model

  return (
    <>
      {m.effectiveExpanded() && !m.collapseActive()
        ? slotSegment({
            model: m,
            element: m.props.leading,
            testID: 'leading',
            measure: main => m.leadingMain.set(main),
          })
        : null}
      <FloatingToolbarRun model={m} roving={props.roving} items={props.items} />
      {!m.collapseActive()
        ? slotSegment({
            model: m,
            element: m.props.content,
            testID: 'content',
            measure: main => m.contentMain.set(main),
          })
        : null}
      {m.effectiveExpanded() && !m.collapseActive()
        ? slotSegment({
            model: m,
            element: m.props.trailing,
            testID: 'trailing',
            measure: main => m.trailingMain.set(main),
          })
        : null}
    </>
  )
}
