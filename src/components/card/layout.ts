/**
 * Card layout split: Card dims its caller-owned content subtree on a dedicated
 * inner wrapper so disabled content opacity does not double-multiply the
 * container fill/border. Any child-layout utilities (`flex-row`, `gap-*`,
 * `items-*`, `justify-*`, `grid*`) passed on `<Card class=… style=…>` are
 * forwarded to that content wrapper so callers can style the Card root as a
 * single flex/grid container without losing child layout.
 */

import type { ViewStyle } from 'nsh'

const EXACT_CHILD_LAYOUT_CLASSES = new Set([
  'flex',
  'inline-flex',
  'flex-row',
  'flex-row-reverse',
  'flex-col',
  'flex-col-reverse',
  'flex-wrap',
  'flex-wrap-reverse',
  'flex-nowrap',
  'grid',
  'inline-grid',
])

const CHILD_LAYOUT_CLASS_PREFIXES = [
  'gap-',
  'items-',
  'justify-',
  'content-',
  'place-items-',
  'place-content-',
  'grid-cols-',
  'grid-rows-',
  'grid-flow-',
  'auto-cols-',
  'auto-rows-',
  'space-x-',
  'space-y-',
] as const

const CHILD_LAYOUT_STYLE_KEYS = new Set([
  'display',
  'flexDirection',
  'flexWrap',
  'alignItems',
  'justifyContent',
  'alignContent',
  'gap',
  'rowGap',
  'columnGap',
  'gridTemplateColumns',
  'gridTemplateRows',
  'gridAutoFlow',
  'gridAutoColumns',
  'gridAutoRows',
])

function isChildLayoutClass(token: string): boolean {
  const colon = token.lastIndexOf(':')
  const base = colon === -1
    ? token
    : token.slice(colon + 1)
  if (EXACT_CHILD_LAYOUT_CLASSES.has(base))
    return true
  return CHILD_LAYOUT_CLASS_PREFIXES.some(prefix => base.startsWith(prefix))
}

/** Splits a caller's Tailwind class string into root-box vs child-layout tokens. */
export function splitCardClass(cls: string | undefined): {
  root: string | undefined
  content: string | undefined
} {
  if (!cls)
    return { root: undefined, content: undefined }
  const root: string[] = []
  const content: string[] = []
  for (const token of cls.trim().split(/\s+/)) {
    if (!token)
      continue
    if (isChildLayoutClass(token))
      content.push(token)
    else
      root.push(token)
  }
  return {
    root: root.length > 0
      ? root.join(' ')
      : undefined,
    content: content.length > 0
      ? content.join(' ')
      : undefined,
  }
}

function collectStyleEntries(input: unknown, target: Record<string, unknown>): void {
  if (!input || typeof input !== 'object')
    return
  if (Array.isArray(input)) {
    for (const item of input)
      collectStyleEntries(item, target)
    return
  }
  for (const [key, value] of Object.entries(input as Record<string, unknown>))
    target[key] = value
}

/** Splits a caller's inline style into root-box vs child-layout style objects. */
export function splitCardStyle(style: unknown): {
  root: ViewStyle | undefined
  content: ViewStyle | undefined
} {
  if (!style)
    return { root: undefined, content: undefined }
  const flat: Record<string, unknown> = {}
  collectStyleEntries(style, flat)
  const root: Record<string, unknown> = {}
  const content: Record<string, unknown> = {}
  let hasRoot = false
  let hasContent = false
  for (const [key, value] of Object.entries(flat)) {
    if (CHILD_LAYOUT_STYLE_KEYS.has(key)) {
      content[key] = value
      hasContent = true
    }
    else {
      root[key] = value
      hasRoot = true
    }
  }
  return {
    root: hasRoot ? (root as ViewStyle) : undefined,
    content: hasContent ? (content as ViewStyle) : undefined,
  }
}
