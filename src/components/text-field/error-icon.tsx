/**
 * TextField's error icon layer: the hub's trailing glyph shown when a field without a caller
 * trailing icon is in error.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/TextField.kt
 */

import { Canvas, View } from 'nsh'

/** The hub's trailing error icon (circle + exclamation), drawn locally. */
export function ErrorIcon(props: { size: number, color: string, testID?: string }) {
  return (
    <View
      // accessibility.md: an icon with no actionable role is named "Error".
      accessibilityLabel="Error"
      testID={props.testID}
      style={{
        pointerEvents: 'none',
        width: props.size,
        height: props.size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Canvas
        style={{ width: props.size, height: props.size }}
        draw={(cx) => {
          const scale = props.size / 24
          cx.scale(scale, scale)
          cx.strokeStyle = props.color
          cx.lineWidth = 2
          cx.lineCap = 'round'
          cx.beginPath()
          cx.arc(12, 12, 9, 0, Math.PI * 2)
          cx.stroke()
          cx.beginPath()
          cx.moveTo(12, 7)
          cx.lineTo(12, 13.5)
          cx.stroke()
          cx.beginPath()
          cx.arc(12, 17, 1.25, 0, Math.PI * 2)
          cx.fillStyle = props.color
          cx.fill()
        }}
      />
    </View>
  )
}
