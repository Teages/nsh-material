/**
 * Card's reactive read model: every read over props and the variant's token tree, each member a
 * closure over the SAME props object — the component body runs once, so a style expression is
 * where a read becomes a dependency. Placement stays out: the render host takes these reads and
 * hands them to `./styles`.
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Card.kt
 */

import type { PressedLayer } from '../../foundation/ripple'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CardVariantTokenContract } from './tokens'
import type { CardProps } from './types'

import { computed } from 'nsh'
import { blend, withAlpha } from '../../foundation/style'

export function createCardModel(
  props: CardProps,
  tokens: ComponentTokenTree<CardVariantTokenContract>,
) {
  const disabled = () => props.disabled === true
  const enabledContainer = () => tokens.container.color()
  const container = computed(() => {
    const row = tokens.disabled.container
    const color = row.color()
    return disabled() && color !== null
      ? withAlpha(color, row.opacity())
      : enabledContainer()
  })
  const hoverLayer = computed(() =>
    blend(enabledContainer(), tokens.hover.stateLayer.color(), tokens.hover.stateLayer.opacity()),
  )
  const focusLayer = computed(() =>
    blend(enabledContainer(), tokens.focus.stateLayer.color(), tokens.focus.stateLayer.opacity()),
  )
  /** The press feedback's one layer: the pressed state-layer row. */
  const pressedLayer = (): PressedLayer => ({
    color: tokens.pressed.stateLayer.color(),
    opacity: tokens.pressed.stateLayer.opacity(),
  })
  /** `null` color = no disabled border. */
  const disabledBorder = () => {
    const row = tokens.disabled.outline
    const color = row.color()
    return color === null
      ? undefined
      : withAlpha(color as string, row.opacity())
  }
  const actionable = () => props.onPress !== undefined
  const cardActions = () =>
    actionable() && !disabled()
      ? (props.actions ?? []).map(action => ({
          name: action.name,
          ...(action.label === undefined
            ? {}
            : { label: action.label }),
        }))
      : []
  const handleAccessibilityAction = (e: { actionName: string }) => {
    if (disabled())
      return
    props.actions?.find(action => action.name === e.actionName)?.onPress()
  }

  return {
    disabled,
    container,
    hoverLayer,
    focusLayer,
    pressedLayer,
    disabledBorder,
    actionable,
    cardActions,
    handleAccessibilityAction,
  }
}
