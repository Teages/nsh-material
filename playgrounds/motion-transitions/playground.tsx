/**
 * Transitions — the playground: one transition pattern at a time, chosen by
 * the `pattern` knob, each with a trigger that plays it. The controllers are
 * the library's (`createPageTransition`, `createPresence`, `ContainerTransform`),
 * so the captions report real phases. No knob remounts: `pattern` is read in
 * JSX, and every controller outlives a pattern change.
 */

import type { JSX } from 'nsh'
import type { ContainerTransformPhase } from 'nsh-material'

import { cleanup, createMotion, signal, Text, View } from 'nsh'
import {
  Button,
  ContainerTransform,
  createPageTransition,
  createPresence,
  lateralX,
  NAVIGATION_TRANSITION_SLIDE_FRACTION,
  navigationDirection,
  navigationSharedAxis,
  SHARED_AXIS_SLIDE_FRACTION,
  sharedAxisX,
  Skeleton,
  SKELETON_CONTENT_ENTER,
  TRANSITION_FADE_THROUGH,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

const PATTERNS = [
  'container-transform',
  'forward-and-backward',
  'navigation-transitions',
  'lateral',
  'top-level',
  'enter-and-exit',
  'skeleton-loaders',
] as const

type Pattern = (typeof PATTERNS)[number]

const PATTERN_LABELS: Record<Pattern, string> = {
  'container-transform': 'Container transform',
  'forward-and-backward': 'Forward and backward',
  'navigation-transitions': 'Navigation transitions',
  'lateral': 'Lateral',
  'top-level': 'Top level (fade through)',
  'enter-and-exit': 'Enter and exit',
  'skeleton-loaders': 'Skeleton loaders',
}

const FADE_PAGES = [
  { id: 'library', title: 'Library', supporting: 'Your saved items, in one place.' },
  { id: 'settings', title: 'Settings', supporting: 'Account, privacy and appearance.' },
  { id: 'search', title: 'Search', supporting: 'Find anything across the app.' },
] as const

type FadePageId = (typeof FADE_PAGES)[number]['id']

const LATERAL_PAGES = ['Artists', 'Albums', 'Songs'] as const

const NAVIGATION_PAGES = [
  { title: 'Inbox', supporting: 'The top of the hierarchy: a list of conversations.' },
  { title: 'Thread', supporting: 'A conversation: forward enters from the trailing side, back mirrors it.' },
  { title: 'Message', supporting: 'The detail level: each step slides a fraction of the pane width with a fade.' },
] as const

function Title(props: { children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...typeStyleFrom(md, 'titleLarge'),
      color: md.sys.color.onSurface(),
    }}
    >
      {props.children}
    </Text>
  )
}

function Body(props: { children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...typeStyleFrom(md, 'bodyMedium'),
      color: md.sys.color.onSurfaceVariant(),
    }}
    >
      {props.children}
    </Text>
  )
}

function Caption(props: { children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...typeStyleFrom(md, 'labelSmall'),
      color: md.sys.color.onSurfaceVariant(),
    }}
    >
      {props.children}
    </Text>
  )
}

/** A row of placeholder lines standing in for a list. */
function Rows() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-2">
      <Each of={[0, 1]}>
        {() => (
          <View
            class="h-10 w-full"
            style={{
              borderRadius: md.sys.shape.corner.small(),
              backgroundColor: md.sys.color.surfaceContainerHighest(),
            }}
          />
        )}
      </Each>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    pattern: choice(PATTERNS, 'container-transform', { labels: PATTERN_LABELS }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()

    // Top level: fade out, swap, fade in.
    const fadeShowing = signal<FadePageId>('library')
    const fadeRequested = signal<FadePageId>('library')
    const fade = createMotion()
    let fadeGeneration = 0
    let disposed = false

    // Forward and backward: shared axis X between a list and its detail.
    const page = signal<'inbox' | 'message'>('inbox')
    const pagePaneWidth = signal(0)
    const pageOutcome = signal<'idle' | 'running' | 'completed' | 'cancelled'>('idle')
    const pageTransition = createPageTransition()

    // Navigation transitions: the androidx horizontal shared-axis preset
    // between consecutive hierarchy destinations, starting in the middle so
    // both forward and backward are immediately available.
    const navIndex = signal(1)
    const navPaneWidth = signal(0)
    const navOutcome = signal<'idle' | 'running' | 'completed' | 'cancelled'>('idle')
    const navTransition = createPageTransition()

    // Lateral: shared axis X between peers, with no fade.
    const lateralIndex = signal(0)
    const lateralPaneWidth = signal(0)
    const lateralTransition = createPageTransition()

    // Container transform: a measured card becomes a detail surface.
    const expanded = signal(false)
    const containerPhase = signal<ContainerTransformPhase>('collapsed')

    // Enter and exit: one element on its own.
    const presence = createPresence()

    // Skeleton loaders: placeholders that give way to content.
    const loading = signal(false)
    const content = createMotion({
      initial: { opacity: 0 },
    })

    cleanup(() => {
      disposed = true
      fade.stop()
      content.stop()
    })

    const cycleFade = () => {
      const index = FADE_PAGES.findIndex(candidate => candidate.id === fadeRequested())
      const next = FADE_PAGES[(index + 1) % FADE_PAGES.length].id
      fadeRequested.set(next)
      const mine = ++fadeGeneration
      void (async () => {
        const exited = await fade.play({ ...TRANSITION_FADE_THROUGH.exit })
        if (disposed || mine !== fadeGeneration || !exited.finished)
          return
        fadeShowing.set(next)
        await fade.play({ ...TRANSITION_FADE_THROUGH.enter })
      })()
      ctx.emit('onPress')
    }

    const navigate = () => {
      const direction = page() === 'inbox'
        ? 'forward'
        : 'backward'
      const target = direction === 'forward'
        ? 'message'
        : 'inbox'
      const distance = Math.max(1, pagePaneWidth() * SHARED_AXIS_SLIDE_FRACTION)
      pageOutcome.set('running')
      void pageTransition
        .go(sharedAxisX(direction, distance), direction, () => page.set(target))
        .then(done => pageOutcome.set(done
          ? 'completed'
          : 'cancelled'))
      ctx.emit('onPress')
    }

    const navigateTo = (target: number) => {
      if (target < 0 || target >= NAVIGATION_PAGES.length)
        return
      const direction = navigationDirection(navIndex(), target)
      const width = Math.max(1, navPaneWidth())
      navOutcome.set('running')
      void navTransition
        .go(navigationSharedAxis(md, { width }), direction, () => navIndex.set(target))
        .then(done => navOutcome.set(done
          ? 'completed'
          : 'cancelled'))
      ctx.emit('onPress', direction)
    }

    const navigateBackward = () => {
      navigateTo(navIndex() - 1)
    }

    const cancelNavigation = () => {
      pageTransition.stop()
      navTransition.stop()
      ctx.emit('onPress')
    }

    const nextPeer = () => {
      const next = (lateralIndex() + 1) % LATERAL_PAGES.length
      void lateralTransition.go(
        lateralX('forward', Math.max(1, lateralPaneWidth())),
        'forward',
        () => lateralIndex.set(next),
      )
      ctx.emit('onPress')
    }

    const previousPeer = () => {
      const next = (lateralIndex() + LATERAL_PAGES.length - 1) % LATERAL_PAGES.length
      void lateralTransition.go(
        lateralX('backward', Math.max(1, lateralPaneWidth())),
        'backward',
        () => lateralIndex.set(next),
      )
      ctx.emit('onPress')
    }

    const toggleContainer = () => {
      expanded.update(open => !open)
      ctx.emit('onPress')
    }

    const togglePresence = () => {
      void presence.toggle()
      ctx.emit('onPress')
    }

    const toggleLoading = () => {
      if (loading()) {
        loading.set(false)
        content.opacity.set(0)
        void content.play({ ...SKELETON_CONTENT_ENTER })
      }
      else {
        loading.set(true)
        content.opacity.set(0)
      }
      ctx.emit('onPress')
    }

    const triggerLabel = (): string => {
      switch (props.pattern) {
        case 'container-transform':
          return expanded()
            ? 'Collapse container'
            : 'Expand container'
        case 'forward-and-backward':
          return page() === 'inbox'
            ? 'Open detail'
            : 'Back'
        case 'navigation-transitions':
          return navIndex() < NAVIGATION_PAGES.length - 1
            ? 'Go forward'
            : 'At the last page'
        case 'lateral':
          return 'Next peer'
        case 'top-level':
          return 'Switch page'
        case 'enter-and-exit':
          return presence.present()
            ? 'Exit element'
            : 'Enter element'
        case 'skeleton-loaders':
          return loading()
            ? 'Finish loading'
            : 'Start loading'
      }
    }

    const play = () => {
      switch (props.pattern) {
        case 'container-transform':
          toggleContainer()
          return
        case 'forward-and-backward':
          navigate()
          return
        case 'navigation-transitions':
          navigateTo(navIndex() + 1)
          return
        case 'lateral':
          nextPeer()
          return
        case 'top-level':
          cycleFade()
          return
        case 'enter-and-exit':
          togglePresence()
          return
        case 'skeleton-loaders':
          toggleLoading()
      }
    }

    const fadePage = () => FADE_PAGES.find(candidate => candidate.id === fadeShowing()) ?? FADE_PAGES[0]

    return (
      <View class="w-full flex-col gap-3" testID={ctx.testID}>
        <View class="flex-row flex-wrap items-center gap-3">
          <Button
            variant="filled"
            label={triggerLabel()}
            disabled={props.pattern === 'navigation-transitions' && navIndex() >= NAVIGATION_PAGES.length - 1}
            onPress={play}
            testID={`${ctx.testID}-trigger`}
          />
          <If when={props.pattern === 'navigation-transitions'}>
            <Button
              variant="tonal"
              label="Go backward"
              disabled={navIndex() <= 0}
              onPress={navigateBackward}
              testID={`${ctx.testID}-back`}
            />
          </If>
          <If when={props.pattern === 'lateral'}>
            <Button
              variant="tonal"
              label="Previous peer"
              onPress={previousPeer}
              testID={`${ctx.testID}-previous`}
            />
          </If>
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {`Pattern: ${PATTERN_LABELS[props.pattern]}`}
          </Text>
        </View>

        <If when={props.pattern === 'top-level'}>
          <View class="w-full flex-col gap-2">
            <View
              class="overflow-hidden"
              style={[
                {
                  borderRadius: md.sys.shape.corner.large(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                },
                fade.style,
              ]}
              testID={`${ctx.testID}-pane`}
            >
              <View
                class="w-full flex-col gap-1 p-5"
                style={{
                  backgroundColor: md.sys.color.surfaceContainerHigh(),
                }}
              >
                <Title>{fadePage().title}</Title>
                <Body>{fadePage().supporting}</Body>
                <Caption>Fade through: exit, swap, enter.</Caption>
              </View>
            </View>
            <Caption>{`Showing: ${fadeShowing()} · requested: ${fadeRequested()}`}</Caption>
          </View>
        </If>

        <If when={props.pattern === 'forward-and-backward'}>
          <View class="w-full flex-col gap-2">
            <View
              class="overflow-hidden"
              onLayout={({ bounds }) => pagePaneWidth.set(bounds.size.width)}
              style={[
                {
                  borderRadius: md.sys.shape.corner.large(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                },
                pageTransition.style,
              ]}
              testID={`${ctx.testID}-pane`}
            >
              <View
                class="w-full flex-col gap-2 p-5"
                style={{
                  backgroundColor: md.sys.color.surfaceContainerHigh(),
                }}
              >
                <Title>{page() === 'inbox'
                  ? 'Inbox'
                  : 'Message thread'}
                </Title>
                <Body>{page() === 'inbox'
                  ? 'A list at one hierarchy level.'
                  : 'The detail page: forward enters from the right, back mirrors it.'}
                </Body>
                <Rows />
              </View>
            </View>
            <View class="flex-row flex-wrap items-center gap-3">
              <Caption>{`Direction: ${pageTransition.direction()} · phase: ${pageTransition.phase()} · outcome: ${pageOutcome()}`}</Caption>
              <Button
                variant="text"
                size="xs"
                label="Cancel"
                onPress={cancelNavigation}
                testID={`${ctx.testID}-cancel`}
              />
            </View>
          </View>
        </If>

        <If when={props.pattern === 'navigation-transitions'}>
          <View class="w-full flex-col gap-2">
            <View
              class="overflow-hidden"
              onLayout={({ bounds }) => navPaneWidth.set(bounds.size.width)}
              style={[
                {
                  borderRadius: md.sys.shape.corner.large(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                },
                navTransition.style,
              ]}
              testID={`${ctx.testID}-pane`}
            >
              <View
                class="w-full flex-col gap-2 p-5"
                style={{
                  backgroundColor: md.sys.color.surfaceContainerHigh(),
                }}
              >
                <Title>{NAVIGATION_PAGES[navIndex()].title}</Title>
                <Body>{NAVIGATION_PAGES[navIndex()].supporting}</Body>
                <Rows />
              </View>
            </View>
            <View class="flex-row flex-wrap items-center gap-3">
              <Caption>{`Direction: ${navTransition.direction()} · phase: ${navTransition.phase()} · destination: ${NAVIGATION_PAGES[navIndex()].title} (${navIndex() + 1} of ${NAVIGATION_PAGES.length}) · slide: ${Math.round(NAVIGATION_TRANSITION_SLIDE_FRACTION * 100)}% · outcome: ${navOutcome()}`}</Caption>
              <Button
                variant="text"
                size="xs"
                label="Cancel"
                onPress={cancelNavigation}
                testID={`${ctx.testID}-cancel`}
              />
            </View>
          </View>
        </If>

        <If when={props.pattern === 'lateral'}>
          <View class="w-full flex-col gap-2">
            <View
              class="overflow-hidden"
              onLayout={({ bounds }) => lateralPaneWidth.set(bounds.size.width)}
              style={[
                {
                  borderRadius: md.sys.shape.corner.large(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                },
                lateralTransition.style,
              ]}
              testID={`${ctx.testID}-pane`}
            >
              <View
                class="w-full flex-col gap-2 p-5"
                style={{
                  backgroundColor: md.sys.color.surfaceContainerHigh(),
                }}
              >
                <Title>{LATERAL_PAGES[lateralIndex()]}</Title>
                <Body>Peers at the same level slide together, without a fade.</Body>
                <Rows />
              </View>
            </View>
            <Caption>{`Direction: ${lateralTransition.direction()} · phase: ${lateralTransition.phase()}`}</Caption>
          </View>
        </If>

        <If when={props.pattern === 'container-transform'}>
          <View class="w-full flex-col gap-2">
            <ContainerTransform
              expanded={expanded}
              testID={`${ctx.testID}-container`}
              style={{ height: 220 }}
              onPhase={(next) => {
                containerPhase.set(next)
                ctx.emit('onPhase', next)
              }}
              source={() => (
                <View
                  class="h-24 w-full flex-row items-center gap-3 px-4"
                  style={{
                    borderRadius: md.sys.shape.corner.medium(),
                    backgroundColor: md.sys.color.surfaceContainerHigh(),
                  }}
                >
                  <View
                    class="h-12 w-12 rounded-full"
                    style={{
                      backgroundColor: md.sys.color.primary(),
                    }}
                  />
                  <View class="flex-col">
                    <Title>Weekend notes</Title>
                    <Caption>Expand to open</Caption>
                  </View>
                </View>
              )}
              destination={() => (
                <View
                  class="h-full w-full flex-col gap-2 p-5"
                  style={{
                    backgroundColor: md.sys.color.surfaceContainer(),
                  }}
                >
                  <Title>Weekend notes</Title>
                  <Body>The container grows out of the card and its content follows.</Body>
                  <Rows />
                </View>
              )}
            />
            <Caption>{`Phase: ${containerPhase()}`}</Caption>
          </View>
        </If>

        <If when={props.pattern === 'enter-and-exit'}>
          <View class="w-full flex-col gap-2">
            <View
              class="h-28 w-full flex-col items-center justify-center"
              style={{
                borderRadius: md.sys.shape.corner.large(),
                backgroundColor: md.sys.color.surfaceContainer(),
              }}
            >
              <If when={presence.present()}>
                <View style={presence.style} testID={`${ctx.testID}-element`}>
                  <View
                    class="px-5 py-3"
                    style={{
                      borderRadius: md.sys.shape.corner.large(),
                      backgroundColor: md.sys.color.secondaryContainer(),
                    }}
                  >
                    <Text style={{
                      ...typeStyleFrom(md, 'titleMedium'),
                      color: md.sys.color.onSecondaryContainer(),
                    }}
                    >
                      Entered element
                    </Text>
                  </View>
                </View>
              </If>
              <If when={!presence.present()}>
                <Caption>Empty slot</Caption>
              </If>
            </View>
            <Caption>{`Phase: ${presence.phase()} · present: ${presence.present()
              ? 'yes'
              : 'no'}`}
            </Caption>
          </View>
        </If>

        <If when={props.pattern === 'skeleton-loaders'}>
          <View class="w-full flex-col gap-2">
            <View
              class="w-full flex-col gap-2 p-4"
              style={{
                borderRadius: md.sys.shape.corner.large(),
                backgroundColor: md.sys.color.surfaceContainer(),
              }}
            >
              <If when={loading()}>
                <View class="w-full flex-col gap-2" testID={`${ctx.testID}-placeholders`}>
                  <Skeleton width="55%" height={20} />
                  <Skeleton width="100%" height={12} delay={60} />
                  <Skeleton width="82%" height={12} delay={120} />
                </View>
              </If>
              <If when={!loading()}>
                <View style={content.style}>
                  <View class="w-full flex-col gap-1">
                    <Title>Loaded article</Title>
                    <Body>The placeholders held the same space, so the content arrives without a shift.</Body>
                  </View>
                </View>
              </If>
            </View>
            <Caption>{`State: ${loading()
              ? 'skeleton'
              : 'content'}`}
            </Caption>
          </View>
        </If>
      </View>
    )
  },
}, { fill: true })
