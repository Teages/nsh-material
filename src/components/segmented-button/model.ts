/**
 * Segmented Button's reactive read model: the measured widths/frames, the roving-focus binding
 * (`./keys`) and the reads over props and tokens they are combined with (the segment box, the shared
 * width, the group outline, the per-state colours). Every member is a closure over the SAME props
 * object — the component body runs once, so a style expression is where a read becomes a dependency.
 * Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SegmentedButtonTokenContract } from './tokens'
import type { SegmentedButtonProps } from './types'

import { signal } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import {
  groupOutlineColor,
  segmentedButtonColors,
  segmentedButtonMetrics,
} from './data'
import { equalSegmentWidth } from './geometry'
import { createSegmentedButtonKeys } from './keys'
import { segmentedButtonFocusIndicator } from './layout'

export function createSegmentedButtonModel(
  props: SegmentedButtonProps,
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  const count = () => props.options.length
  const keys = createSegmentedButtonKeys({
    count,
    options: () => props.options,
    disabledAt: index => props.options[index]?.disabled === true,
  })

  /** Every segment's reserved width, by index (the widest one is shared). */
  const measured = signal<number[]>([])
  /** Every segment's measured frame, by index (the projected focus ring reads it). */
  const frames = signal<Array<{ x: number, width: number } | undefined>>([])

  const isSelected = (id: string) => props.value.includes(id)
  /** The segment box: the content height/radius inside the stroke and the icon slot. */
  const metrics = () => segmentedButtonMetrics(tokens)

  /**
   * The symmetric hitSlop would push a touch target into the connected
   * neighbor, so the 48dp lift is VERTICAL only.
   */
  const hitSlop = (): { top: number, bottom: number } | undefined => {
    const height = metrics().innerHeight
    const v = hitSlopForTarget(height, height)
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

  /** The label's type row (`labelText.type`). */
  const labelTextStyle = () => tokens.labelText.type()

  /** The focus ring's stroke rows (`focus.indicator.*`). */
  const focusIndicator = () => segmentedButtonFocusIndicator(tokens)

  /** The width every segment shares: the widest reserved one, once all have reported. */
  const segmentWidth = () => equalSegmentWidth(measured(), count())

  const recordWidth = (index: number, width: number) => {
    measured.update(prev => prev[index] === width
      ? prev
      : Object.assign(prev.slice(), { [index]: width }))
  }

  const recordFrame = (index: number, frame: { x: number, width: number }) => {
    frames.update(prev =>
      prev[index]?.x === frame.x && prev[index]?.width === frame.width
        ? prev
        : Object.assign(prev.slice(), { [index]: frame }))
  }

  /** The group's border follows the enabled majority: all-disabled takes the disabled row. */
  const outlineColor = () => groupOutlineColor(
    props.options.every(option => option.disabled === true),
    tokens,
  )

  /** One segment's per-state colours, read from `md.comp.outlinedSegmentedButton.*`. */
  const colors = (state: Parameters<typeof segmentedButtonColors>[0]) =>
    segmentedButtonColors(state, tokens)

  /** Reports the next selection after a press (multi-select toggles, single-select replaces). */
  const pressOption = (id: string) => {
    if (props.multiple) {
      const current = props.value
      props.onChange?.(
        current.includes(id)
          ? current.filter(v => v !== id)
          : [...current, id],
      )
    }
    else {
      props.onChange?.([id])
    }
  }

  return {
    props,
    count,
    isSelected,
    labelTextStyle,
    focusIndicator,
    isStop: keys.roving.isStop,
    active: keys.roving.active,
    keyFocus: keys.keyFocus,
    itemProps: keys.itemProps,
    metrics,
    hitSlop,
    segmentWidth,
    recordWidth,
    frames,
    recordFrame,
    outlineColor,
    colors,
    pressOption,
  }
}

export type SegmentedButtonModel = ReturnType<typeof createSegmentedButtonModel>
