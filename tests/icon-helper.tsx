/**
 * The library suite's stand-in for an icon set.
 *
 * `nsh-material` ships no icons: a component icon slot takes an `IconSlot` — an
 * element, or a constructor `(props: IconProps) => JSX.Element` the component
 * mounts with its reactive `size`, `color` and optional `strokeWidth`. The
 * fixtures pair the library with no icon set either, so a fixture that needs an
 * icon passes this one: an icon's footprint, a square of the size its slot
 * gives, under the test id `<label>-icon`.
 *
 * Where an icon has to show what it was given, `fixtures/icon.tsx` keeps its
 * own probe.
 */

import type { JSX } from 'nsh'
import type { IconProps } from '../src/index'
import { View } from 'nsh'

/** An icon's footprint: a square of the size the slot gives, under `<label>-icon`. */
export function testIcon(label: string): (props: IconProps) => JSX.Element {
  return props => (
    <View testID={`${label}-icon`} style={{ width: props.size, height: props.size }} />
  )
}
