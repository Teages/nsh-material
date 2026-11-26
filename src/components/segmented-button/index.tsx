/**
 * MD3 Expressive segmented buttons: a connected group of selectable segments
 * (single- or multi-select), each its own press host with a resident check.
 *
 * The family is split by layer: `types` (props + the state vocabulary), `tokens` (values), `data`
 * (resolvers over the token tree), `geometry`/`layout` (pure value and placement math), `keys` (the
 * group's roving focus), `model` (signals + the reads over props/tokens) and one file per rendered
 * layer (`segment`, `segment-content`, `segment-lead`, `focus-ring`). This file binds the context,
 * composes those layers and owns the group's accessibility surface.
 *
 * NOTE: the SELECTION MODE picks the roles — single-select is a `radiogroup` of
 * `radio` segments, multi-select a `group` of `checkbox` segments — and both
 * report `checked` (ARIA's state for those roles; `pressed` is the button-group
 * idiom). A segment's name is its label, or `accessibilityLabel` when icon-only.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { SegmentedButtonTokenContract } from './tokens'
import type { SegmentedButtonProps } from './types'

import { platform, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { segmentedButtonFocusRing } from './focus-ring'
import { createSegmentedButtonModel } from './model'
import { SegmentedButtonSegment } from './segment'
import { SEGMENTED_BUTTON_TOKENS } from './tokens'

export { segmentedButtonColors } from './data'
export { equalSegmentWidth, reservedSegmentWidth } from './geometry'
export { segmentedButtonFocusIndicator } from './layout'
export * from './tokens'
export type {
  SegmentedButtonIcon,
  SegmentedButtonInteraction,
  SegmentedButtonLayer,
  SegmentedButtonOption,
  SegmentedButtonProps,
} from './types'

/** iOS cannot carry a labeled `radiogroup` (see `label`). */
const IS_IOS = platform.os === 'ios'

/** A connected group of selectable segments (single- or multi-select). */
export function SegmentedButton(props: SegmentedButtonProps) {
  // nsh looks a context up once: bind the tokens in the body (the defaults keep it rendering).
  const tokens = useCompTokens<SegmentedButtonTokenContract>(
    'outlinedSegmentedButton',
    SEGMENTED_BUTTON_TOKENS,
  )
  const model = createSegmentedButtonModel(props, tokens)

  return (
    <View style={{ alignSelf: 'flex-start', position: 'relative' }}>
      <View
        // The group's role follows the selection mode (Radiogroup vs Checkbox set).
        role={props.multiple
          ? 'group'
          : 'radiogroup'}
        accessibilityLabel={props.multiple || !IS_IOS
          ? props.label
          : undefined}
        testID={props.testID}
        class={props.class}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'stretch',
            // Clips the end segments' ink; the focus ring is a sibling outside it.
            overflow: 'hidden',
            borderRadius: tokens.container.shape(),
            borderWidth: tokens.outline.width(),
            borderColor: model.outlineColor(),
          },
          props.style,
        ]}
      >
        <Each of={props.options} key={o => o.id}>
          {(o, index) => (
            <SegmentedButtonSegment
              model={model}
              option={o}
              index={index}
            />
          )}
        </Each>
      </View>
      {segmentedButtonFocusRing(model)}
    </View>
  )
}
