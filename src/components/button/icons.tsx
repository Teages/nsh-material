/**
 * The button family's icon slot: a built-in name (filled or weighted through `./toggle`'s state) or
 * the caller's element, plus the filled heart/star the shared stroke set cannot draw.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/guidelines.md
 * - .agents/skills/material-design/references/components/icon-buttons/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/{IconButton,ToggleButton}.kt
 */

import type { JSX } from 'nsh'
import type { ButtonIcon } from './types'
import { Canvas } from 'nsh'
import { Icon, iconData, iconName, isIconifyIcon, isIconSource } from '../../foundation/icon'

function FilledBuiltinIcon(props: { name: 'favorite' | 'star', size: number, color: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size, flexShrink: 0 }}
      draw={(cx) => {
        const scale = props.size / 24
        cx.scale(scale, scale)
        cx.fillStyle = props.color
        cx.strokeStyle = props.color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        cx.beginPath()
        if (props.name === 'favorite') {
          cx.arc(7.5, 8.5, 4.5, Math.PI, Math.PI * 2)
          cx.arc(16.5, 8.5, 4.5, Math.PI, Math.PI * 2)
          cx.lineTo(12, 20)
          cx.lineTo(3, 8.5)
        }
        else {
          const points: [number, number][] = []
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5
            const r = i % 2 === 0
              ? 8.8
              : 3.7
            points.push([12 + r * Math.cos(a), 13 + r * Math.sin(a)])
          }
          cx.moveTo(points[0][0], points[0][1])
          for (let i = 1; i < 10; i++)
            cx.lineTo(points[i][0], points[i][1])
        }
        cx.closePath()
        cx.fill()
        cx.stroke()
      }}
    />
  )
}

export function renderIconSlot(
  spec: ButtonIcon | undefined,
  size: number,
  color: string,
  strokeWidth?: number,
  filled?: boolean,
): JSX.Element | null {
  if (spec === undefined)
    return null
  const name = iconName(spec)
  if (filled && (name === 'favorite' || name === 'star'))
    return <FilledBuiltinIcon name={name} size={size} color={color} />
  return isIconSource(spec)
    ? <Icon name={name} icon={iconData(spec)} size={size} color={color} strokeWidth={strokeWidth} />
    : spec
}

/** The caller's own element, when the slot holds one (Button's spinner renders over it). */
export function iconElement(icon: ButtonIcon | undefined): JSX.Element | undefined {
  return typeof icon === 'object' && !isIconifyIcon(icon)
    ? icon
    : undefined
}
