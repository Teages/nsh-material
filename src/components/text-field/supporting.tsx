/**
 * TextField's supporting row: the helper text and the character counter on the supporting-text
 * typography row.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { TextFieldModel } from './model'

import { Text, View } from 'nsh'
import { COUNTER_GAP, SUPPORTING_H_PADDING, SUPPORTING_TOP_PADDING } from './layout'

export function TextFieldSupporting(props: { model: TextFieldModel }) {
  const m = props.model
  // Helper text and counter share the supporting-text rows, so in error the whole row reads
  // error (androidx themes the counter with the supporting colour too).
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: COUNTER_GAP,
        marginTop: SUPPORTING_TOP_PADDING,
        paddingLeft: SUPPORTING_H_PADDING,
        paddingRight: SUPPORTING_H_PADDING,
      }}
    >
      {m.props.supportingText != null
        ? (
            <Text
              // In error this Text IS the error message, so it carries the alert role.
              role={m.props.error === true
                ? 'alert'
                : undefined}
              style={[
                m.colors().supportingType,
                { color: m.colors().supporting, flexShrink: 1 },
              ]}
            >
              {m.props.supportingText}
            </Text>
          )
        : null}
      {m.props.maxChars != null
        ? (
            <Text
              testID={m.props.testID != null
                ? `${m.props.testID}-counter`
                : undefined}
              accessibilityLabel={`character count ${m.props.value.length} of ${m.props.maxChars}`}
              style={[
                m.colors().supportingType,
                {
                  color: m.colors().supporting,
                  flexShrink: 0,
                  // Trailing edge even when this is the row's only child.
                  marginLeft: 'auto',
                },
              ]}
            >
              {`${m.props.value.length} / ${m.props.maxChars}`}
            </Text>
          )
        : null}
    </View>
  )
}
