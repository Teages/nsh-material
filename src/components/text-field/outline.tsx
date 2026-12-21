/**
 * TextField's outlined border layer: one Canvas path carrying every border row plus the label
 * notch, with the notch sweep riding animated nodes.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/OutlinedTextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { TextFieldModel } from './model'

import { Canvas } from 'nsh'
import { connectedCornerRadii, notchGeometry, seamEdges } from './geometry'
import { outlinePath } from './layout'

export function TextFieldOutline(props: { model: TextFieldModel }) {
  const m = props.model
  // ONE Canvas path carries every border row plus the label notch: a stroke-width change
  // redraws and never reflows, and the notch sweep rides animated nodes (no re-run per
  // frame). The stroke centres on the path, so the radius shrinks by the inset to keep the
  // outer 4dp; a joined seam corner squares instead of arcing.
  return (
    <Canvas
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
      draw={(cx, { width, height }) => {
        const stroke = m.outlineStroke()
        const sw = stroke.width
        const inset = sw / 2
        const corners = connectedCornerRadii(
          m.props.connected,
          Math.max(0, m.radius() - inset),
        )
        // The full-open gap; the sweep animates gapEnd. The gap is cut at the leading content
        // padding, where the floated label returns. An inside label (the Expressive field, every
        // filled field) never leaves the border, so its progress stays 0 and the path is whole.
        const { gapStart, gapEnd } = notchGeometry(
          m.hPaddingLeading(),
          m.labelWidth(),
          m.labelInside()
            ? 0
            : 1,
          width,
        )
        const sweepEnd = m.t.interpolate({
          inputRange: [0, 1],
          outputRange: [gapStart, gapEnd],
        })
        outlinePath(cx, {
          width,
          height,
          inset,
          corners,
          gapStart,
          sweepEnd,
          leftEdge: seamEdges(m.props.connected).left,
        })
        cx.strokeStyle = stroke.color ?? 'transparent'
        cx.lineWidth = sw
        cx.stroke()
      }}
    />
  )
}
