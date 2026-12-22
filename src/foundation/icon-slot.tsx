/**
 * Public icon slot contract and internal reactive slot renderer.
 *
 * `nsh-material` ships no public icon set and no external SVG/Image icon
 * renderer. Every component icon slot accepts either:
 * - a `JSX.Element` rendered as given, or
 * - a constructor `(props: IconProps) => JSX.Element` that receives MD3's
 *   reactive `size`, `color`, and optional `strokeWidth`.
 *
 * Callers pairing `nsh-material` with `nsh-icon` wrap an icon set once:
 *
 * ```tsx
 * import { Icon as NshIcon } from 'nsh-icon'
 * import type { IconProps } from 'nsh-material'
 *
 * const icon = (src: string) =>
 *   (p: IconProps) => (
 *     <NshIcon icon={src} size={p.size} strokeWidth={p.strokeWidth} style={{ color: p.color }} />
 *   )
 * ```
 *
 * Hold a constructor in a `const` (a module-level or body-level binding) and pass it by name,
 * `icon={home}`: a slot is told apart by identity, and an inline arrow in a JSX attribute is a
 * new function on every read of the prop. Read `props.size` / `props.color` / `props.strokeWidth`
 * in JSX (or a `computed`), never once in the constructor's body, so they keep updating.
 */

import type { JSX } from 'nsh'
import { computed } from 'nsh'

/** Reactive props passed to a caller's icon constructor `(props: IconProps) => JSX.Element`. */
export interface IconProps {
  /** Rendered square edge in points (the component's MD3 spec size, e.g. 18 or 24); follows the slot. */
  size: number
  /** Current interactive/themed tint color (read `props.color` inside JSX without destructuring); follows the slot. */
  color: string
  /** Optional stroke weight hint in 24-grid units (e.g. selected emphasis on stroked sets). */
  strokeWidth?: number
}

/**
 * What a component icon slot accepts: either a `JSX.Element` rendered as-is,
 * or a constructor `(props: IconProps) => JSX.Element`.
 */
export type IconSlot = JSX.Element | ((props: IconProps) => JSX.Element)

/**
 * Whether `slot` is an icon constructor `(props: IconProps) => JSX.Element`.
 *
 * NSH's dynamic JSX nodes (such as `<If>` memos) are 0-argument functions at
 * runtime (`() => JSX.Element`). Checking `slot.length > 0` distinguishes a
 * parameter-taking icon constructor from a 0-argument JSX thunk so dynamic
 * elements keep their own reactivity when mounted directly as children.
 */
export function isIconConstructor(slot: unknown): slot is (props: IconProps) => JSX.Element {
  return typeof slot === 'function' && slot.length > 0
}

export interface RenderIconSlotProps {
  slot: IconSlot | undefined
  size: number
  color: string
  strokeWidth?: number
}

/**
 * Internal slot host for `src/components/**`.
 *
 * Place a `<RenderIconSlot … />` directly in JSX, with its `slot`, `size`, `color` and
 * `strokeWidth` as expressions: they arrive as getters, and a constructor invoked here receives
 * them as getters in turn, so a colour, size or weight change rebinds the icon's own props and
 * never remounts it. (A helper *called* from a child expression, `{renderIcon(...)}`, runs the
 * whole helper again on every change and makes a new host, and so a new icon, each time.)
 *
 * What the host shows is keyed by the slot VALUE: an element or a constructor is mounted while
 * that value is the slot, and replaced only when the slot holds another value. The slot
 * expression may well run again and give the same value (a toggle's selection decides between
 * two slots and lands on the same one); the mounted icon then stays, and only its weight hint
 * changes. That is why the one row of an `<Each>` holds the icon and not a `computed`: a
 * `computed` run owns what it makes and disposes it when it runs again, an `<Each>` row lives
 * as long as its key.
 */
export function RenderIconSlot(props: RenderIconSlotProps): JSX.Element {
  /** The slot value, alone in a list: no row without one, the same row for the same value. */
  const values = computed(() => {
    const slot = props.slot
    return slot === undefined
      ? []
      : [slot]
  })
  return (
    <Each of={values()}>
      {(value) => {
        const slot = value()
        if (!isIconConstructor(slot))
          return slot
        const Comp = slot
        return <Comp size={props.size} color={props.color} strokeWidth={props.strokeWidth} />
      }}
    </Each>
  )
}
