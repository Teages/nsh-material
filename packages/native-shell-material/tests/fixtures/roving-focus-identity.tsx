/**
 * `rovingFocus` identity probe: two groups over the same three items, one addressing them by `id`
 * and one by position, with fake item refs (a test's interop stand-in for a `ViewRef`) so the
 * stop, the active index and the node registry are readable as captions. The rows are built once,
 * in creation order, as a keyed `Each` row is — which is what a row's bindings capture.
 */

import type { Signal, ViewRef } from 'nsh'
import type { RovingItemProps } from '../../src/foundation/roving-focus'

import { mount, signal, Text, View } from 'nsh'
import { rovingFocus } from '../../src/foundation/roving-focus'

const ALL = ['a', 'b', 'c']

/**
 * A stand-in the module can call `focus()` on: it delivers the row's focus callback, as the host
 * does for a real view, and records which item it reached.
 */
function fakeRef(id: string, focuses: Signal<string[]>, onFocus: () => void): ViewRef {
  return {
    focus: () => {
      onFocus()
      focuses.update(ids => [...ids, id])
    },
  } as unknown as ViewRef
}

function Control(props: { testID: string, label: string, onPress: () => void }) {
  return (
    <View
      role="button"
      testID={props.testID}
      onPress={props.onPress}
      style={{ padding: 8 }}
    >
      <Text>{props.label}</Text>
    </View>
  )
}

function Group(props: { prefix: string, keyed: boolean }) {
  const order = signal(ALL)
  const focuses = signal<string[]>([])
  const idAt = (index: number) => order()[index]
  const roving = rovingFocus({
    count: () => order().length,
    id: props.keyed
      ? idAt
      : undefined,
    orientation: 'horizontal',
    wrap: false,
  })
  /** The rows' bindings, by creation index (built once, below). */
  const rows: RovingItemProps[] = []
  for (const index of [0, 1, 2] as const) {
    const binding = roving.itemProps(index)
    binding.ref(fakeRef(idAt(index), focuses, () => binding.onFocus()))
    rows.push(binding)
  }
  const removeActive = () => {
    const at = roving.active()
    if (at >= 0)
      order.update(ids => ids.filter((_, index) => index !== at))
  }

  return (
    <View class="flex-col gap-2 p-4">
      <Text>
        {`${props.prefix} active=${roving.active()} stop=${[0, 1, 2].map(index => roving.isStop(index)
          ? 1
          : 0).join('')} order=${order().join('')} focuses=${focuses().join(',') || 'none'} key=${roving.activeKey() ?? 'none'}`}
      </Text>
      <View class="flex-row flex-wrap">
        <Control testID={`${props.prefix}-move`} label="move" onPress={() => roving.move(1)} />
        <Control
          testID={`${props.prefix}-rotate`}
          label="rotate"
          onPress={() => order.update(ids => [
            ...ids.slice(1),
            ids[0],
          ])}
        />
        <Control testID={`${props.prefix}-remove`} label="remove" onPress={removeActive} />
        <Control testID={`${props.prefix}-row-1`} label="row 1 focus" onPress={() => rows[1].onFocus()} />
        <Control testID={`${props.prefix}-blur`} label="blur" onPress={() => rows[0].onBlur()} />
        <Control testID={`${props.prefix}-node-2`} label="node 2 focus" onPress={() => roving.node(2)?.focus()} />
      </View>
    </View>
  )
}

function App() {
  return (
    <View class="flex-col">
      <Group prefix="keyed" keyed />
      <Group prefix="plain" keyed={false} />
    </View>
  )
}

mount(() => <App />)
