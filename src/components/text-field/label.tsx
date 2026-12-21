/**
 * TextField's floating label layer: the label that rests in the field and rises onto the outlined
 * border, reporting its measured width for the notch.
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

  // Where the input text starts: past the leading icon and its gap. The resting label starts there
  // too, so the two are aligned and never overlap; a prefix never moves it (hidden while the label
  // rests, it would only leave a gap).
  const restOffset = () => inputTextStart(
    m.props.leadingIcon !== undefined
      ? m.colors().leadingIconSize
      : undefined,
  )
  // Floating, the outlined label returns to the content padding, where the notch is cut (androidx
  // Cutout: `endX = leftPadding`, over the icon's edge in the design page's outlined table); the
  // filled label keeps its start, aligned with the input text past the icon (androidx Inside:
  // `labelEndX` keeps `leftIconWidth`) — only its height changes.
  const floatX = () => m.outlined()
    ? -restOffset()
    : 0

  // The label stays in the tree so it can animate both ways; it must not take presses, and
  // transform-origin top left anchors its leading edge while floating. The box keeps the resting
  // start in layout, and the float slides the paint (outlined: back to the content padding) in the
  // transform channels the spring drives.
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
        // The slot hugs its text: a stretched box (the column's default) would report the whole
        // content width from the Text's onLayout below and cut the notch across the entire border.
        alignSelf: 'flex-start',
        height: m.colors().labelPopulatedLineHeight,
        opacity: 1,
        marginLeft: restOffset(),
        transformOrigin: 'top left',
        transform: [
          {
            translateX: m.t.interpolate({
              inputRange: [0, 1],
              outputRange: [
                0,
                floatX(),
              ],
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
