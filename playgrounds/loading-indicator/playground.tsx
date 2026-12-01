/**
 * Loading indicator — the playground: the plain and the contained loading
 * indicator behind their knobs. The entry's examples each sweep one of them.
 * `kind` mounts one of the two components, so it remounts. `determinate`,
 * `progress` and `size` are read in JSX and in the model's closures, so they
 * follow live — the form swaps from the loop to the frozen shape in place.
 */

import { ContainedLoadingIndicator, LoadingIndicator } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

const KINDS = ['plain', 'contained'] as const

export const playground = definePlayground(entry, {
  knobs: {
    kind: choice(KINDS, 'plain', { remount: true }),
    determinate: toggle(false),
    progress: number(0.4, { min: 0, max: 1, step: 0.05 }),
    size: number(48, { min: 24, max: 240, step: 4 }),
  },
  render: (props, ctx) => (props.kind === 'contained'
    ? (
        <ContainedLoadingIndicator
          progress={props.determinate
            ? props.progress
            : undefined}
          size={props.size}
          accessibilityLabel="Contained loading indicator"
          testID={ctx.testID}
        />
      )
    : (
        <LoadingIndicator
          progress={props.determinate
            ? props.progress
            : undefined}
          size={props.size}
          accessibilityLabel="Loading indicator"
          testID={ctx.testID}
        />
      )),
})
