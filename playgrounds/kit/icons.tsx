/**
 * Demo icons for the playgrounds — procedural glyphs drawn on a `<Canvas>`.
 *
 * The library ships no public icon set: a component icon slot takes an
 * `IconSlot` element or a `(props: IconProps) => JSX.Element` constructor, so
 * the playgrounds supply their own glyphs. `demoIcon(name)` returns a cached
 * constructor (same name, same function identity) that passes the slot's
 * reactive size, colour and stroke weight to the Canvas drawing.
 */

import type { CanvasRenderingContext2D, JSX } from 'nsh'
import type { IconProps } from 'nsh-material'

import { Canvas } from 'nsh'
import { useMaterialTheme } from 'nsh-material'

/** Every glyph the playground demo set draws. */
export type DemoIconName
  = | 'check'
    | 'close'
    | 'add'
    | 'remove'
    | 'more-horiz'
    | 'more-vert'
    | 'arrow-back'
    | 'arrow-forward'
    | 'search'
    | 'settings'
    | 'home'
    | 'favorite'
    | 'star'
    | 'share'
    | 'delete'
    | 'edit'
    | 'menu'
    | 'person'
    | 'mail'
    | 'phone'
    | 'event'
    | 'camera'
    | 'image'
    | 'map'
    | 'play'
    | 'pause'
    | 'refresh'
    | 'download'
    | 'lock'
    | 'bell'
    | 'info'
    | 'warning'
    | 'check-circle'
    | 'cancel'
    | 'expand-more'
    | 'expand-less'
    | 'dark-mode'
    | 'light-mode'
    | 'palette'
    | 'animation'
    | 'arrow-drop-down'
    | 'chevron-left'
    | 'chevron-right'

type IconDrawer = (cx: CanvasRenderingContext2D) => void

/** A small filled circle (dots, keyholes, badge accents). */
function dot(cx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  cx.beginPath()
  cx.arc(x, y, r, 0, Math.PI * 2)
  cx.fill()
}

/** Radial ticks between two radii (gear teeth, sun rays). */
function spokes(
  cx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  r1: number,
  count: number,
  offset: number,
) {
  for (let i = 0; i < count; i++) {
    const a = offset + (i * Math.PI * 2) / count
    cx.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a))
    cx.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a))
  }
}

/** Five-point star, pointy side up, as a closed polyline. */
function starPath(cx: CanvasRenderingContext2D) {
  const points: [number, number][] = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const r = i % 2 === 0
      ? 8.8
      : 3.7
    points.push([12 + r * Math.cos(a), 13 + r * Math.sin(a)])
  }
  cx.moveTo(points[0][0], points[0][1])
  for (let i = 1; i < 10; i++) cx.lineTo(points[i][0], points[i][1])
  cx.closePath()
}

const ICONS: Record<DemoIconName, IconDrawer> = {
  'check': (cx) => {
    cx.beginPath()
    cx.moveTo(4, 12.5)
    cx.lineTo(9.5, 18)
    cx.lineTo(20, 6.5)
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
  'add': (cx) => {
    cx.beginPath()
    cx.moveTo(12, 5)
    cx.lineTo(12, 19)
    cx.moveTo(5, 12)
    cx.lineTo(19, 12)
    cx.stroke()
  },
  'remove': (cx) => {
    cx.beginPath()
    cx.moveTo(5, 12)
    cx.lineTo(19, 12)
    cx.stroke()
  },
  'more-horiz': (cx) => {
    dot(cx, 5, 12, 1.6)
    dot(cx, 12, 12, 1.6)
    dot(cx, 19, 12, 1.6)
  },
  'more-vert': (cx) => {
    dot(cx, 12, 5, 1.6)
    dot(cx, 12, 12, 1.6)
    dot(cx, 12, 19, 1.6)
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
  'arrow-forward': (cx) => {
    cx.beginPath()
    cx.moveTo(4, 12)
    cx.lineTo(20, 12)
    cx.moveTo(14, 6)
    cx.lineTo(20, 12)
    cx.lineTo(14, 18)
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
  'settings': (cx) => {
    cx.beginPath()
    cx.arc(12, 12, 2.9, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.arc(12, 12, 6.75, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    spokes(cx, 12, 12, 6.75, 9.5, 8, 0)
    cx.stroke()
  },
  'home': (cx) => {
    cx.beginPath()
    cx.moveTo(3.5, 11.5)
    cx.lineTo(12, 4)
    cx.lineTo(20.5, 11.5)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(6, 10)
    cx.lineTo(6, 20)
    cx.lineTo(18, 20)
    cx.lineTo(18, 10)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(10.5, 20)
    cx.lineTo(10.5, 14.75)
    cx.lineTo(13.5, 14.75)
    cx.lineTo(13.5, 20)
    cx.stroke()
  },
  'favorite': (cx) => {
    // Two top lobes (arcs) meeting at the notch, closing at the bottom tip.
    cx.beginPath()
    cx.arc(7.5, 8.5, 4.5, Math.PI, Math.PI * 2)
    cx.arc(16.5, 8.5, 4.5, Math.PI, Math.PI * 2)
    cx.lineTo(12, 20)
    cx.lineTo(3, 8.5)
    cx.closePath()
    cx.stroke()
  },
  'star': (cx) => {
    cx.beginPath()
    starPath(cx)
    cx.stroke()
  },
  'share': (cx) => {
    cx.beginPath()
    cx.arc(6, 12, 2.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.arc(18, 6, 2.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.arc(18, 18, 2.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8.24, 10.88)
    cx.lineTo(15.76, 7.12)
    cx.moveTo(8.24, 13.12)
    cx.lineTo(15.76, 16.88)
    cx.stroke()
  },
  'delete': (cx) => {
    cx.beginPath()
    cx.moveTo(5, 6.75)
    cx.lineTo(19, 6.75)
    cx.moveTo(9.75, 6.75)
    cx.lineTo(9.75, 4.5)
    cx.lineTo(14.25, 4.5)
    cx.lineTo(14.25, 6.75)
    cx.moveTo(7, 6.75)
    cx.lineTo(7.6, 20)
    cx.lineTo(16.4, 20)
    cx.lineTo(17, 6.75)
    cx.stroke()
  },
  'edit': (cx) => {
    // Pencil: tip bottom-left, rounded "eraser" end top-right, tip crossbar.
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
  'person': (cx) => {
    cx.beginPath()
    cx.arc(12, 7.75, 3.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.arc(12, 19.5, 7, Math.PI, Math.PI * 2)
    cx.stroke()
  },
  'mail': (cx) => {
    cx.beginPath()
    cx.roundRect(3.5, 5.5, 17, 13, 2)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(4.5, 7.5)
    cx.lineTo(12, 13)
    cx.lineTo(19.5, 7.5)
    cx.stroke()
  },
  'phone': (cx) => {
    // Handset rotated 45°: earpiece + mouthpiece blocks joined by a curve.
    cx.save()
    cx.translate(12, 12)
    cx.rotate(Math.PI / 4)
    cx.beginPath()
    cx.roundRect(-10, -3, 5.6, 6, 2.4)
    cx.stroke()
    cx.beginPath()
    cx.roundRect(4.4, -3, 5.6, 6, 2.4)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(-4.4, 1.5)
    cx.quadraticCurveTo(0, 6.2, 4.4, 1.5)
    cx.stroke()
    cx.restore()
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
  'camera': (cx) => {
    cx.beginPath()
    cx.roundRect(3, 6.5, 18, 13.5, 2.5)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8, 6.5)
    cx.lineTo(9.5, 4)
    cx.lineTo(14.5, 4)
    cx.lineTo(16, 6.5)
    cx.stroke()
    cx.beginPath()
    cx.arc(12, 13.25, 3.75, 0, Math.PI * 2)
    cx.stroke()
  },
  'map': (cx) => {
    cx.beginPath()
    cx.moveTo(3.5, 6)
    cx.lineTo(9, 4)
    cx.lineTo(15, 6.5)
    cx.lineTo(20.5, 4.5)
    cx.lineTo(20.5, 18)
    cx.lineTo(15, 20)
    cx.lineTo(9, 17.5)
    cx.lineTo(3.5, 19.5)
    cx.closePath()
    cx.stroke()
    cx.beginPath()
    cx.moveTo(9, 4)
    cx.lineTo(9, 17.5)
    cx.moveTo(15, 6.5)
    cx.lineTo(15, 20)
    cx.stroke()
  },
  'image': (cx) => {
    cx.beginPath()
    cx.roundRect(3.5, 4.5, 17, 15, 2.5)
    cx.stroke()
    dot(cx, 8.25, 9, 1.75)
    cx.beginPath()
    cx.moveTo(5.8, 18)
    cx.lineTo(10.5, 13.25)
    cx.lineTo(13.5, 16.25)
    cx.lineTo(15.75, 14)
    cx.lineTo(18.2, 16.75)
    cx.stroke()
  },
  'play': (cx) => {
    cx.beginPath()
    cx.moveTo(8.5, 5.5)
    cx.lineTo(18.5, 12)
    cx.lineTo(8.5, 18.5)
    cx.closePath()
    cx.fill()
    cx.stroke()
  },
  'pause': (cx) => {
    cx.beginPath()
    cx.roundRect(7.4, 6, 3.3, 12, 1.6)
    cx.fill()
    cx.beginPath()
    cx.roundRect(13.3, 6, 3.3, 12, 1.6)
    cx.fill()
  },
  'refresh': (cx) => {
    // Nearly full circle with a gap at the top-right and a chevron arrowhead.
    cx.beginPath()
    cx.arc(12, 12, 7.5, -1.1, 4.6)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8.56, 2.55)
    cx.lineTo(11.16, 4.55)
    cx.lineTo(8.56, 6.55)
    cx.stroke()
  },
  'download': (cx) => {
    cx.beginPath()
    cx.moveTo(12, 4.5)
    cx.lineTo(12, 15)
    cx.moveTo(7.2, 10.2)
    cx.lineTo(12, 15)
    cx.lineTo(16.8, 10.2)
    cx.moveTo(4, 15.75)
    cx.lineTo(4, 19.5)
    cx.lineTo(20, 19.5)
    cx.lineTo(20, 15.75)
    cx.stroke()
  },
  'lock': (cx) => {
    cx.beginPath()
    cx.roundRect(5.5, 10.5, 13, 9.5, 2)
    cx.stroke()
    cx.beginPath()
    cx.arc(12, 10.5, 3.75, Math.PI, Math.PI * 2)
    cx.stroke()
    dot(cx, 12, 15, 1.4)
  },
  'bell': (cx) => {
    cx.beginPath()
    cx.moveTo(7, 16.5)
    cx.lineTo(7, 10)
    cx.arc(12, 10, 5, Math.PI, Math.PI * 2)
    cx.lineTo(17, 16.5)
    cx.moveTo(4.5, 16.5)
    cx.lineTo(19.5, 16.5)
    cx.stroke()
    cx.beginPath()
    cx.arc(12, 19.75, 1.5, 0, Math.PI)
    cx.stroke()
  },
  'info': (cx) => {
    cx.beginPath()
    cx.arc(12, 12, 8.5, 0, Math.PI * 2)
    cx.stroke()
    dot(cx, 12, 8, 1.4)
    cx.beginPath()
    cx.moveTo(12, 11.5)
    cx.lineTo(12, 16.5)
    cx.stroke()
  },
  'warning': (cx) => {
    cx.beginPath()
    cx.moveTo(12, 3.75)
    cx.lineTo(21, 19.5)
    cx.lineTo(3, 19.5)
    cx.closePath()
    cx.stroke()
    cx.beginPath()
    cx.moveTo(12, 9.5)
    cx.lineTo(12, 14)
    cx.stroke()
    dot(cx, 12, 16.75, 1.3)
  },
  'check-circle': (cx) => {
    cx.beginPath()
    cx.arc(12, 12, 8.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8, 12.25)
    cx.lineTo(10.9, 15.15)
    cx.lineTo(16.25, 9.5)
    cx.stroke()
  },
  'cancel': (cx) => {
    cx.beginPath()
    cx.arc(12, 12, 8.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8.8, 8.8)
    cx.lineTo(15.2, 15.2)
    cx.moveTo(15.2, 8.8)
    cx.lineTo(8.8, 15.2)
    cx.stroke()
  },
  'expand-more': (cx) => {
    cx.beginPath()
    cx.moveTo(6.5, 9.5)
    cx.lineTo(12, 15)
    cx.lineTo(17.5, 9.5)
    cx.stroke()
  },
  'expand-less': (cx) => {
    cx.beginPath()
    cx.moveTo(6.5, 14.5)
    cx.lineTo(12, 9)
    cx.lineTo(17.5, 14.5)
    cx.stroke()
  },
  'dark-mode': (cx) => {
    // Crescent: outer circle arc (the long way) closed by an inner arc.
    cx.beginPath()
    cx.moveTo(21, 12.79)
    cx.arc(12, 12, 9, 0.087, 4.628)
    cx.arc(15.37, 8.63, 7, 4.077, 0.635)
    cx.closePath()
    cx.stroke()
  },
  'light-mode': (cx) => {
    cx.beginPath()
    cx.arc(12, 12, 4.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    spokes(cx, 12, 12, 6.75, 9.25, 8, 0)
    cx.stroke()
  },
  'palette': (cx) => {
    // Palette blob: circle with a thumb notch at the bottom + paint dots.
    cx.beginPath()
    cx.arc(12, 12, 8.5, 2.0, Math.PI * 2 + 1.15)
    cx.stroke()
    cx.beginPath()
    cx.moveTo(8.46, 19.73)
    cx.lineTo(10.9, 16.9)
    cx.moveTo(15.46, 19.76)
    cx.lineTo(13.1, 16.9)
    cx.stroke()
    dot(cx, 8.3, 9.3, 1.35)
    dot(cx, 15.7, 9.3, 1.35)
    dot(cx, 12, 13.5, 1.35)
  },
  'animation': (cx) => {
    cx.beginPath()
    cx.arc(9, 13.5, 5.5, 0, Math.PI * 2)
    cx.stroke()
    cx.beginPath()
    cx.roundRect(11, 4.5, 9, 9, 3)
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
}

export interface DemoIconProps {
  name: DemoIconName
  /** Rendered square edge in points (default 24; the drawing grid is 24×24). */
  size?: number
  /** Stroke/fill color; defaults to the scoped `md.sys.color.onSurface`. */
  color?: string
  /** Stroke weight in 24-grid units (default 2). */
  strokeWidth?: number
  class?: string
  testID?: string
}

export function DemoIcon(props: DemoIconProps): JSX.Element {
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
        ICONS[props.name](cx)
      }}
    />
  )
}

const SLOT_ICONS = new Map<DemoIconName, (props: IconProps) => JSX.Element>()

/**
 * A cached icon constructor for one demo glyph: the component mounts it with
 * its reactive `size`, `color` and `strokeWidth`. The cache keeps the identity
 * stable across reads, so a re-render never swaps the slot and remounts it.
 */
export function demoIcon(name: DemoIconName): (props: IconProps) => JSX.Element {
  let icon = SLOT_ICONS.get(name)
  if (icon === undefined) {
    icon = (props: IconProps) => (
      <DemoIcon
        name={name}
        size={props.size}
        color={props.color}
        strokeWidth={props.strokeWidth}
      />
    )
    SLOT_ICONS.set(name, icon)
  }
  return icon
}
