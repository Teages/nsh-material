/**
 * The plain tooltip's caret: a `Canvas` triangle in the pill's container color, placed on the
 * anchor-facing edge.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { Bounds } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { TooltipCaretPlacement } from './types'
import { Canvas } from 'nsh'
import { tooltipCaretGeometry } from './layout'

/**
 * The caret triangle: a `Canvas` in the pill's container color, touch-transparent and role-less.
 * NOTE: its geometry is read inside the style expression — a body-level const would freeze the
 * caret before the rich pill's async `alongEdge` measurement lands.
 */
export function TooltipCaret(props: {
  placement: TooltipCaretPlacement
  /** The Canvas fill; the plain and rich pills hand their container color straight through. */
  color: AnimatedColor
  /** The absolute along-edge center offset (undefined = the edge's midpoint). */
  alongEdge?: number
  onLayout?: (e: { bounds: Bounds }) => void
  testID?: string
}) {
  const g = () => tooltipCaretGeometry(props.placement, props.alongEdge)
  const horizontal = () => g().edge === 'top' || g().edge === 'bottom'
  return (
    <Canvas
      testID={props.testID}
      onLayout={props.onLayout}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        width: horizontal()
          ? g().base
          : g().protrusion,
        height: horizontal()
          ? g().protrusion
          : g().base,
        ...g().inset,
        transform: [
          { translateX: g().translate.x },
          { translateY: g().translate.y },
        ],
      }}
      draw={(cx, { width, height }) => {
        cx.beginPath()
        if (g().edge === 'top') {
          cx.moveTo(0, height)
          cx.lineTo(width, height)
          cx.lineTo(width / 2, 0)
        }
        else if (g().edge === 'bottom') {
          cx.moveTo(0, 0)
          cx.lineTo(width, 0)
          cx.lineTo(width / 2, height)
        }
        else if (g().edge === 'trailing') {
          cx.moveTo(0, 0)
          cx.lineTo(0, height)
          cx.lineTo(width, height / 2)
        }
        else {
          cx.moveTo(width, 0)
          cx.lineTo(width, height)
          cx.lineTo(0, height / 2)
        }
        cx.closePath()
        cx.fillStyle = props.color
        cx.fill()
      }}
    />
  )
}
