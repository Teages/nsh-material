/**
 * Cards — the playground: the `Card` behind its knobs. The entry's examples each sweep one of
 * them. `variant` remounts: `Card` picks the variant's token tree in its body (`index.tsx`), so a
 * later prop change would leave the card on the tree it mounted with. `onPress` is a toggle
 * because the card's static/actionable split IS the presence of that callback: off is a static
 * surface, on is a press host that reports the press.
 */

import { Text, View } from 'nsh'
import { Button, Card, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, toggle } from '../kit'
import { DemoIcon } from '../kit/icons'
import { entry } from './entry'

const CONTENT = ['text', 'media', 'actions'] as const

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice(['filled', 'elevated', 'outlined'], 'filled', { remount: true }),
    onPress: toggle(false, { label: 'Pressable' }),
    role: choice(['button', 'link'], 'button'),
    disabled: toggle(false),
    children: choice(CONTENT, 'text', { label: 'Content' }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    return (
      <Card
        variant={props.variant}
        onPress={props.onPress
          ? () => ctx.emit('onPress')
          : undefined}
        role={props.role}
        onLongPress={() => ctx.emit('onLongPress')}
        disabled={props.disabled}
        class="w-72"
        testID={ctx.testID}
      >
        <View class="flex-col gap-2">
          <If when={props.children === 'media'}>
            <View
              class="w-full items-center justify-center"
              style={{
                height: 120,
                borderRadius: md.sys.shape.corner.medium(),
                backgroundColor: md.sys.color.primaryContainer(),
              }}
            >
              <DemoIcon name="star" size={40} color={md.sys.color.onPrimaryContainer()} />
            </View>
          </If>
          <Text style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            {props.children === 'media'
              ? 'Media card'
              : 'Card title'}
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {props.onPress
              ? 'A pressable surface for one subject.'
              : 'A static surface for grouped content.'}
          </Text>
          <If when={props.children === 'actions'}>
            <View class="flex-row gap-2">
              <Button variant="text" size="sm" label="Add" />
              <Button variant="text" size="sm" label="Share" />
            </View>
          </If>
        </View>
      </Card>
    )
  },
})
