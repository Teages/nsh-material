/**
 * `Fab`'s reactive read model: the interaction and label signals, and the reads over props and the
 * two token trees they are combined with. Every member is a closure over the same props object —
 * the component body runs once, so a style expression is where a read becomes a dependency.
 * Placement stays out: the render layers call `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {specs,guidelines}.md
 * - .agents/skills/material-design/references/components/extended-fab/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { PressedLayer } from '../../foundation/ripple'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from './tokens-contracts'
import type { FabProps } from './types'

import { computed, createAnimatedValue, signal } from 'nsh'
import { fabColorSources, layerBackground } from './colors'
import { extendedMorphMetrics, fabMetrics } from './data'
import { createFabInteraction } from './interaction'

export function createFabModel(
  props: FabProps,
  tokens: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
) {
  const { hovered, focused, down, state } = createFabInteraction()

  // Static (labeled iff `label`) unless the caller controls `expanded`.
  const labeled = () =>
    props.expanded === undefined
      ? props.label != null
      : props.expanded && props.label != null
  const morphing = () => props.expanded !== undefined && props.label != null

  // The label unmounts only after its fade: removing it in the same commit as the
  // width change leaves a dying text on the new square.
  const labelShown = signal(labeled())
  const labelOpacity = createAnimatedValue(labeled()
    ? 1
    : 0)

  // fab-menu switches size and label dynamically, so the metrics and the color
  // set track the props; a controlled morph keeps the extended height.
  const metrics = computed(() =>
    morphing()
      ? extendedMorphMetrics(extended, props.size ?? 'regular', props.expanded === true)
      : fabMetrics(tokens, extended, props.size ?? 'regular', labeled()),
  )
  const colors = () => fabColorSources(
    tokens,
    extended,
    props.variant ?? 'primary',
    morphing() || labeled(),
  )
  /** One content slot's color in the CURRENT interaction state. */
  const contentColor = (slot: 'icon' | 'label'): string => {
    const rows = colors()
    if (props.disabled)
      return rows.disabledContent()
    const current = state()
    if (current === 'rest') {
      return slot === 'icon'
        ? rows.icon.color()
        : rows.label.color()
    }
    return slot === 'icon'
      ? rows[current].icon.color()
      : rows[current].label.color()
  }
  const iconColor = computed(() => contentColor('icon'))
  const labelColor = computed(() => contentColor('label'))
  /** The interaction row's flat state-layer composite. */
  const layer = (row: {
    stateLayer: { color: () => string, opacity: () => number }
  }): string =>
    layerBackground(
      colors().container.color(),
      row.stateLayer.color(),
      row.stateLayer.opacity(),
    )
  /** The press feedback's one layer: the pressed row. */
  const pressedLayer = (): PressedLayer => ({
    color: colors().pressed.stateLayer.color(),
    opacity: colors().pressed.stateLayer.opacity(),
  })
  /** Icon-only forms name themselves with a tooltip (guidelines: on hover, and again on focus). */
  const tooltipLabel = (): string | undefined => {
    // Wrapping only the collapsed end would unmount the container mid-morph.
    if (props.expanded !== undefined || labeled())
      return undefined
    const name = props.accessibilityLabel ?? props.label
    return name != null && name !== ''
      ? name
      : undefined
  }

  return {
    props,
    hovered,
    focused,
    down,
    state,
    labeled,
    morphing,
    labelShown,
    labelOpacity,
    metrics,
    colors,
    contentColor,
    iconColor,
    labelColor,
    layer,
    pressedLayer,
    tooltipLabel,
  }
}

export type FabModel = ReturnType<typeof createFabModel>
