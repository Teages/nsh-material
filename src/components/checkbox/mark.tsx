/**
 * The Checkbox's resident mark: the scale/opacity overlay and either the procedural check icon or
 * the rounded-strokes Canvas.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CanvasRenderingContext2D } from 'nsh'
import type { CheckboxModel } from './model'
import { Canvas, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { CHECKBOX_ROUNDED_STROKES, checkmarkPath } from './geometry'
import { checkboxMarkFrame } from './layout'

/** The check/dash, resident inside the box so its entrance plays on the mark alone. */
export function CheckboxMark(props: { model: CheckboxModel }) {
  const m = props.model
  return (
    <View
      style={{
        ...checkboxMarkFrame(),
        opacity: m.checkOpacity,
        transform: [
          { scale: m.checkScale },
        ],
      }}
    >
      {/* NOTE: the default mark is ./icon's procedural 1.5dp round check, not
        androidx's 2dp square-cap stroke — icon.tsx is another family's. The
        rounded-strokes branch owns its stroke. Distinct mark testIDs let the
        headless tests pin which branch is mounted. */}
      {m.props.roundedStrokes
        ? (
            <Canvas
              testID={m.props.testID
                ? `${m.props.testID}-mark-canvas`
                : undefined}
              style={{
                width: m.markSize(),
                height: m.markSize(),
              }}
              draw={(cx: CanvasRenderingContext2D) => {
                const points = checkmarkPath(m.markSize(), m.props.checked === 'mixed'
                  ? 1
                  : 0)
                cx.strokeStyle = m.markColor()
                cx.lineWidth = CHECKBOX_ROUNDED_STROKES.strokeWidth
                cx.lineCap = CHECKBOX_ROUNDED_STROKES.cap
                cx.lineJoin = CHECKBOX_ROUNDED_STROKES.join
                cx.beginPath()
                cx.moveTo(points[0].x, points[0].y)
                cx.lineTo(points[1].x, points[1].y)
                cx.lineTo(points[2].x, points[2].y)
                cx.stroke()
              }}
            />
          )
        : (
            <Icon
              name="check"
              size={m.markSize()}
              color={m.markColor()}
              testID={m.props.testID
                ? `${m.props.testID}-mark-icon`
                : undefined}
            />
          )}
    </View>
  )
}
