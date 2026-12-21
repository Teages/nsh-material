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
    m.iconTextGap(),
  )
  // Floating, an ATTACHED outlined label returns to the content padding, where the notch is cut
  // (androidx Cutout: `endX = leftPadding`, over the icon's edge in the design page's outlined
  // table); an INSIDE label (every filled field, and both variants on the Expressive appearance)
  // keeps its start, aligned with the input text past the icon (androidx Inside: `labelEndX` keeps
  // `leftIconWidth`) — only its height changes.
  const floatX = () => m.labelInside()
    ? 0
    : -restOffset()
  // While resting, the inner box scales up by `labelSize / labelPopulatedSize` (4/3), so its
  // unscaled max width is the inverse ratio (`75%`) — painted width stays within the content box
  // and `<Text>` ellipsizes cleanly without clipping the vertical float/rest `translateY` motion.
  const maxLabelWidth = (): `${number}%` => m.floating()
    ? '100%'
    : `${(m.colors().labelPopulatedSize / m.colors().labelSize) * 100}%`

  // The label stays in the tree so it can animate both ways; it must not take presses, and
  // transform-origin top left anchors its leading edge while floating. The outer slot must NOT
  // set `overflow: hidden` — the inner box translates vertically out of the 16dp slot both when
  // resting (down into the field) and when floating onto the outlined top border.
  return (
    <View
      // The Input already carries the label as its name; exposing this Text made screen
      // readers stop on the label and then on the field with the same words.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={m.props.testID != null
        ? `${m.props.testID}-label-slot`
        : undefined}
      style={{
        pointerEvents: 'none',
        zIndex: 1,
        alignSelf: 'stretch',
        height: m.colors().labelPopulatedLineHeight,
        paddingLeft: restOffset(),
        flexDirection: 'row',
      }}
    >
      <View
        testID={m.props.testID != null
          ? `${m.props.testID}-label`
          : undefined}
        style={{
          flexShrink: 1,
          minWidth: 0,
          maxWidth: maxLabelWidth(),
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
