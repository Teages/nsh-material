/**
 * The todo example's MD3 icon set, drawn procedurally on `<Canvas>`.
 *
 * `nsh-material` ships no icon set: an icon slot takes an `IconSlot` — an
 * element, or a constructor `(props: IconProps) => JSX.Element` the component
 * mounts with its reactive `size`, `color` and optional `strokeWidth`. This
 * module recovers only the 24×24 stroke glyphs the app uses (plus a cached
 * constructor per name so a slot's identity stays stable across reads).
 */

import type { CanvasRenderingContext2D, JSX } from 'nsh'
import type { IconProps } from 'nsh-material'
import { Canvas } from 'nsh'
import { useMaterialTheme } from 'nsh-material'

export type TodoIconName
  = | 'add'
    | 'bell'
    | 'check-circle'
    | 'close'
    | 'home'
    | 'info'
    | 'menu'
    | 'more-horiz'
    | 'refresh'
    | 'search'
    | 'settings'
    | 'star'

type IconDrawer = (cx: CanvasRenderingContext2D) => void

/** A small filled circle (dots, keyholes, badge accents). */
function dot(cx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  cx.beginPath()
  cx.arc(x, y, r, 0, Math.PI * 2)
  cx.fill()
}

/** Radial ticks between two radii (gear teeth). */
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

const ICONS: Record<TodoIconName, IconDrawer> = {
  'add': (cx) => {
    cx.beginPath()
    cx.moveTo(12, 5)
    cx.lineTo(12, 19)
    cx.moveTo(5, 12)
    cx.lineTo(19, 12)
    cx.stroke()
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
  'close': (cx) => {
    cx.beginPath()
    cx.moveTo(5, 5)
    cx.lineTo(19, 19)
    cx.moveTo(19, 5)
    cx.lineTo(5, 19)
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
  'more-horiz': (cx) => {
    dot(cx, 5, 12, 1.6)
    dot(cx, 12, 12, 1.6)
    dot(cx, 19, 12, 1.6)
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
  'star': (cx) => {
    cx.beginPath()
    starPath(cx)
    cx.stroke()
  },
}

export function TodoIcon(props: {
  name: TodoIconName
  size?: number
  color?: string
  strokeWidth?: number
  class?: string
  testID?: string
}) {
  const md = useMaterialTheme()
  return (
    <Canvas
      testID={props.testID}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{ width: props.size ?? 24, height: props.size ?? 24 }}
      draw={(cx) => {
        const scale = (props.size ?? 24) / 24
        cx.scale(scale, scale)
        // Read the node in the draw callback (the reactive boundary): a
        // theme/appearance change re-resolves the default color.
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

const CONSTRUCTORS = new Map<TodoIconName, (p: IconProps) => JSX.Element>()

/** The slot constructor for a todo glyph; stable identity per name. */
export function todoIcon(name: TodoIconName): (p: IconProps) => JSX.Element {
  let constructor = CONSTRUCTORS.get(name)
  if (constructor === undefined) {
    constructor = (p: IconProps) => (
      <TodoIcon
        name={name}
        size={p.size}
        color={p.color}
        strokeWidth={p.strokeWidth}
      />
    )
    CONSTRUCTORS.set(name, constructor)
  }
  return constructor
}
