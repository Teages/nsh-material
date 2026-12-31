/**
 * Internal control glyphs for `nsh-material` components (not exported publicly).
 *
 * Contains only the 17 structural chrome glyphs required by MD3 components
 * themselves (checkmarks, close affordances, chevrons, dropdown arrows,
 * overflow dots, search/menu/edit/event defaults), drawn directly on `<Canvas>`
 * on a 24×24 grid with zero external icon-set or asset dependencies.
 */

import type { CanvasRenderingContext2D } from 'nsh'
import { Canvas } from 'nsh'

import { useMaterialTheme } from './token/material-theme'

export type InternalGlyphName
  = | 'add'
    | 'arrow-back'
    | 'arrow-drop-down'
    | 'arrow-forward'
    | 'arrow-right'
    | 'check'
    | 'chevron-left'
    | 'chevron-right'
    | 'close'
    | 'edit'
    | 'event'
    | 'expand-less'
    | 'expand-more'
    | 'menu'
    | 'more-vert'
    | 'remove'
    | 'search'

export interface InternalGlyphProps {
  name: InternalGlyphName
  /** Rendered square edge in points (default 24; the drawing grid is 24×24). */
  size?: number
  /** Stroke/fill color; defaults to the scoped `md.sys.color.onSurface`. */
  color?: string
  /** Stroke weight in 24-grid units (default 2). */
  strokeWidth?: number
  class?: string
  testID?: string
}

type GlyphDrawer = (cx: CanvasRenderingContext2D) => void

/** A small filled circle (dots, overflow accents). */
function dot(cx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  cx.beginPath()
  cx.arc(x, y, r, 0, Math.PI * 2)
  cx.fill()
}

const GLYPHS: Record<InternalGlyphName, GlyphDrawer> = {
  'add': (cx) => {
    cx.beginPath()
    cx.moveTo(12, 5)
    cx.lineTo(12, 19)
    cx.moveTo(5, 12)
    cx.lineTo(19, 12)
    cx.stroke()
  },
  'arrow-back': (cx) => {
    cx.beginPath()
    cx.moveTo(20, 12)
    cx.lineTo(4, 12)
    cx.moveTo(10, 6)
    cx.lineTo(4, 12)
    cx.lineTo(10, 18)
    cx.stroke()
  },
  'arrow-drop-down': (cx) => {
    cx.beginPath()
    cx.moveTo(7, 10)
    cx.lineTo(17, 10)
    cx.lineTo(12, 15)
    cx.closePath()
    cx.fill()
  },
  'arrow-forward': (cx) => {
    cx.beginPath()
    cx.moveTo(4, 12)
    cx.lineTo(20, 12)
    cx.moveTo(14, 6)
    cx.lineTo(20, 12)
    cx.lineTo(14, 18)
    cx.stroke()
  },
  'arrow-right': (cx) => {
    cx.beginPath()
    cx.moveTo(10, 7)
    cx.lineTo(15, 12)
    cx.lineTo(10, 17)
    cx.closePath()
    cx.fill()
  },
  'check': (cx) => {
    cx.beginPath()
    cx.moveTo(4, 12.5)
    cx.lineTo(9.5, 18)
    cx.lineTo(20, 6.5)
    cx.stroke()
  },
  'chevron-left': (cx) => {
    cx.beginPath()
    cx.moveTo(14.6, 6.6)
    cx.lineTo(9.4, 12)
    cx.lineTo(14.6, 17.4)
    cx.stroke()
  },
  'chevron-right': (cx) => {
    cx.beginPath()
    cx.moveTo(9.4, 6.6)
    cx.lineTo(14.6, 12)
    cx.lineTo(9.4, 17.4)
    cx.stroke()
  },
  'close': (cx) => {
    cx.beginPath()
    cx.moveTo(5, 5)
    cx.lineTo(19, 19)
    cx.moveTo(19, 5)
    cx.lineTo(5, 19)
    cx.stroke()
  },
  'edit': (cx) => {
    cx.beginPath()
    cx.moveTo(4, 20)
    cx.lineTo(5.3, 15.2)
    cx.lineTo(15.6, 4.9)
    cx.arc(17.4, 6.7, 2.55, Math.PI * 1.25, Math.PI * 0.25)
    cx.lineTo(8.8, 18.7)
    cx.closePath()
    cx.stroke()
    cx.beginPath()
    cx.moveTo(4.7, 17.4)
    cx.lineTo(6.6, 19.3)
    cx.stroke()
  },
  'event': (cx) => {
    cx.beginPath()
    cx.roundRect(3.5, 5, 17, 15.5, 2)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8, 3)
    cx.lineTo(8, 7)
    cx.moveTo(16, 3)
    cx.lineTo(16, 7)
    cx.moveTo(3.5, 9.75)
    cx.lineTo(20.5, 9.75)
    cx.stroke()
    cx.beginPath()
    cx.roundRect(9.5, 12.5, 5, 3.5, 1)
    cx.fill()
  },
  'expand-less': (cx) => {
    cx.beginPath()
    cx.moveTo(6.5, 14.5)
    cx.lineTo(12, 9)
    cx.lineTo(17.5, 14.5)
    cx.stroke()
  },
  'expand-more': (cx) => {
    cx.beginPath()
    cx.moveTo(6.5, 9.5)
    cx.lineTo(12, 15)
    cx.lineTo(17.5, 9.5)
    cx.stroke()
  },
  'menu': (cx) => {
    cx.beginPath()
    cx.moveTo(4, 6)
    cx.lineTo(20, 6)
    cx.moveTo(4, 12)
    cx.lineTo(20, 12)
    cx.moveTo(4, 18)
    cx.lineTo(20, 18)
    cx.stroke()
  },
  'more-vert': (cx) => {
    dot(cx, 12, 5, 1.6)
    dot(cx, 12, 12, 1.6)
    dot(cx, 12, 19, 1.6)
  },
  'remove': (cx) => {
    cx.beginPath()
    cx.moveTo(5, 12)
    cx.lineTo(19, 12)
    cx.stroke()
  },
  'search': (cx) => {
    cx.beginPath()
    cx.arc(10.5, 10.5, 6.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(15.4, 15.4)
    cx.lineTo(20, 20)
    cx.stroke()
  },
}

export function InternalGlyph(props: InternalGlyphProps) {
  const md = useMaterialTheme()
  return (
    <Canvas
      testID={props.testID}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{ width: props.size ?? 24, height: props.size ?? 24 }}
      draw={(cx) => {
        const scale = (props.size ?? 24) / 24
        cx.scale(scale, scale)
        const color = props.color ?? md.sys.color.onSurface()
        cx.strokeStyle = color
        cx.fillStyle = color
        cx.lineWidth = props.strokeWidth ?? 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        GLYPHS[props.name](cx)
      }}
    />
  )
}
