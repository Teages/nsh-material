/**
 * `ContainerTransform` probe: the public card → surface component with its
 * measured source/target frames, its phase history and the expanded state the
 * caller controls printed as captions. Both frames are real `onLayout`
 * measurements, so the morph's input is readable headlessly (the painted
 * frames are a platform probe's).
 *
 * Lives in `tests/fixtures/` with the other test fixtures; the library suite
 * drives it from `tests/foundation/transition.test.tsx`.
 */

import type { Bounds } from 'nsh'

import type { ContainerTransformPhase } from '../../src/index'
import { mount, signal, Text, View } from 'nsh'
import { Button, ContainerTransform } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** Consecutive duplicates collapse: one entry per phase the container entered. */
function useHistory() {
  const history = signal<string[]>([])
  const push = (entry: string) => {
    if (history()[history().length - 1] === entry)
      return
    history.update(items => [...items, entry])
  }
  return { history, push }
}

function App() {
  const expanded = signal(false)
  const phase = signal<ContainerTransformPhase>('collapsed')
  const frames = signal<{ source: Bounds, target: Bounds } | null>(null)
  const { history, push } = useHistory()

  return (
    <View class="flex-col gap-3 p-4">
      <Button
        variant="filled"
        label={expanded()
          ? 'Collapse container'
          : 'Expand container'}
        testID="ct-trigger"
        onPress={() => expanded.update(open => !open)}
      />
      <Text testID="ct-phase">{`Phase: ${phase()}`}</Text>
      <ContainerTransform
        expanded={expanded}
        testID="ct"
        style={{ height: 240 }}
        onPhase={(next) => {
          phase.set(next)
          push(next)
        }}
        onFrames={(source, target) => frames.set({ source, target })}
        source={() => (
          <View
            class="w-full flex-row items-center px-4"
            style={{ height: 96, backgroundColor: '#e0e0ff' }}
          >
            <Text>Weekend notes</Text>
          </View>
        )}
        destination={() => (
          <View class="h-full w-full p-5" style={{ backgroundColor: '#f0f0ff' }}>
            <Text>Weekend notes</Text>
            <Text>The container grows out of the card's measured frame.</Text>
          </View>
        )}
      />
      <Text testID="ct-frames">
        {frames()
          ? `Frames: source ${frames()!.source.size.width}x${frames()!.source.size.height} → target ${frames()!.target.size.width}x${frames()!.target.size.height} · phase: ${phase()}`
          : 'Frames: waiting for layout'}
      </Text>
      <Text testID="ct-sequence">{`Container sequence: ${history().join(' → ') || 'collapsed'}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
