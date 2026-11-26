/**
 * The two official mode-toggle glyphs (keyboard ⇄ clock), drawn on the 24×24 grid.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerTokenContract } from './tokens'

import { Canvas } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS } from './tokens'

/**
 * The two official toggle icons (keyboard ⇄ clock). Drawn here on the 24×24 grid
 * because ../../foundation/icon.tsx's name union is another component's file.
 */
export function ToggleGlyph(props: { name: 'keyboard' | 'clock', size?: number, color?: string }) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const size = () => props.size ?? 24
  return (
    <Canvas
      style={{
        width: size(),
        height: size(),
      }}
      draw={(cx) => {
        const scale = size() / 24
        cx.scale(scale, scale)
        const color = props.color ?? tokens.clockDial.unselected.labelText.color()
        cx.strokeStyle = color
        cx.fillStyle = color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        if (props.name === 'keyboard') {
          cx.beginPath()
          cx.roundRect(2.5, 6, 19, 12, 2.5)
          cx.stroke()
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 4; col++) {
              const x = 6 + col * 4
              const y = 10 + row * 3.5
              cx.beginPath()
              cx.moveTo(x, y)
              cx.lineTo(x + 1.4, y)
              cx.stroke()
            }
          }
          cx.beginPath()
          cx.moveTo(8.5, 15.4)
          cx.lineTo(15.5, 15.4)
          cx.stroke()
          return
        }
        cx.beginPath()
        cx.arc(12, 12, 8.5, 0, Math.PI * 2)
        cx.stroke()
        cx.beginPath()
        cx.moveTo(12, 7.5)
        cx.lineTo(12, 12)
        cx.lineTo(15.5, 14)
        cx.stroke()
      }}
    />
  )
}
