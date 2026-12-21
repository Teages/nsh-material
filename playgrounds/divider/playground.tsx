/**
 * Divider — the playground: the `Divider` behind its knobs. Both remount:
 * `Divider` resolves its margins and box in its body (`divider/index.tsx`), so
 * a later prop change would not reach them. The rule spans the stage: a
 * full-width column for the horizontal rule, a 96pt row for the vertical one,
 * which stretches with its parent row.
 */

import { View } from 'nsh'
import { Divider } from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

export const playground = definePlayground(entry, {
  knobs: {
    inset: choice([
      'none',
      'start',
      'end',
      'both',
    ], 'none', { remount: true }),
    orientation: choice(['horizontal', 'vertical'], 'horizontal', { remount: true }),
  },
  render: (props, ctx) => (
    <View
      class={props.orientation === 'vertical'
        ? 'w-full flex-row items-stretch justify-center'
        : 'w-full flex-col items-stretch'}
      style={{
        height: props.orientation === 'vertical'
          ? 96
          : undefined,
      }}
    >
      <Divider
        inset={props.inset}
        orientation={props.orientation}
        testID={ctx.testID}
      />
    </View>
  ),
}, { fill: true })
