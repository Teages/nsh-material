/**
 * TextField's input cell: the native Input plus the placeholder hint that fades in over it once the
 * label floats.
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
import { Input } from 'nsh/base'

export function TextFieldInput(props: { model: TextFieldModel }) {
  const m = props.model
  return (
    <View style={{
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
    }}
    >
      <Input
        // Always a function: the compiler writes a non-ref value back into `props`, which is
        // read-only. The node stays on the model too: the field box's press focuses it.
        ref={(node) => {
          m.inputNode.node = node
          m.props.inputRef?.(node)
        }}
        autoFocus={m.props.autoFocus}
        testID={m.props.testID != null
          ? `${m.props.testID}-input`
          : undefined}
        value={m.props.value}
        onChange={m.props.onChange}
        // Web's textbox name falls back to the DOM placeholder, so a labeled field keeps its
        // name here and paints it transparent; a custom hint is the overlay below.
        placeholder={m.props.label != null
          ? m.inputAccessibilityLabel()
          : m.props.placeholder}
        accessibilityLabel={m.inputAccessibilityLabel()}
        accessibilityHint={m.props.readOnly ? 'Read-only' : undefined}
        // accessibility.md §Supporting text / §Errors: the helper or error line is the input's
        // description, read after its name each time it is focused (the web's aria-describedby).
        accessibilityDescribedBy={m.describedBy()}
        // Autofill: the Input's own hint, which iOS also reads as its `textContentType`; a caller's
        // `ios` object is forwarded as given.
        autoComplete={m.props.autoComplete}
        ios={m.props.ios}
        disabled={m.props.disabled}
        readonly={m.props.readOnly === true || m.props.disabled}
        multiline={m.props.multiline}
        scrollbar={m.textAreaHeightPx() !== undefined
          ? true
          : undefined}
        masked={m.props.masked}
        onFocus={() => {
          m.focused.set(true)
          m.props.onFocusChange?.(true)
        }}
        onBlur={() => {
          m.focused.set(false)
          m.props.onFocusChange?.(false)
        }}
        // A press on the input itself is the caller's too (a menu reopens from a focused field):
        // nsh routes a field's press to the field alone, so the box around it never hears this one.
        onPress={m.props.disabled || m.props.onPress === undefined
          ? undefined
          : () => m.props.onPress?.()}
        style={[
          m.colors().inputType,
          {
            minWidth: 0,
            flex: 1,
            color: m.colors().input,
            placeholderColor: m.props.label != null
              ? 'transparent'
              : m.colors().placeholder,
            // The caret token drives both the caret (`caretColor`, nsh's web caret-color) and the
            // selection highlight/handles (`selectionColor`), as androidx's textSelectionColors
            // derives both from the same cursor color.
            selectionColor: m.colors().caret,
            caretColor: m.colors().caret,
            ...(m.props.multiline
              ? { textAlignVertical: 'top' as const }
              : {}),
            ...(m.textAreaHeightPx() !== undefined
              ? {
                  height: m.textAreaHeightPx(),
                }
              : {}),
          },
        ]}
      />
      {m.showPlaceholderHint()
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                justifyContent: m.props.multiline ? 'flex-start' : 'center',
                opacity: m.placeholderOpacity,
              }}
            >
              <Text
                style={[
                  m.colors().inputType,
                  { color: m.colors().placeholder },
                ]}
              >
                {m.props.placeholder}
              </Text>
            </View>
          )
        : null}
    </View>
  )
}
