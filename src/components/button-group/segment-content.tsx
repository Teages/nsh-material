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

import type { JSX } from 'nsh'
import type { ButtonGroupModel } from './model'
import type { ButtonGroupIcon, ButtonGroupOption } from './types'
import { Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { typeStyleFrom } from '../../foundation/token/read'

/** An icon slot: a name (sized + colored here) or the caller's element (untouched, but faded when disabled). */
function renderIconSlot(
  spec: ButtonGroupIcon | undefined,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  const icon
    = isIconSource(spec)
      ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      : spec
  return disabled
    ? <View style={{ opacity: disabledOpacity }}>{icon}</View>
    : icon
}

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
            {renderIconSlot(
              option().icon,
              m.s().iconSize,
              colors().icon,
              disabled(),
              m.contentOpacity(),
            )}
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
