/**
 * TextField's content row: the leading icon, the prefix, the input cell, the suffix and the trailing
 * slot (a caller icon, or the hub's error icon when the field is in error).
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 */

import type { JSX } from 'nsh'
import type { TextFieldModel } from './model'
import type { FieldIcon } from './types'

import { Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { ErrorIcon } from './error-icon'
import { TextFieldInput } from './input'
import { ICON_TEXT_GAP } from './layout'

/** A name renders as an Icon in the state's colour; an element renders as-is in the slot box. */
function renderIconSlot(
  spec: FieldIcon | undefined,
  color: string,
  size: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {isIconSource(spec)
        ? (
            <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
          )
        : (
            spec
          )}
    </View>
  )
}

export function TextFieldRow(props: { model: TextFieldModel }) {
  const m = props.model
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: ICON_TEXT_GAP,
        ...(m.props.label != null
          ? {
              transform: [
                { translateY: m.rowShift },
              ],
            }
          : {}),
      }}
    >
      {renderIconSlot(m.props.leadingIcon, m.colors().leadingIcon, m.colors().leadingIconSize)}
      {m.props.prefix != null
        ? (
            <Text
              accessibilityLabel={m.props.prefixLabel}
              onLayout={({ bounds: b }) => m.prefixWidth.set(b.size.width)}
              style={[
                m.colors().inputType,
                { color: m.colors().prefix, flexShrink: 0 },
              ]}
            >
              {m.props.prefix}
            </Text>
          )
        : null}
      <TextFieldInput model={m} />
      {m.props.suffix != null
        ? (
            <Text
              accessibilityLabel={m.props.suffixLabel}
              style={[
                m.colors().inputType,
                { color: m.colors().suffix, flexShrink: 0 },
              ]}
            >
              {m.props.suffix}
            </Text>
          )
        : null}
      {m.props.trailingIcon !== undefined
        ? renderIconSlot(m.props.trailingIcon, m.colors().trailingIcon, m.colors().trailingIconSize)
        : m.props.error === true
          ? (
              <ErrorIcon
                size={m.colors().trailingIconSize}
                color={m.colors().trailingIcon}
                testID={m.props.testID != null
                  ? `${m.props.testID}-error-icon`
                  : undefined}
              />
            )
          : null}
    </View>
  )
}
