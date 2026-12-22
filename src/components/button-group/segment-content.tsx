/**
 * One Button Group segment's content: an icon name plus its label, or the caller's own element
 * (`ButtonGroupOption.content`) riding the managed chrome.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { ButtonGroupModel } from './model'
import type { ButtonGroupOption } from './types'
import { Text, View } from 'nsh'
import { isIconConstructor, RenderIconSlot } from '../../foundation/icon-slot'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { typeStyleFrom } from '../../foundation/token/read'

/** A segment's content: the custom item, or the icon and label slots. */
export function ButtonGroupSegmentContent(props: {
  model: ButtonGroupModel
  option: () => ButtonGroupOption
  /** The segment's live content colours (`md.comp.buttonGroup.*`). */
  colors: () => { icon: string, labelText: string }
  /** The segment's live disabled state (never gated on the group). */
  disabled: () => boolean
}) {
  const m = props.model
  const md = useMaterialTheme()
  const option = props.option
  const colors = props.colors
  const disabled = props.disabled

  return (
    // Custom item: the caller's element IS the content, riding the
    // managed chrome and fading at the disabled content opacity.
    option().content != null
      ? (
          disabled()
            ? (
                <View style={{
                  opacity: m.contentOpacity(),
                }}
                >
                  {option().content}
                </View>
              )
            : (
                option().content
              )
        )
      : (
          <>
            <If
              when={isIconConstructor(option().icon) || !disabled()}
              else={(
                <View style={{
                  opacity: m.contentOpacity(),
                }}
                >
                  <RenderIconSlot slot={option().icon} size={m.s().iconSize} color={colors().icon} />
                </View>
              )}
            >
              <RenderIconSlot slot={option().icon} size={m.s().iconSize} color={colors().icon} />
            </If>
            {option().label != null
              ? (
                  <Text style={[
                    typeStyleFrom(md, m.s().typeRole),
                    { color: colors().labelText },
                  ]}
                  >
                    {option().label}
                  </Text>
                )
              : null}
          </>
        )
  )
}
