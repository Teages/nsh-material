/**
 * Catalog shell — the app's adaptive chrome and its navigation state.
 *
 * ── Navigation ────────────────────────────────────────────────────────
 * One module-level `nav` signal holds `{ section, entry }`, plus a plain
 * per-section memory of the last open entry, so switching destinations
 * restores what was open there (expanded: list-detail; narrow: push/pop).
 * `openEntry` / `closeEntry` / `selectSection` are the only writers. The
 * app lands on the Components index (§2.1) and the shell resets the state
 * when the root mounts, so every app instance starts there.
 *
 * ── One content tree ──────────────────────────────────────────────────
 * Exactly one chrome mounts at a time: three mirrored `<If>`s with function
 * children, one per window size class (compact < 600, medium 600–839,
 * expanded ≥ 840, from `windowSize()`). The compact and medium chromes share
 * `NarrowChrome` (they differ only in NavigationBar vs NavigationRail), so
 * there is one implementation of the push/pop content and one of the
 * list-detail content — never both live at once, so no testID, signal or
 * animation is duplicated across hidden trees.
 *
 * Pages are keyed mounts: the content is an `<Each>` over a one-row route
 * list keyed by `section:entry`. A navigation change therefore makes a new
 * key, which mounts the new page and disposes the old one — the page's own
 * signals (demos) go with it, and the page reads plain registry data.
 *
 * ── Motion ────────────────────────────────────────────────────────────
 * Every content swap plays M3 fade through (`TRANSITION_FADE_THROUGH` from
 * the library's foundation motion module) on the pane that replaces itself: section switches
 * (top level) and push/pop (narrow) both reuse it. Shared axis X is not
 * used yet — the registry's Motion › Transitions page keeps "Forward and
 * backward" unimplemented until the library ships it, so the shell stays
 * consistent with the catalog it documents.
 *
 * ── Layers ────────────────────────────────────────────────────────────
 * Safe-area insets are applied once, on the root view. Overlays belong to
 * their demos, which mount their host at the demo root (B.5) — the shell
 * adds no second layer of its own.
 */

import type { JSX } from 'nsh'
import type { SectionId } from './model'

import {
  Icon,
  IconButton,
  NavigationBar,
  NavigationRail,
  TopAppBar,
  TRANSITION_FADE_THROUGH,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { cleanup, computed, createMotion, effect, signal, View, windowSize } from 'nsh' // `If`/`Each` are globals
import { findEntry, SECTIONS } from './registry'
import { DetailPage } from './ui/detail-page'
import { IndexPage, SectionOverview } from './ui/index-page'

/** The shell's navigation state: a destination and (optionally) its page. */
interface NavState { section: SectionId, entry: string | null }

/** A keyed page: the key is what makes a navigation change a remount. */
interface Route { key: string, section: SectionId, entry: string | null, rail: boolean }

const nav = signal<NavState>({ section: 'components', entry: null })

/** The last entry opened in each section (§5: per-section memory). */
let lastEntry: Record<SectionId, string | null> = freshMemory()

function freshMemory(): Record<SectionId, string | null> {
  return { foundations: null, styles: null, components: null }
}

/** Open an entry of the current section (both layouts). */
function openEntry(id: string) {
  const state = nav()
  lastEntry[state.section] = id
  nav.set({ section: state.section, entry: id })
}

/** Back to the current section's index (the narrow layouts' back button). */
function closeEntry() {
  const state = nav()
  lastEntry[state.section] = null
  nav.set({ section: state.section, entry: null })
}

/**
 * Switch destination: restore that section's last open entry; pressing the
 * destination already selected returns to its index.
 */
function selectSection(section: SectionId) {
  const state = nav()
  if (state.section === section) {
    if (state.entry !== null)
      closeEntry()
    return
  }
  nav.set({ section, entry: lastEntry[section] })
}

const onDestination = (id: string) => selectSection(id as SectionId)

/** The M3 window size class of the current width. */
const sizeClass = computed<'compact' | 'medium' | 'expanded'>(() => {
  const width = windowSize().width
  if (width < 600)
    return 'compact'
  if (width < 840)
    return 'medium'
  return 'expanded'
})

/** Section destinations, in the registry's display order. */
const DESTINATIONS = SECTIONS.map(section => ({
  id: section.id,
  label: section.title,
  icon: section.icon,
}))

/**
 * The narrow layouts' bar title: the open entry, else the app name (the
 * index page already shows the section title as its heading).
 */
const barTitle = computed(() => {
  const state = nav()
  if (state.entry !== null) {
    const entry = findEntry(state.entry)
    if (entry)
      return entry.title
  }
  return 'MD3 Expressive'
})

/** The narrow content's identity: any navigation change is a new page. */
function contentKey() {
  const state = nav()
  return `${state.section}:${state.entry ?? ''}`
}

/** The expanded index column's identity: only the section rebuilds it. */
const indexRoutes = computed<Route[]>(() => {
  const state = nav()
  return [
    {
      key: `index:${state.section}`,
      section: state.section,
      entry: null,
      rail: true,
    },
  ]
})

/**
 * The route a content key names (the key is `section:entry`, entry empty
 * on an index/overview page).
 */
function pageRoute(key: string, rail: boolean): Route {
  const separator = key.indexOf(':')
  return {
    key: `${rail ? 'detail' : 'page'}:${key}`,
    section: key.slice(0, separator) as SectionId,
    entry: key.slice(separator + 1) || null,
    rail,
  }
}

/** One keyed page inside a `FadeThrough` (mounted only after the exit). */
function RoutePage(props: { route: Route }) {
  const entry = props.route.entry === null
    ? undefined
    : findEntry(props.route.entry)
  if (entry)
    return <DetailPage entry={entry} />
  return props.route.rail
    ? (
        <SectionOverview section={props.route.section} onSelect={openEntry} />
      )
    : (
        <IndexPage section={props.route.section} onSelect={openEntry} />
      )
}

/**
 * Plays the full M3 fade-through on the pane it wraps: the OUTGOING page
 * fades out (`exit`), the content swaps to the last requested route, then
 * the INCOMING page fades in (`enter`). One pane the whole time — never two
 * live content trees, never a crossfade.
 *
 * `shown` is the key of the route currently mounted; it lags `props.track`
 * by the exit. `generation` implements "latest wins": a navigation that
 * arrives mid-transition supersedes the pending swap, so the pane always
 * converges on the last requested route and never stays at exit opacity.
 * Navigation back to the page already on screen during its exit restores it
 * with the enter phase instead of completing the swap.
 */
function FadeThrough(props: { track: () => string, children: (key: string) => JSX.Element }) {
  const pane = createMotion()
  const shown = signal(props.track())
  // The launch render does not fade the app in; every later change does.
  let launched = false
  // Latest-wins guard: only the newest transition may swap the content.
  let generation = 0

  effect(() => {
    let live = true
    cleanup(() => {
      live = false
    })
    const target = props.track()
    if (!launched) {
      launched = true
      shown.set(target)
      return
    }
    generation += 1
    const mine = generation

    if (target === shown()) {
      // The route returned to the page on screen (e.g. back during the
      // exit): finish its exit as an enter instead of swapping to itself.
      void pane.play({ ...TRANSITION_FADE_THROUGH.enter })
      return
    }

    void (async () => {
      await pane.play({ ...TRANSITION_FADE_THROUGH.exit })
      if (!live || mine !== generation)
        return
      // The swap is synchronous: the new keyed page mounts before the
      // enter starts, so the outgoing page is never visible at exit end.
      shown.set(target)
      await pane.play({ ...TRANSITION_FADE_THROUGH.enter })
    })()
  })

  return (
    <View class="flex-1 flex-col" style={pane.style}>
      {props.children(shown())}
    </View>
  )
}

/** Compact (bar) and medium (rail) chrome: one top bar, one content tree. */
function NarrowChrome(props: { rail: boolean }) {
  return (
    <View class="flex-1 flex-row">
      <If when={props.rail}>
        <NavigationRail
          items={DESTINATIONS}
          value={nav().section}
          onChange={onDestination}
          testID="rail"
        />
      </If>
      <View class="flex-1 flex-col">
        <TopAppBar
          title={barTitle()}
          size="small"
          leading={(
            <If when={nav().entry !== null}>
              <IconButton
                variant="standard"
                icon={<Icon name="arrow-back" size={24} />}
                onPress={closeEntry}
                testID="back"
              />
            </If>
          )}
        />
        <View class="flex-1 flex-col">
          <FadeThrough track={contentKey}>
            {(key) => {
              const route = pageRoute(key, false)
              return (
                <Each of={[route]} key={item => item.key}>
                  {item => <RoutePage route={item()} />}
                </Each>
              )
            }}
          </FadeThrough>
        </View>
        <If when={!props.rail}>
          <NavigationBar
            items={DESTINATIONS}
            value={nav().section}
            onChange={onDestination}
            testID="nav"
          />
        </If>
      </View>
    </View>
  )
}

/** Expanded chrome: rail + 360pt index column + detail column. */
function ExpandedChrome() {
  const md = useMaterialTheme()
  return (
    <View class="flex-1 flex-row">
      <NavigationRail
        items={DESTINATIONS}
        value={nav().section}
        onChange={onDestination}
        testID="rail"
      />
      <View class="flex-1 flex-row">
        <View
          class="flex-col border-r"
          style={{
            width: 360,
            flexShrink: 0,
            borderColor: md.sys.color.outlineVariant(),
          }}
          testID="index-column"
        >
          <Each of={indexRoutes()} key={route => route.key}>
            {route => (
              <IndexPage
                section={route().section}
                selected={() => nav().entry}
                onSelect={openEntry}
              />
            )}
          </Each>
        </View>
        <View class="flex-1 flex-col" testID="detail-column">
          <FadeThrough track={contentKey}>
            {(key) => {
              const route = pageRoute(key, true)
              return (
                <Each of={[route]} key={item => item.key}>
                  {item => <RoutePage route={item()} />}
                </Each>
              )
            }}
          </FadeThrough>
        </View>
      </View>
    </View>
  )
}

/** The catalog app: one adaptive chrome around one content tree. */
export function App() {
  const md = useMaterialTheme()
  // Every mount starts on the Components index (§2.1), whatever a previous
  // app instance in the same module left behind.
  nav.set({ section: 'components', entry: null })
  lastEntry = freshMemory()

  return (
    <View
      class="flex-1 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
      style={{
        backgroundColor: md.sys.color.surface(),
      }}
    >
      {/* Mirrored Ifs: a branch's chrome only builds while its size class
          holds, so exactly one content tree is ever mounted. */}
      <If when={sizeClass() === 'compact'}>{() => <NarrowChrome rail={false} />}</If>
      <If when={sizeClass() === 'medium'}>{() => <NarrowChrome rail={true} />}</If>
      <If when={sizeClass() === 'expanded'}>{() => <ExpandedChrome />}</If>
    </View>
  )
}
