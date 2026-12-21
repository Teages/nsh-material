/**
 * MD3 icons for nsh — procedural stroke icons drawn on a `<Canvas>`.
 *
 * Every icon is defined as a drawing function on a 24×24 design grid, stroked
 * with lineWidth 2 by default and round caps/joins (no fill, except tiny
 * accents such as radio-style dots), then scaled to the requested `size`.
 * This keeps the set visually consistent without bundling any font or asset.
 * `strokeWidth` is the Canvas-only weight override (see `IconProps`).
 *
 * ## Adding an icon
 *
 * 1. Add its name to the `IconName` union below.
 * 2. Add a drawing function to `ICONS`. The function receives the 2D context
 *    with color, lineWidth (2), lineCap/lineJoin ("round") already set; the
 *    transform is already scaled so you draw in 24×24 coordinates:
 *
 *       my-icon: (cx) => {
 *         cx.beginPath();
 *         cx.moveTo(5, 19);
 *         cx.lineTo(12, 5);
 *         cx.lineTo(19, 19);
 *         cx.closePath();
 *         cx.stroke();
 *       },
 *
 * Geometry rules of thumb: keep 2–3 grid units of padding from the edges,
 * reuse the 4/8/12/16/20 coordinate lattice where possible, and prefer
 * `dot()` for filled accents so they match across icons.
 *
 * Usage: `<Icon name="check" size={24} />` — color defaults to the reactive
 * `md.sys.color.onSurface` token of the nearest MaterialThemeProvider (or the
 * app's static theme above every provider).
 *
 * ## Iconify icons
 *
 * `icon` takes the icon's content instead of a built-in name, in either form
 * Iconify delivers: a complete SVG document (the API's `/<prefix>/<name>.svg`,
 * `@iconify/utils`' `iconToHTML`, a copied icon) or an Iconify JSON icon
 * object (`{ body, width, height }`, e.g. from `@iconify/utils`'
 * `getIconData`): `<Icon icon={home} />`. It is drawn by `Image` from a
 * `data:` URI, so the native SVG renderer handles any Iconify set, not only
 * path-only ones. Content painting with `currentColor` (every monotone
 * Iconify set) is tinted with `color` like the built-in icons; content
 * without it keeps its own colors.
 *
 * Component icon slots take an `IconSource` (a name or either content form)
 * and route it with `iconName()` / `iconData()`.
 */

import type { CanvasRenderingContext2D } from 'nsh'
import { Canvas, computed, Image } from 'nsh'

import { useMaterialTheme } from './token/material-theme'

export type IconName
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

/** A complete SVG document, e.g. an Iconify icon's `<svg …>…</svg>`. */
export type IconSvg = `<svg${string}`

/**
 * One icon of an Iconify JSON set: SVG content plus its box. Missing fields
 * take Iconify's icon defaults (a 16×16 box at 0,0, no rotation or flip), not
 * the set's — resolve a set entry with `@iconify/utils`' `getIconData`, or
 * copy the set's `width` / `height` onto it.
 */
export interface IconifyIcon {
  body: string
  left?: number
  top?: number
  width?: number
  height?: number
  /** Quarter turns clockwise. */
  rotate?: number
  hFlip?: boolean
  vFlip?: boolean
}

/** Icon content, drawn as given: an SVG document or an Iconify icon object. */
export type IconData = IconSvg | IconifyIcon

/** What an icon slot takes: a built-in name or icon content. */
export type IconSource = IconName | IconData

/** Narrows a string (a fetched or generated Iconify SVG) to `IconSvg`. */
export function isIconSvg(value: string): value is IconSvg {
  return value.trimStart().startsWith('<svg')
}

/** Whether a value is an Iconify JSON icon object (has a string `body`). */
export function isIconifyIcon(value: unknown): value is IconifyIcon {
  return typeof value === 'object' && value !== null
    && typeof (value as { body?: unknown }).body === 'string'
}

/**
 * Whether a slot value is drawn by `Icon` (a name, an SVG or an Iconify icon)
 * rather than mounted as the caller's element.
 */
export function isIconSource(value: unknown): value is IconSource {
  return typeof value === 'string' || isIconifyIcon(value)
}

/** The built-in name a slot value carries, if it is one. */
export function iconName(source: unknown): IconName | undefined {
  return typeof source === 'string' && !isIconSvg(source)
    ? source as IconName
    : undefined
}

/** The icon content a slot value carries, if it is content. */
export function iconData(source: unknown): IconData | undefined {
  if (typeof source === 'string') {
    return isIconSvg(source)
      ? source
      : undefined
  }
  return isIconifyIcon(source)
    ? source
    : undefined
}

/**
 * The SVG document of an Iconify icon object: its box as the viewBox, and its
 * rotation and flips as a transform group (as `@iconify/utils`' `iconToSVG`
 * builds them).
 */
export function iconifySvg(icon: IconifyIcon): IconSvg {
  let left = icon.left ?? 0
  let top = icon.top ?? 0
  let width = icon.width ?? 16
  let height = icon.height ?? 16
  const transforms: string[] = []
  let rotation = icon.rotate ?? 0
  if (icon.hFlip && icon.vFlip) {
    rotation += 2
  }
  else if (icon.hFlip) {
    transforms.push(`translate(${width + left} ${-top})`, 'scale(-1 1)')
    left = top = 0
  }
  else if (icon.vFlip) {
    transforms.push(`translate(${-left} ${height + top})`, 'scale(1 -1)')
    left = top = 0
  }
  rotation = ((rotation % 4) + 4) % 4
  if (rotation === 1) {
    const c = height / 2 + top
    transforms.unshift(`rotate(90 ${c} ${c})`)
  }
  else if (rotation === 2) {
    transforms.unshift(`rotate(180 ${width / 2 + left} ${height / 2 + top})`)
  }
  else if (rotation === 3) {
    const c = width / 2 + left
    transforms.unshift(`rotate(-90 ${c} ${c})`)
  }
  if (rotation % 2 === 1) {
    [left, top] = [top, left];
    [width, height] = [height, width]
  }
  const body = transforms.length > 0
    ? `<g transform="${transforms.join(' ')}">${icon.body}</g>`
    : icon.body
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}">${body}</svg>`
}

export interface IconProps {
  /** A built-in icon. */
  name?: IconName
  /** Icon content (an SVG document or an Iconify icon object); wins over `name`. */
  icon?: IconData
  /** Rendered square edge in points (default 24; the drawing grid is 24×24). */
  size?: number
  /** Stroke/fill color; defaults to the scoped `md.sys.color.onSurface`. */
  color?: string
  /**
   * Stroke weight in 24-grid units (default 2; omitted = the 2-unit build
   * default). This is the library's weight approximation: it applies to the
   * procedural Canvas glyphs only. An Iconify/SVG image cannot be reweighted,
   * so callers needing a heavier asset supply it themselves.
   */
  strokeWidth?: number
  class?: string
  testID?: string
}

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

const ICONS: Record<IconName, IconDrawer> = {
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

export function Icon(props: IconProps) {
  const md = useMaterialTheme()
  const svg = computed(() => {
    const icon = props.icon
    if (icon === undefined)
      return null
    const document = typeof icon === 'string'
      ? icon.trimStart()
      : iconifySvg(icon)
    return {
      uri: `data:image/svg+xml,${encodeURIComponent(document)}`,
      tinted: /currentcolor/i.test(document),
    }
  })
  return (
    <If
      when={svg()}
      else={(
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
            if (props.name !== undefined)
              ICONS[props.name](cx)
          }}
        />
      )}
    >
      {source => (
        <Image
          testID={props.testID}
          class={`shrink-0 ${props.class ?? ''}`}
          src={source().uri}
          style={{
            objectFit: 'contain',
            width: props.size ?? 24,
            height: props.size ?? 24,
            tintColor: source().tinted
              ? props.color ?? md.sys.color.onSurface()
              : undefined,
          }}
        />
      )}
    </If>
  )
}
