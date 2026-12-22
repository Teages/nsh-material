/**
 * Badges — the playground: the `Badge` behind its knobs. The entry's examples
 * each sweep one of them. `host` (which element the badge rides) and `pin`
 * (which places the badge against its slot instead of wrapping a child) are
 * both read once, in `Badge`'s body (`index.tsx`), so both remount; the count,
 * the label, the dot and the zero rule are read in JSX and follow live.
 */

import { Text, View } from 'nsh'
import { Badge, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { DemoIcon } from '../kit/icons'
import { entry } from './entry'

const HOSTS = ['none', 'icon', 'avatar'] as const

export const playground = definePlayground(entry, {
  knobs: {
    count: number(3, { min: 0, max: 1200, step: 1 }),
    label: text(''),
    dot: toggle(false),
    showZero: toggle(false),
    host: choice(HOSTS, 'icon', { remount: true }),
    pin: toggle(false, { remount: true }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const host = () => props.host === 'icon'
      ? <DemoIcon name="mail" size={24} color={md.sys.color.onSurfaceVariant()} />
      : props.host === 'avatar'
        ? (
            <View
              class="h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: md.sys.color.primaryContainer(),
              }}
            >
              <Text style={{
                ...typeStyleFrom(md, 'labelLarge'),
                color: md.sys.color.onPrimaryContainer(),
              }}
              >
                A
              </Text>
            </View>
          )
        : undefined
    const subject = (
      <Badge
        count={props.count}
        label={props.label === ''
          ? undefined
          : props.label}
        dot={props.dot}
        showZero={props.showZero}
        pin={props.pin}
        testID={ctx.testID}
      >
        {host()}
      </Badge>
    )
    // A pinned badge hangs off the box it is built in: give it a painted frame to pin to.
    return props.pin
      ? (
          <View
            class="h-16 w-16 items-center justify-center"
            style={{
              position: 'relative',
              backgroundColor: md.sys.color.surfaceContainerHighest(),
              borderWidth: 1,
              borderColor: md.sys.color.outlineVariant(),
              borderRadius: md.sys.shape.corner.medium(),
            }}
            testID={`${ctx.testID}-host`}
          >
            {subject}
          </View>
        )
      : subject
  },
})
