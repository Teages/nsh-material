/**
 * Motion transitions — catalog entry.
 *
 * All six patterns now have real demos backed by library behavior:
 * - Top level (fade through): TRANSITION_FADE_THROUGH on one content tree.
 * - Forward and backward / Lateral: createPageTransition + sharedAxisX /
 *   lateralX, with the pane width measured by onLayout and the androidx
 *   0.2×width slide fraction (src/foundation/motion.ts §sharedAxis).
 * - Container transform: ContainerTransform measures source/target frames
 *   with onLayout and maps the target rect onto the source rect.
 * - Enter and exit: createPresence plays TRANSITION_ENTER / TRANSITION_EXIT.
 * - Skeleton loaders: Skeleton placeholder shapes (SKELETON_PULSE) swap to
 *   content after a short fade.
 *
 * Every caption below is derived from real state/geometry (phase, direction,
 * onLayout frames), not authored copy.
 */

import type { ContainerTransformPhase, PresencePhase } from '@teages/native-shell-material'
import type { Bounds } from 'nsh'

import type { Entry } from '../../model'
import {
  Button,
  ContainerTransform,

  createPageTransition,
  createPresence,
  lateralX,

  SHARED_AXIS_SLIDE_FRACTION,
  sharedAxisX,
  Skeleton,
  SKELETON_CONTENT_ENTER,
  TRANSITION_FADE_THROUGH,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { cleanup, createMotion, effect, signal, Text, View } from 'nsh'

/** The three top-level pages the fade-through demo switches between. */
const PAGES = [
  { id: 'library', title: 'Library', supporting: 'Your saved items, in one place.' },
  { id: 'settings', title: 'Settings', supporting: 'Account, privacy and appearance.' },
  { id: 'search', title: 'Search', supporting: 'Find anything across the app.' },
] as const

type PageId = (typeof PAGES)[number]['id']

/** The page after `id` in the demo's cycle. */
function nextPage(id: PageId): PageId {
  const index = PAGES.findIndex(page => page.id === id)
  return PAGES[(index + 1) % PAGES.length].id
}

/**
 * A self-contained fade through: the outgoing surface fades out, the
 * content swaps, the incoming surface fades in — one pane the whole time.
 *
 * `requested` updates on every press (the last thing the user asked for);
 * `showing` updates only after the exit, so the marker proves the sequence.
 * A generation guard makes rapid presses latest-wins: an older transition
 * that finishes its exit after a newer press cannot swap or fade in.
 */
function TopLevelDemo() {
  const md = useMaterialTheme()
  const showing = signal<PageId>('library')
  const requested = signal<PageId>('library')
  const pane = createMotion()
  let generation = 0
  let disposed = false
  cleanup(() => {
    disposed = true
    pane.stop()
  })

  const requestPage = (id: PageId) => {
    requested.set(id)
    generation += 1
    const mine = generation
    void (async () => {
      await pane.play({ ...TRANSITION_FADE_THROUGH.exit })
      if (disposed || mine !== generation)
        return
      showing.set(id)
      await pane.play({ ...TRANSITION_FADE_THROUGH.enter })
    })()
  }

  const cycle = () => requestPage(nextPage(requested()))
  const page = () => PAGES.find(item => item.id === showing()) ?? PAGES[0]

  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button variant="filled" label="Switch page" testID="demo-fade-through-trigger" onPress={cycle} />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Showing: {showing()} · Requested: {requested()}
        </Text>
      </View>
      <View
        class="overflow-hidden border"
        style={[
          {
            borderRadius: md.sys.shape.corner.large(),
            borderColor: md.sys.color.outlineVariant(),
          },
          pane.style,
        ]}
        testID="demo-fade-through-pane"
      >
        <View
          class="w-full flex-col gap-2 p-6"
          style={{
            backgroundColor: md.sys.color.primaryContainer(),
          }}
        >
          <Text
            style={{
              ...typeStyleFrom(md, 'headlineSmall'),
              color: md.sys.color.onPrimaryContainer(),
            }}
          >
            {page().title}
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onPrimaryContainer(),
          }}
          >
            {page().supporting}
          </Text>
          <Text
            class="opacity-70"
            style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onPrimaryContainer(),
            }}
          >
            Fade through — exit, swap, enter.
          </Text>
        </View>
      </View>
    </View>
  )
}

/**
 * Append-only phase history, used by every demo below so a test can observe
 * the real state sequence even though a press step settles animations.
 */
function useHistory() {
  const history = signal<string[]>([])
  const push = (entry: string) => {
    if (history()[history().length - 1] === entry)
      return
    history.update(items => [...items, entry])
  }
  return { history, push }
}

/**
 * Container transform: card → expanded surface and back. Both frames are
 * real onLayout measurements; the caption prints them.
 */
function ContainerTransformDemo() {
  const md = useMaterialTheme()
  const expanded = signal(false)
  const phase = signal<ContainerTransformPhase>('collapsed')
  const frames = signal<{ source: Bounds, target: Bounds } | null>(null)
  const { history, push } = useHistory()

  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button
          variant="filled"
          label={expanded()
            ? 'Collapse container'
            : 'Expand container'}
          testID="demo-container-transform-trigger"
          onPress={() => expanded.update(open => !open)}
        />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Phase: {phase()}
        </Text>
      </View>
      <ContainerTransform
        expanded={expanded}
        testID="demo-container-transform"
        style={{ height: 240 }}
        onPhase={(next) => {
          phase.set(next)
          push(next)
        }}
        onFrames={(source, target) => frames.set({ source, target })}
        source={() => (
          <View
            class="h-24 w-full flex-row items-center gap-3 px-4"
            style={{
              borderRadius: md.sys.shape.corner.medium(),
              backgroundColor: md.sys.color.primaryContainer(),
            }}
          >
            <View
              class="h-12 w-12 rounded-full"
              style={{
                backgroundColor: md.sys.color.primary(),
              }}
            />
            <View class="flex-col">
              <Text
                style={{
                  ...typeStyleFrom(md, 'titleMedium'),
                  color: md.sys.color.onPrimaryContainer(),
                }}
              >
                Weekend notes
              </Text>
              <Text
                class="opacity-70"
                style={{
                  ...typeStyleFrom(md, 'bodySmall'),
                  color: md.sys.color.onPrimaryContainer(),
                }}
              >
                Tap to expand
              </Text>
            </View>
          </View>
        )}
        destination={() => (
          <View
            class="h-full w-full flex-col gap-3 p-5"
            style={{
              backgroundColor: md.sys.color.surfaceContainerHigh(),
            }}
          >
            <Text style={{
              ...typeStyleFrom(md, 'headlineSmall'),
              color: md.sys.color.onSurface(),
            }}
            >
              Weekend notes
            </Text>
            <Text style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            >
              The container grows out of the card's measured frame; the content
              fades in only after it arrives.
            </Text>
            <View
              class="h-16 w-full"
              style={{
                borderRadius: md.sys.shape.corner.medium(),
                backgroundColor: md.sys.color.secondaryContainer(),
              }}
            />
            <Text style={{
              ...typeStyleFrom(md, 'labelMedium'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            >
              Close with the button above.
            </Text>
          </View>
        )}
      />
      <Text
        testID="demo-container-transform-caption"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        {frames()
          ? `Frames: source ${frames()!.source.size.width}x${frames()!.source.size.height} → target ${frames()!.target.size.width}x${frames()!.target.size.height} · phase: ${phase()}`
          : 'Frames: waiting for layout'}
      </Text>
      <Text
        testID="demo-container-transform-sequence"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Container sequence: {history().join(' → ') || 'collapsed'}
      </Text>
    </View>
  )
}

type ForwardPage = 'inbox' | 'message'

/**
 * Forward and backward: shared-axis X between a list and its detail. The
 * explicit direction mirrors the slide, so back visibly reverses.
 */
function ForwardBackwardDemo() {
  const md = useMaterialTheme()
  const page = signal<ForwardPage>('inbox')
  const paneWidth = signal(0)
  const transition = createPageTransition()
  const { history, push } = useHistory()
  const outcome = signal<'idle' | 'running' | 'completed' | 'cancelled'>('idle')
  const swaps = signal(0)
  const attempts = signal(0)
  const timers = new Set<ReturnType<typeof setTimeout>>()
  cleanup(() => {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
  })
  effect(() => push(`${transition.direction()}/${transition.phase()}`))

  const later = (fn: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      fn()
    }, ms)
    timers.add(timer)
  }

  /**
   * Run a navigation, optionally cancelling 50 ms into the exit or — via
   * the swap callback — 50 ms into the enter. `then` runs after a cancelled
   * attempt (the retry row). The outcome/swaps counters are real controller
   * results, not authored text.
   */
  const run = async (
    direction: 'forward' | 'backward',
    target: ForwardPage,
    options?: { cancelIn?: 'exit' | 'enter', then?: () => void },
  ) => {
    outcome.set('running')
    attempts.update(count => count + 1)
    if (options?.cancelIn === 'exit')
      later(() => transition.stop(), 50)
    const distance = Math.max(1, paneWidth() * SHARED_AXIS_SLIDE_FRACTION)
    const completed = await transition.go(sharedAxisX(direction, distance), direction, () => {
      page.set(target)
      swaps.update(count => count + 1)
      if (options?.cancelIn === 'enter')
        later(() => transition.stop(), 50)
    })
    outcome.set(completed ? 'completed' : 'cancelled')
    if (!completed)
      options?.then?.()
  }

  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button
          variant="filled"
          label="Open detail"
          testID="demo-forward-open"
          onPress={() => void run('forward', 'message')}
        />
        <Button
          variant="outlined"
          label="Back"
          testID="demo-forward-back"
          onPress={() => void run('backward', 'inbox')}
        />
        <Text
          testID="demo-forward-caption"
          style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          Page: {page()} · direction: {transition.direction()} · phase: {transition.phase()}
        </Text>
      </View>
      <View class="flex-row flex-wrap items-center gap-2">
        <Button
          variant="outlined"
          label="Open + cancel in exit"
          testID="demo-forward-cancel-exit"
          onPress={() => void run('forward', 'message', { cancelIn: 'exit' })}
        />
        <Button
          variant="outlined"
          label="Open + cancel in enter"
          testID="demo-forward-cancel-enter"
          onPress={() => void run('forward', 'message', { cancelIn: 'enter' })}
        />
        <Button
          variant="outlined"
          label="Cancel exit, then reopen"
          testID="demo-forward-cancel-retry"
          onPress={() =>
            void run('forward', 'message', {
              cancelIn: 'exit',
              then: () => void run('forward', 'message'),
            })}
        />
      </View>
      <Text
        testID="demo-forward-mechanics"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Forward outcome: {outcome()} · swaps: {swaps()} · attempts: {attempts()} · page:{' '}
        {page()} · phase: {transition.phase()}
      </Text>
      <View
        class="overflow-hidden border"
        onLayout={({ bounds }) => paneWidth.set(bounds.size.width)}
        style={[
          {
            borderRadius: md.sys.shape.corner.large(),
            borderColor: md.sys.color.outlineVariant(),
            backgroundColor: 'transparent',
          },
          transition.style,
        ]}
        testID="demo-forward-pane"
      >
        {page() === 'inbox'
          ? (
              <View
                class="w-full flex-col gap-2 p-5"
                style={{
                  backgroundColor: md.sys.color.surfaceContainer(),
                }}
              >
                <Text style={{
                  ...typeStyleFrom(md, 'titleLarge'),
                  color: md.sys.color.onSurface(),
                }}
                >
                  Inbox
                </Text>
                <Text style={{
                  ...typeStyleFrom(md, 'bodyMedium'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
                >
                  A list at one hierarchy level.
                </Text>
                <View
                  class="h-10 w-full"
                  style={{
                    borderRadius: md.sys.shape.corner.small(),
                    backgroundColor: md.sys.color.surfaceContainerHighest(),
                  }}
                />
                <View
                  class="h-10 w-full"
                  style={{
                    borderRadius: md.sys.shape.corner.small(),
                    backgroundColor: md.sys.color.surfaceContainerHighest(),
                  }}
                />
              </View>
            )
          : (
              <View
                class="w-full flex-col gap-2 p-5"
                style={{
                  backgroundColor: md.sys.color.primaryContainer(),
                }}
              >
                <Text
                  style={{
                    ...typeStyleFrom(md, 'titleLarge'),
                    color: md.sys.color.onPrimaryContainer(),
                  }}
                >
                  Message thread
                </Text>
                <Text
                  style={{
                    ...typeStyleFrom(md, 'bodyMedium'),
                    color: md.sys.color.onPrimaryContainer(),
                  }}
                >
                  The detail page — forward enters from the right, back mirrors it.
                </Text>
                <View
                  class="h-10 w-full"
                  style={{
                    borderRadius: md.sys.shape.corner.small(),
                    backgroundColor: md.sys.color.primary(),
                  }}
                />
                <View
                  class="h-10 w-full"
                  style={{
                    borderRadius: md.sys.shape.corner.small(),
                    backgroundColor: md.sys.color.primary(),
                  }}
                />
              </View>
            )}
      </View>
      <Text
        testID="demo-forward-sequence"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Forward sequence: {history().join(' → ')}
      </Text>
    </View>
  )
}

const LATERAL_PAGES = ['Artists', 'Albums', 'Songs'] as const

/**
 * Lateral: peer siblings slide in unison with no fade (hub
 * transition-patterns.md:158-172). Prev/next choose the direction.
 */
function LateralDemo() {
  const md = useMaterialTheme()
  const index = signal(0)
  const paneWidth = signal(0)
  const transition = createPageTransition()
  const { history, push } = useHistory()
  effect(() => push(`${transition.direction()}/${transition.phase()}`))

  const move = (step: -1 | 1) => {
    const next = (index() + step + LATERAL_PAGES.length) % LATERAL_PAGES.length
    const direction = step > 0
      ? 'forward'
      : 'backward'
    void transition.go(
      lateralX(direction, Math.max(1, paneWidth())),
      direction,
      () => index.set(next),
    )
  }

  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button variant="outlined" label="Previous" testID="demo-lateral-prev" onPress={() => move(-1)} />
        <Button variant="filled" label="Next" testID="demo-lateral-next" onPress={() => move(1)} />
        <Text
          testID="demo-lateral-caption"
          style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          Page: {LATERAL_PAGES[index()]} · direction: {transition.direction()} · phase:{' '}
          {transition.phase()}
        </Text>
      </View>
      <View
        class="overflow-hidden border"
        onLayout={({ bounds }) => paneWidth.set(bounds.size.width)}
        style={[
          {
            borderRadius: md.sys.shape.corner.large(),
            borderColor: md.sys.color.outlineVariant(),
          },
          transition.style,
        ]}
        testID="demo-lateral-pane"
      >
        <View
          class="w-full flex-col gap-2 p-5"
          style={{
            backgroundColor: md.sys.color.secondaryContainer(),
          }}
        >
          <Text
            style={{
              ...typeStyleFrom(md, 'titleLarge'),
              color: md.sys.color.onSecondaryContainer(),
            }}
          >
            {LATERAL_PAGES[index()]}
          </Text>
          <Text
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSecondaryContainer(),
            }}
          >
            Peer content at the same level — the whole group slides, with no
            fade (unlike forward/backward).
          </Text>
          <View
            class="h-10 w-full"
            style={{
              borderRadius: md.sys.shape.corner.small(),
              backgroundColor: md.sys.color.secondary(),
            }}
          />
          <View
            class="h-10 w-full"
            style={{
              borderRadius: md.sys.shape.corner.small(),
              backgroundColor: md.sys.color.secondary(),
            }}
          />
        </View>
      </View>
      <Text
        testID="demo-lateral-sequence"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Lateral sequence: {history().join(' → ')}
      </Text>
    </View>
  )
}

/**
 * Enter and exit: one element appears/disappears on its own. The element is
 * unmounted only after the exit completes.
 */
function EnterExitDemo() {
  const md = useMaterialTheme()
  const presence = createPresence()
  const { history, push } = useHistory()
  effect(() => push(presence.phase() as PresencePhase))

  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button
          variant="filled"
          label={presence.present()
            ? 'Exit element'
            : 'Enter element'}
          testID="demo-enter-exit-trigger"
          onPress={() => void presence.toggle()}
        />
        <Text
          testID="demo-enter-exit-caption"
          style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          Phase: {presence.phase()} · present: {presence.present()
            ? 'yes'
            : 'no'}
        </Text>
      </View>
      <View
        class="h-28 w-full flex-col items-center justify-center"
        style={{
          borderRadius: md.sys.shape.corner.large(),
          backgroundColor: md.sys.color.surfaceContainer(),
        }}
      >
        {presence.present()
          ? (
              <View style={presence.style} testID="demo-enter-exit-element">
                <View
                  class="px-5 py-3"
                  style={{
                    borderRadius: md.sys.shape.corner.large(),
                    backgroundColor: md.sys.color.tertiaryContainer(),
                  }}
                >
                  <Text
                    style={{
                      ...typeStyleFrom(md, 'titleMedium'),
                      color: md.sys.color.onTertiaryContainer(),
                    }}
                  >
                    Entered element
                  </Text>
                </View>
              </View>
            )
          : (
              <Text style={{
                ...typeStyleFrom(md, 'bodySmall'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                Empty slot
              </Text>
            )}
      </View>
      <Text
        testID="demo-enter-exit-sequence"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Enter/exit sequence: {history().join(' → ')}
      </Text>
    </View>
  )
}

/**
 * Skeleton loaders: placeholder shapes while "loading", swapped for content
 * after the short content fade.
 */
function SkeletonDemo() {
  const md = useMaterialTheme()
  const loading = signal(false)
  const content = createMotion({
    initial: { opacity: 0 },
  })
  const { history, push } = useHistory()
  cleanup(() => content.stop())

  const start = () => {
    loading.set(true)
    content.opacity.set(0)
    push('skeleton')
  }
  const finish = () => {
    loading.set(false)
    content.opacity.set(0)
    push('loaded')
    void content.play({ ...SKELETON_CONTENT_ENTER })
  }

  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button variant="outlined" label="Start loading" testID="demo-skeleton-start" onPress={start} />
        <Button variant="filled" label="Finish loading" testID="demo-skeleton-finish" onPress={finish} />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          State: {loading()
            ? 'skeleton'
            : 'content'}
        </Text>
      </View>
      <View
        class="w-full flex-col gap-3 p-4"
        style={{
          borderRadius: md.sys.shape.corner.large(),
          backgroundColor: md.sys.color.surfaceContainer(),
        }}
      >
        {loading()
          ? (
              <View class="w-full flex-col gap-2" testID="demo-skeleton-placeholders">
                <Skeleton width="55%" height={22} testID="demo-skeleton-row-0" delay={0} />
                <Skeleton width="100%" height={14} delay={60} />
                <Skeleton width="82%" height={14} delay={120} />
                <Skeleton width="92%" height={14} delay={180} />
              </View>
            )
          : (
              <View style={content.style} testID="demo-skeleton-content">
                <View class="w-full flex-col gap-2">
                  <Text style={{
                    ...typeStyleFrom(md, 'titleLarge'),
                    color: md.sys.color.onSurface(),
                  }}
                  >
                    Loaded article
                  </Text>
                  <Text style={{
                    ...typeStyleFrom(md, 'bodyMedium'),
                    color: md.sys.color.onSurfaceVariant(),
                  }}
                  >
                    The placeholder rows occupied the same space, so the content
                    replaces them without shifting the layout.
                  </Text>
                  <Text style={{
                    ...typeStyleFrom(md, 'bodyMedium'),
                    color: md.sys.color.onSurfaceVariant(),
                  }}
                  >
                    A short fade brings it in.
                  </Text>
                </View>
              </View>
            )}
      </View>
      <Text
        testID="demo-skeleton-sequence"
        style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Skeleton sequence: {history().join(' → ') || 'content'}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'motion-transitions',
  section: 'styles',
  group: 'Motion',
  title: 'Transitions',
  description:
    'Transition patterns connect screens and states so people keep their sense of place while they navigate.',
  spec: 'styles/motion/transitions/transition-patterns',
  examples: [
    {
      id: 'container-transform',
      title: 'Container transform',
      description: 'A container grows or shrinks between two states, keeping the content in view.',
      source: 'spec',
      Demo: ContainerTransformDemo,
    },
    {
      id: 'forward-and-backward',
      title: 'Forward and backward',
      description: 'A shared axis X slide for moving into a detail and back out of it.',
      source: 'spec',
      Demo: ForwardBackwardDemo,
    },
    {
      id: 'lateral',
      title: 'Lateral',
      description: 'A shared axis slide between siblings at the same level.',
      source: 'spec',
      Demo: LateralDemo,
    },
    {
      id: 'top-level',
      title: 'Top level (fade through)',
      description:
        'The library\'s real fade through (out → swap → in), the same transition the shell plays for top-level section navigation.',
      source: 'spec',
      Demo: TopLevelDemo,
    },
    {
      id: 'enter-and-exit',
      title: 'Enter and exit',
      description: 'An element enters or leaves the screen on its own.',
      source: 'spec',
      Demo: EnterExitDemo,
    },
    {
      id: 'skeleton-loaders',
      title: 'Skeleton loaders',
      description: 'Placeholder shapes that stand in for content while it loads.',
      source: 'spec',
      Demo: SkeletonDemo,
    },
  ],
}
