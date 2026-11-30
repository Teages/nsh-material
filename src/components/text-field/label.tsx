/**
 * TextField's floating label layer: the label that rests in the field and rises onto the outlined
 * border, reporting its measured width for the notch.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 */

import type { TextFieldModel } from './model'

import { Text, View } from 'nsh'
import { inputTextStart } from './layout'

export function TextFieldLabel(props: { model: TextFieldModel }) {
  const m = props.model
  // The Text stays in the populated body-small style at every rest: the idle body-large size is the
  // scale transform's start, and swapping the style itself would snap mid-flight.
  const labelTextStyle = () => ({
    ...m.colors().labelType,
    fontSize: m.colors().labelPopulatedSize,
    lineHeight: m.colors().labelPopulatedLineHeight,
  })

  // Where the input text starts: past the leading icon and the prefix. The resting label starts
  // there too, so the two are aligned and never overlap.
  const restOffset = () => inputTextStart(
    m.props.leadingIcon !== undefined
      ? m.colors().leadingIconSize
      : undefined,
    m.props.prefix != null
      ? m.prefixWidth()
      : undefined,
  )

  // The label stays in the tree so it can animate both ways; it must not take presses, and
  // transform-origin top left anchors its leading edge while floating. The box keeps the resting
  // start in layout, and the float slides the paint back to the content padding in the one
  // transform channel the spring drives.
  return (
    <View
      // The Input already carries the label as its name; exposing this Text made screen
      // readers stop on the label and then on the field with the same words.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={m.props.testID != null
        ? `${m.props.testID}-label`
        : undefined}
      style={{
        pointerEvents: 'none',
        zIndex: 1,
        height: m.colors().labelPopulatedLineHeight,
        opacity: 1,
        marginLeft: restOffset(),
        transformOrigin: 'top left',
        transform: [
          {
            translateX: m.t.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -restOffset()],
            }),
          },
          { translateY: m.labelShift },
          { scale: m.labelScale },
        ],
      }}
    >
      <Text
        onLayout={({ bounds: b }) => m.labelWidth.set(b.size.width)}
        style={[
          labelTextStyle(),
          { color: m.colors().label },
        ]}
      >
        {m.props.label}
      </Text>
    </View>
  )
}
