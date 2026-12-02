/**
 * `ButtonGroup`: the root host that composes the family's layers — the model, the visible segments,
 * the trailing overflow trigger and its menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ButtonGroupTokenContract } from './tokens'
import type { ButtonGroupProps } from './types'
import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { createButtonGroupModel } from './model'
import { ButtonGroupOverflowMenu } from './overflow-menu'
import { ButtonGroupOverflowTrigger } from './overflow-trigger'
import { ButtonGroupSegment } from './segment'
import { BUTTON_GROUP_TOKEN_NAME, BUTTON_GROUP_TOKENS } from './tokens'

/**
 * A group of related actions or options: connected (one silhouette) or
 * standard, over the five published sizes.
 */
export function ButtonGroup(props: ButtonGroupProps) {
  const tokens = useCompTokens<ButtonGroupTokenContract>(
    BUTTON_GROUP_TOKEN_NAME,
    BUTTON_GROUP_TOKENS,
  )
  const model = createButtonGroupModel(props, tokens)

  return (
    <>
      <View
        // The root's node is where a press's layout animation is scoped from,
        // so the model holds it; the caller's ref follows when it is a
        // callback (nsh hands a function for `ref={myRef}` too: a bare
        // `ViewRef` is the caller's own handle, with no ref-object protocol).
        ref={(node: ViewRef) => {
          model.host.node = node
          if (typeof props.ref === 'function')
            props.ref(node)
        }}
        testID={props.testID}
        class={props.class}
        style={[
          {
            // The gap is the variant's between-space row (standard XS/S carry the a11y padding).
            flexDirection: model.vertical()
              ? 'column'
              : 'row',
            alignItems: 'stretch',
            columnGap: model.vertical()
              ? 0
              : model.s().betweenSpace,
            rowGap: model.vertical()
              ? model.s().betweenSpace
              : 0,
            alignSelf: model.stretched()
              ? 'stretch'
              : 'flex-start',
          },
          props.style,
        ]}
      >
        <Each of={model.visibleOptions()} key={o => o.id}>
          {(option, index) => (
            <ButtonGroupSegment model={model} option={option} index={index} />
          )}
        </Each>
        {model.hasOverflow()
          ? <ButtonGroupOverflowTrigger model={model} />
          : null}
      </View>
      {model.hasOverflow()
        ? (
            <ButtonGroupOverflowMenu
              model={model}
              anchor={model.triggerHost.node}
            />
          )
        : null}
    </>
  )
}
