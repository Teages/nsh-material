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
  // transform-origin top left anchors its leading edge while floating. The slot takes the full
  // content width and clips there (the idle label scales to 4/3, and a long label must never paint
  // past the field's padding); its padding keeps the resting start. The inner box still hugs short
  // text so the notch measures the label, not the content width.
  return (
    <View
      // The Input already carries the label as its name; exposing this Text made screen
      // readers stop on the label and then on the field with the same words.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        pointerEvents: 'none',
        zIndex: 1,
        alignSelf: 'stretch',
        height: m.colors().labelPopulatedLineHeight,
        paddingLeft: restOffset(),
        flexDirection: 'row',
        overflow: 'hidden',
      }}
    >
      <View
        testID={m.props.testID != null
          ? `${m.props.testID}-label`
          : undefined}
        style={{
          flexShrink: 1,
          minWidth: 0,
          height: m.colors().labelPopulatedLineHeight,
          opacity: 1,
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
            {
              color: m.colors().label,
              numberOfLines: 1,
              textOverflow: 'ellipsis',
            },
          ]}
        >
          {m.props.label}
        </Text>
      </View>
    </View>
  )
}
