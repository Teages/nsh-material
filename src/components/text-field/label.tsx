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

export function TextFieldLabel(props: { model: TextFieldModel }) {
  const m = props.model
  // The Text stays in the populated body-small style at every rest: the idle body-large size is the
  // scale transform's start, and swapping the style itself would snap mid-flight.
  const labelTextStyle = () => ({
    ...m.colors().labelType,
    fontSize: m.colors().labelPopulatedSize,
    lineHeight: m.colors().labelPopulatedLineHeight,
  })

  // The label stays in the tree so it can animate both ways; it must not take presses, and
  // transform-origin top left anchors its leading edge while floating.
  return (
    <View
      // The Input already carries the label as its name; exposing this Text made screen
      // readers stop on the label and then on the field with the same words.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        pointerEvents: 'none',
        zIndex: 1,
        height: m.colors().labelPopulatedLineHeight,
        opacity: 1,
        transformOrigin: 'top left',
        transform: [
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
