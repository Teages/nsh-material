/**
 * Progress indicators — the playground: the four public forms behind their
 * knobs. The entry's examples each sweep one of them. `kind` mounts a different
 * form, so it remounts; the flat forms freeze the bar's height, the ring's size
 * and stroke width, and the stop dot in their body, so those remount too.
 * `determinate` swaps the loop for the value-driven one in place, and `value`,
 * `amplitude` and `wavelength` are read in JSX or in the draw closures, so they
 * follow live. Each form reads only the knobs that are its own: the rings keep
 * no stop dot or bar height, and the bars take no ring size.
 *
 * `track` drives the flat bar's `trackColor`; both linear forms accept `null`
 * to drop the track, but this knob is wired to the flat bar only, and the
 * circular rings keep the token track.
 */

import {
  CircularProgress,
  CircularWavyProgress,
  LinearProgress,
  WavyLinearProgress,
} from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

const KINDS = [
  'linear',
  'linear-wavy',
  'circular',
  'circular-wavy',
] as const

export const playground = definePlayground(entry, {
  knobs: {
    kind: choice(KINDS, 'linear', { remount: true }),
    determinate: toggle(false),
    value: number(0.4, { min: 0, max: 1, step: 0.05 }),
    barHeight: number(4, {
      min: 2,
      max: 24,
      step: 1,
      label: 'Height',
      remount: true,
    }),
    stopIndicator: toggle(true, { remount: true }),
    track: choice(['shown', 'hidden'], 'shown', { label: 'Track (flat bar)' }),
    size: number(48, {
      min: 16,
      max: 160,
      step: 4,
      remount: true,
    }),
    strokeWidth: number(4, {
      min: 1,
      max: 12,
      step: 1,
      remount: true,
    }),
    amplitude: number(3, { min: 0.5, max: 8, step: 0.5 }),
    wavelength: number(40, { min: 8, max: 120, step: 4 }),
  },
  render: (props, ctx) => {
    const value = () => (props.determinate
      ? props.value
      : undefined)
    if (props.kind === 'linear-wavy') {
      return (
        <WavyLinearProgress
          value={value()}
          height={props.barHeight}
          amplitude={props.amplitude}
          wavelength={props.wavelength}
          stopIndicator={props.stopIndicator}
          testID={ctx.testID}
        />
      )
    }
    if (props.kind === 'circular-wavy') {
      return (
        <CircularWavyProgress
          indeterminate={!props.determinate}
          value={value()}
          size={props.size}
          strokeWidth={props.strokeWidth}
          amplitude={props.amplitude}
          wavelength={props.wavelength}
          testID={ctx.testID}
        />
      )
    }
    if (props.kind === 'circular') {
      return (
        <CircularProgress
          value={value()}
          size={props.size}
          strokeWidth={props.strokeWidth}
          testID={ctx.testID}
        />
      )
    }
    return (
      <LinearProgress
        value={value()}
        height={props.barHeight}
        stopIndicator={props.stopIndicator}
        trackColor={props.track === 'hidden'
          ? null
          : undefined}
        testID={ctx.testID}
      />
    )
  },
}, { fill: true })
