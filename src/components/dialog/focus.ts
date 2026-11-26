/**
 * Dialog's focus layer: the open focus pass (the caller's `initialFocus`, else the first control,
 * else the surface) and the focus-trap sentinels' wrap targets.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 */

import type { ViewRef } from 'nsh'
import type { DialogModel, FullScreenDialogModel } from './model'
import type { DialogAction, DialogProps } from './types'

import { effect, setAccessibilityFocus } from 'nsh'

function requestedFocus(initial: DialogProps['initialFocus']): ViewRef | undefined {
  return typeof initial === 'function'
    ? initial()
    : initial
}

function enabledAction(action: DialogAction | undefined, node: ViewRef | undefined): ViewRef | undefined {
  return action != null && action.disabled !== true
    ? node
    : undefined
}

export function bindDialogOpenFocus(model: DialogModel) {
  const { props, nodes } = model
  // accessibility.md §Initial focus: the caller's `initialFocus`, else the
  // first rendered action, else the card. Runs after this pass's elements exist.
  effect(() => {
    if (!props.open)
      return
    const node = requestedFocus(props.initialFocus)
      ?? nodes.dismiss
      ?? nodes.confirm
      ?? nodes.card
    if (node) {
      // Screen-reader focus AND keyboard focus (the native dialog has no
      // auto-focus). A `focusable={false}` node (the card fallback) ignores the
      // keyboard call and keeps the a11y one.
      setAccessibilityFocus(node)
      node.focus()
    }
  })
}

// The sentinels sit outside the caller's form, so a caller-named field is
// the first stop and the last enabled action is the last.
export function dialogFocusFirst(model: DialogModel) {
  const node = requestedFocus(model.props.initialFocus)
    ?? enabledAction(model.props.dismiss, model.nodes.dismiss)
    ?? enabledAction(model.props.confirm, model.nodes.confirm)
  node?.focus()
}

export function dialogFocusLast(model: DialogModel) {
  const node = enabledAction(model.props.confirm, model.nodes.confirm)
    ?? enabledAction(model.props.dismiss, model.nodes.dismiss)
    ?? requestedFocus(model.props.initialFocus)
  node?.focus()
}

export function bindFullScreenOpenFocus(model: FullScreenDialogModel) {
  const { props, nodes } = model
  effect(() => {
    if (!props.open)
      return
    const node = requestedFocus(props.initialFocus)
      ?? nodes.close
      ?? nodes.confirm
      ?? nodes.surface
    if (node) {
      setAccessibilityFocus(node)
      node.focus()
    }
  })
}

export function fullScreenFocusFirst(model: FullScreenDialogModel) {
  model.nodes.close?.focus()
}

export function fullScreenFocusLast(model: FullScreenDialogModel) {
  const node = enabledAction(model.props.confirm, model.nodes.confirm) ?? model.nodes.close
  node?.focus()
}
