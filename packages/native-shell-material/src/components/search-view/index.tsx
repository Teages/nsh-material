/**
 * MD3 search view: the focused-search surface of the search family — the
 * docked popup and the full-screen expansion, in the contained (embedded
 * SearchBar header) and divided (flat header + divider) styles.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {SearchView,Scrim}Tokens.kt
 *
 * The unfocused entry pill is SearchBar (../search-bar/index.tsx); this file
 * owns `md.comp.search-view` and embeds the bar for the contained header.
 *
 * The focused surface rides nsh's native modal layer through
 * `foundation/modal-surface.tsx` (the dialog family's shipped pattern): the
 * paper behind is inert and the Tab order is the modal's. The native layer
 * reports Escape/back/swipe through its onCancel; the family keeps its own
 * focus-independent Escape binding for the field-editing case (the native
 * input swallows the keydown) and its scrim press.
 *
 * A plain blur never closes the view: the submit guideline keeps the query
 * visible but unfocused, so only the back affordance, the docked scrim press
 * and Escape close it. The hub swaps layouts by window size — a host decision
 * wired to the `layout` prop (the component does not measure the window).
 */

import type { InputRef, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { TimingPairing } from '../../foundation/motion'

import type { SearchBarTokenContract, SearchBarVariant } from '../search-bar'
import type { SearchViewTokenContract } from './tokens'
import {
  announce,
  cleanup,
  computed,
  createMotion,
  effect,
  Keyboard,
  keymap,
  platform,
  Scroll,
  setAccessibilityFocus,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'
import { Input } from 'nsh/base'
import { Icon, iconData, iconName } from '../../foundation/icon'
import { ModalSurface } from '../../foundation/modal-surface'
import { enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom, typeStyleFrom } from '../../foundation/token/read'
import {
  SEARCH_BAR_TOKEN_NAME,
  SEARCH_BAR_TOKENS,
  SearchBar,

} from '../search-bar'
import {
  SEARCH_VIEW_TOKEN_NAME,
  SEARCH_VIEW_TOKENS,

} from './tokens'

export * from './tokens'

/**
 * The style axis is shared with SearchBar (SearchViewVariant); the hub's
 * two focused layouts.
 */
export type SearchViewVariant = SearchBarVariant
/** The focused-search layout (guidelines Focused search layouts). */
export type SearchViewLayout = 'fullScreen' | 'docked'

/**
 * One row of the family-owned `resultItems` contract: a labelled list row
 * with the one-Tab-stop roving focus (see SearchViewProps.resultItems).
 */
export interface SearchResultItem {
  id: string
  /** The row's visible and accessible name. */
  label: string
  /** Pressed from the row (Enter/Space on the focused row). */
  onPress?: () => void
}

export interface SearchViewProps {
  /**
   * Controlled focused-search state: false renders nothing, true the
   * expanded surface. Flip it back to false in `onOpenChange` to close.
   * Pair with an entry SearchBar's onFocusChange (the hub's
   * focused-search flow: selecting the entry point opens focused search).
   */
  open: boolean
  /**
   * Called with the next state on every close path: the back affordance,
   * the docked scrim, Escape (the family's focus-independent binding) and
   * the native modal's Escape/back/swipe attempts (ModalSurface's
   * onDismissAttempt). The view animates its own enter/exit; the caller
   * only flips `open`.
   */
  onOpenChange?: (open: boolean) => void
  /** The controlled query text. */
  query: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (e: { value: string }) => void
  /** Shown while the query is empty (the header's supporting-text rows). */
  placeholder?: string
  /**
   * Suggestions/results below the header, hosted in a `Scroll` — the app
   * supplies them, per the official expanded-search pattern (the
   * "container for search suggestions or results"; "Use the list
   * component to add content").
   */
  results?: JSX.Element
  /**
   * A family-owned result-row contract, rendered below the header in the
   * same Scroll and answering the hub's result keyboard rule
   * (search/accessibility.md "Arrows | Navigate between search result
   * items"): exactly one row is the Tab stop; Down/Up move the keyboard
   * focus (wrapping, via foundation/roving-focus) and Home/End jump to the
   * ends; Enter/Space press the focused row. A minimal labelled list row
   * (48dp target); the app keeps `results` for the full List anatomy.
   * When BOTH are given, `results` wins (the app owns the content).
   */
  resultItems?: SearchResultItem[]
  /**
   * The polite announcement when results appear or the query changes
   * (search/accessibility.md §Autosuggest: "When search suggestions and
   * results appear, the screen reader must announce the change"). Default
   * "Search results updated"; pass a count/context-specific string here and
   * change it when an async result refresh lands (a changed value re-announces
   * even when the query is unchanged).
   */
  resultsAnnouncement?: string
  /**
   * Replaces the default trailing clear affordance (the header's
   * trailing-icon slot) — the element owns its look and handlers.
   * Color it against surface-container-high yourself.
   */
  trailing?: JSX.Element
  /**
   * Called with the current query when the keyboard's return key fires.
   * The input then rests UNFOCUSED ("the input text should remain
   * visible, but not in focus") and the view stays open; collapse in here
   * (via `onOpenChange`) if wanted.
   */
  onSubmit?: (query: string) => void
  /**
   * The style axis, shared with SearchBar: "contained" (default — the
   * header is the embedded bar, stage margins held at the focused 12dp) or
   * "divided" (baseline — a flat header region on the surface + the
   * outline divider).
   */
  variant?: SearchViewVariant
  /**
   * The focused-search layout: "fullScreen" (default — fills the screen;
   * compact windows) or "docked" (a popup column with a scrim; medium and
   * expanded windows). The hub swaps by window size — the caller's call.
   */
  layout?: SearchViewLayout
  /**
   * The header input took or lost the focus, forwarded from the embedded
   * bar / composed header. Informational: a blur never closes the view
   * (the submit guideline leaves it unfocused while results stay visible).
   */
  onFocusChange?: (focused: boolean) => void
  /**
   * What screen readers call the header input; default the placeholder
   * (the bar set's labeling rule, consumed).
   */
  accessibilityLabel?: string
  testID?: string
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
}

/** The 48dp header action target — the sys a11y floor. */
const TARGET = 48

/**
 * Android gets its pressed feedback from the native ripple (see the
 * search-bar header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/** The entrance settle: an 8pt rise (the overlay fade+slide approximation). */
const SURFACE_RISE = -8

/** The docked popup budget (specs Measurements §Focused search). */
const DOCKED_WIDTH_MIN = 360
const DOCKED_WIDTH_MAX = 720
const DOCKED_HEIGHT_MIN = 240
const DOCKED_HEIGHT_MAX_FRACTION = 0.6667
/** 1dp hairline (md.comp.divider.thickness; nsh has no hairline unit). */
const DIVIDER_THICKNESS = 1

/**
 * The surface's enter: fades in while settling 8pt down from the bar that
 * spawned it — the overlay enter pairing (Emphasized Decelerate over
 * medium4/400 ms, motion.ts enterOverlayFrom — the MD3 motion duration scale
 * "Element enters screen"), the press-open projection of the recorded spring
 * pair. Keyframed on purpose: an earlier verification round hung press-open
 * mounts when springs were started inside the press batch (the routed-fix note
 * on the surface).
 */
function surfaceEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      translateY: [SURFACE_RISE, 0],
    },
  }
}

/**
 * The exit mirrors the enter — back up toward the bar and out — at the
 * overlay exit pairing (Emphasized Accelerate over short4/200 ms, §338
 * "Element exits permanently"); the unmount waits for it (seq below).
 */
function surfaceExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      translateY: [0, SURFACE_RISE],
    },
  }
}

/**
 * One 48dp header action target (the back affordance, the divided
 * style's default clear): the ink ripple on non-Android, the native
 * ripple on Android, hover/focus state layers on the element itself at
 * the content color (the bar's action machinery, consumed).
 */
function ActionTarget(props: {
  icon: IconSource
  /** md.comp.search-bar.icon.size (consumed; the view set has none). */
  iconSize: number
  color: string
  accessibilityLabel: string
  onPress?: () => void
  testID?: string
  /** Optional focus target (the view's initial focus). */
  ref?: (node: ViewRef) => void
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  // The state-layer colors, memoized in computeds: the hover/focus bind
  // getters then carry a cached value (recomputed only when the theme
  // role actually changes) instead of a fresh withAlpha allocation per
  // re-bind — a headless interrupt landed inside this bind
  // , so the mount path carries zero per-bind
  // allocations.
  const hoverBg = computed(() => withAlpha(props.color, stateLayerOpacityFrom(md, 'hover')))
  const focusBg = computed(() => withAlpha(props.color, stateLayerOpacityFrom(md, 'focus')))
  return (
    <View
      // Always a function: the compiler writes anything a ref is not (a
      // signal or a function) back into `props`, which is read-only.
      ref={node => props.ref?.(node)}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      testID={props.testID}
      {...ripple.touchProps}
      android={{
        ripple: { color: props.color, foreground: true },
      }}
      style={{
        width: TARGET,
        height: TARGET,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: TARGET / 2,
        // Clipping is the ripple host's job (./ripple header): the ink
        // covers the host's farthest-corner circle, larger than the 48dp
        // box — clip it so no oversized child ever re-enters layout.
        overflow: 'hidden',
      }}
      hoverStyle={{
        backgroundColor: hoverBg(),
      }}
      focusStyle={{
        backgroundColor: focusBg(),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(props.color)}
      <Icon name={iconName(props.icon)} icon={iconData(props.icon)} size={props.iconSize} color={props.color} />
    </View>
  )
}

/**
 * The back affordance: the focused-search close ("The back icon releases
 * focus, dismisses any suggestions or results, and returns the search bar
 * to its original state"), in the header leading-icon color.
 */
function BackAffordance(props: {
  onClose: () => void
  color: string
  iconSize: number
  testID?: string
  ref?: (node: ViewRef) => void
}) {
  return (
    <ActionTarget
      ref={node => props.ref?.(node)}
      icon="arrow-back"
      iconSize={props.iconSize}
      color={props.color}
      accessibilityLabel="Back"
      onPress={props.onClose}
      testID={props.testID}
    />
  )
}

/**
 * The DIVIDED (baseline) header: a flat region of the surface — no pill,
 * no shadow of its own — composed from the view set's header rows (the
 * pill anatomy would be wrong for the baseline panel; see the header).
 * Rendered by `dividedHeader()` inside the surface (below) so every read
 * closes over the LIVE props getters — a separate component fed from a
 * props-snapshot object would freeze the row (the routed fix).
 */

/**
 * The MD3 focused-search surface: header + results, docked or full-screen.
 * `open` is CONTROLLED — false renders nothing, true mounts the surface,
 * which animates its own entrance and stays mounted through its exit
 * (Motion below). The caller owns the state; the official collapsed→
 * expanded morph is approximated with the fade+settle (see the header).
 * Per the official pattern the APP supplies the results: `results` is
 * caller-rendered and hosted in a `Scroll` below the header.
 */
export function SearchView(props: SearchViewProps) {
  // The surface mounts when opened and STAYS mounted until its exit
  // animation finishes (SearchSurface reports back via `onExited`): the
  // unmount decision lives with the motion, so a close always animates out
  // (dialog.tsx's overlay-exit pattern).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open (web.md semantics: "Escape leaves a field,
  // closes the dialog, then goes back" — here the field is the view's
  // own); re-bound per open, removed before the next effect run / on
  // unmount (reactivity.md §cleanup). when:"always" so it fires while the
  // query input holds the focus (the default would not — the engine treats
  // every non-typing key as one the focused input may use), and while the
  // binding is active the platform consumes the key.
  const close = () => {
    Keyboard.dismiss()
    props.onOpenChange?.(false)
  }
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', close, { when: 'always' })
    cleanup(unbind)
  })

  // Branch on state in JSX, not in the body (jsx-and-components.md §Props):
  // closed the view renders nothing; `mounted` (not `open`) gates the
  // surface so the exit animation plays out before the unmount. The native
  // modal layer reports Escape/back/swipe through ModalSurface's
  // onDismissAttempt (all close paths); the family's Escape binding above
  // stays because the native layer swallows Escape while the query input is
  // editing.
  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={close}
        placement="center"
      >
        <SearchSurface {...props} onClose={close} onExited={() => mounted.set(false)} />
      </ModalSurface>
    </If>
  )
}

/**
 * Props of the mounted search surface: the view's own plus the unmount
 * report and the ONE close path. `{...props}` keeps every prop a getter,
 * so the surface follows `open` reactively (jsx-and-components.md
 * §Spreading props).
 */
type SearchSurfaceProps = SearchViewProps & {
  /**
   * SearchView's one close path (Keyboard.dismiss + onOpenChange(false));
   * the back affordance, the docked scrim, the Escape binding and the
   * native modal's attempts route through it.
   */
  onClose: () => void
  onExited: () => void
}

/**
 * The search surface: header + results as ONE face under the motion —
 * like the official expanded view (one surface; the docked popup's
 * scrim sits OUTSIDE the moving face, so only the popup settles).
 * Mounted fresh per open (SearchView's `<If>` re-creates it), so the
 * `enter` motion — which plays when `createMotion` runs, i.e. when this
 * body runs — animates every opening; a re-open that interrupts an exit
 * reverses from the held progress (specFromCurrent) from the flip effect
 * instead.
 */
function SearchSurface(props: SearchSurfaceProps) {
  // Mount-enter (dialog.tsx's overlay-exact pattern): the surface mounts fresh
  // per open, so the `enter` motion plays every opening. The keyframed overlay
  // pairing is deliberate — fab-menu-style Animated-parallel springs started
  // inside the press batch's mount blew the engine's 2s budget mid-render
  // headlessly and the whole commit was discarded.
  const md = useMaterialTheme()
  const surface = createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
  })
  /**
   * The view's own component tokens (md.comp.search-view.*), bound to the
   * nearest theme. Bound here, in the mounted surface body, because a
   * context lookup happens once; an UNREGISTERED view still resolves its
   * defaults.
   */
  const tokens = useCompTokens<SearchViewTokenContract>(
    SEARCH_VIEW_TOKEN_NAME,
    SEARCH_VIEW_TOKENS,
  )
  // The EMBEDDED bar's own rows, read one way (single source: the view set
  // carries no icon-size row and no bar height). It still resolves when the
  // app never registered the namespace.
  const barTokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )

  // Exit bookkeeping (dialog.tsx): `exiting` marks an exit in flight (a re-open then reverses from the held progress,
  // specFromCurrent); `seq` invalidates
  // stale exits — only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          surface.play(await specFromCurrent(surface, surfaceEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await surface.play(await specFromCurrent(surface, surfaceExit(exitOverlayFrom(md))))
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // Slot + layout resolution (the body runs once — resolve through
  // closures so the JSX expressions re-read them).
  const contained = () => (props.variant ?? 'contained') === 'contained'
  const docked = () => (props.layout ?? 'fullScreen') === 'docked'
  // The DIVIDED header container heights (md.comp.search-view.<layout>
  // .header.container.height); the contained header is the embedded bar.
  const headerHeight = () =>
    docked()
      ? tokens.docked.header.container.height()
      : tokens.fullScreen.header.container.height()
  const baseID = () => props.testID

  // search/accessibility.md §Initial focus: "Initial focus lands on the
  // first interactive element. This is often a leading icon button or text
  // field." The divided layout owns its Input, so the FIELD takes the
  // initial focus; the contained layout embeds SearchBar and now reaches that
  // input through `SearchBarProps.inputRef`, so the embedded FIELD takes it
  // too — the leading back affordance is the last fallback (e.g. a theme that
  // replaces the input). Both channels: the screen-reader focus and the
  // keyboard focus (the native dialog does not auto-focus); only the open
  // edge runs it.
  let backNode: ViewRef | undefined
  let fieldNode: ViewRef | undefined
  let barInput: InputRef | undefined
  effect(() => {
    if (!props.open)
      return
    const node = fieldNode ?? barInput ?? backNode
    if (node === undefined)
      return
    setAccessibilityFocus(node)
    node.focus()
  })

  // search/accessibility.md §Autosuggest: "When search suggestions and
  // results appear, the screen reader must announce the change." Results are
  // caller-rendered, so the component announces their appearance and each
  // query-driven update (a polite announcement; no focus move). A results
  // change without a query change has no signal in this API (the caller can
  // change `resultsAnnouncement`/remount with a new key if needed).
  let lastAnnouncedQuery: string | undefined
  let lastAnnouncedMessage: string | undefined
  let hadResults = false
  const hasResults = () =>
    props.results !== undefined || (props.resultItems?.length ?? 0) > 0
  effect(() => {
    if (!hasResults()) {
      hadResults = false
      return
    }
    const query = props.query
    const message = props.resultsAnnouncement ?? 'Search results updated'
    if (hadResults && query === lastAnnouncedQuery && message === lastAnnouncedMessage)
      return
    hadResults = true
    lastAnnouncedQuery = query
    lastAnnouncedMessage = message
    announce(message)
  })

  // ── The header stage ─────────────────────────────────────────────────
  // Contained: the EMBEDDED SearchBar, pinned to the view's rows (the
  // style merges after the bar's own — the documented override channel):
  // the focused 12dp stage margins (full-screen stage; the docked popup
  // spans its container width instead) and the 16dp header edge paddings.
  const barHeader = () => (
    <SearchBar
      testID={baseID()}
      variant="contained"
      value={props.query}
      onChange={props.onChange}
      placeholder={props.placeholder}
      inputRef={(node) => {
        barInput = node
      }}
      leadingIcon={(
        <BackAffordance
          ref={node => (backNode = node)}
          onClose={props.onClose}
          color={tokens.header.leadingIcon.color()}
          iconSize={barTokens.icon.size()}
          testID={baseID() != null
            ? `${baseID()}-back`
            : undefined}
        />
      )}
      trailingIcon={props.trailing}
      onSubmit={q => props.onSubmit?.(q)}
      onFocusChange={f => props.onFocusChange?.(f)}
      accessibilityLabel={props.accessibilityLabel}
      // The header spans the stage (full-screen) or the docked column,
      // which already clamps to 360–720. The standalone bar's own clamp
      // would cap a full-screen header at 720.
      constrainWidth={false}
      style={
        docked()
          ? {
              marginLeft: 0,
              marginRight: 0,
              paddingLeft: tokens.leadingSpace(),
              paddingRight: tokens.trailingSpace(),
              // md.comp.search-view.contained.docked.bar.shape = corner full;
              // the height is the bar's own container row (consumed).
              borderRadius: cornerRadiusFrom(md, tokens.contained.docked.bar.shape(), barTokens.container.height()),
            }
          : {
              marginLeft: tokens.contained.leadingMargin(),
              marginRight: tokens.contained.trailingMargin(),
              paddingLeft: tokens.leadingSpace(),
              paddingRight: tokens.trailingSpace(),
              // contained.full-screen.bar.container.height = 56dp.
              height: tokens.contained.fullScreen.bar.container.height(),
            }
      }
    />
  )

  // The family-owned result rows (the `resultItems` contract): one Tab
  // stop, the arrows moving the keyboard focus (foundation/roving-focus),
  // Enter/Space pressing the focused row. The hub's list rule
  // ("Search suggestions and results use the list component") is the
  // wrapper's list role; the full List anatomy stays the app's `results`.
  const resultRoving = rovingFocus({
    count: () => props.resultItems?.length ?? 0,
    orientation: 'vertical',
  })
  const resultRows = () => {
    const items = props.resultItems
    if (items === undefined || items.length === 0)
      return null
    return (
      <View
        role="list"
        testID={baseID() != null
          ? `${baseID()}-result-list`
          : undefined}
      >
        <Each of={items} key={item => item.id}>
          {(item, index) => {
            const rovingItem = resultRoving.itemProps(index())
            return (
              <View
                role="button"
                accessibilityLabel={item().label}
                focusable={resultRoving.isStop(index())}
                ref={rovingItem.ref}
                onFocus={() => rovingItem.onFocus()}
                onBlur={() => rovingItem.onBlur()}
                onPress={item().onPress}
                testID={baseID() != null
                  ? `${baseID()}-result-${item().id}`
                  : undefined}
                style={{
                  minHeight: 48,
                  justifyContent: 'center',
                  paddingLeft: 16,
                  paddingRight: 16,
                }}
                hoverStyle={{
                  backgroundColor: withAlpha(
                    md.sys.color.onSurface(),
                    stateLayerOpacityFrom(md, 'hover'),
                  ),
                }}
                focusStyle={{
                  backgroundColor: withAlpha(
                    md.sys.color.onSurface(),
                    stateLayerOpacityFrom(md, 'focus'),
                  ),
                }}
              >
                <Text style={[
                  typeStyleFrom(md, 'bodyLarge'),
                  {
                    color: md.sys.color.onSurface(),
                  },
                ]}
                >
                  {item().label}
                </Text>
              </View>
            )
          }}
        </Each>
      </View>
    )
  }

  // The results Scroll — the "container for search suggestions or
  // results". `results` (caller-rendered) wins when both are given.
  // CALLER OWNERSHIP: the hub says search results use the LIST component
  // (search/accessibility.md:75), and this library's List rows already rove
  // (one Tab stop, arrows walking the rows), so a `results` built from List
  // answers the result keyboard rule. A caller-rendered ARBITRARY subtree
  // stays app-owned by design — the family does not re-implement focus
  // navigation over content it did not build. `resultItems` is the
  // family-rendered alternative with the same one-stop + arrows contract.
  const resultsScroll = (fill: boolean) => !hasResults()
    ? null
    : (
        <Scroll
          testID={baseID() != null
            ? `${baseID()}-results`
            : undefined}
          // Full-screen fills the stage. Docked sizes to its rows
          // (flexShrink only) so the panel can grow past the 240dp
          // minimum up to the screen budget — flex:1 basis 0 pinned it
          // at minHeight.
          style={fill
            ? { flex: 1 }
            : { flexShrink: 1 }}
        >
          {props.results !== undefined
            ? props.results
            : resultRows()}
        </Scroll>
      )

  // The baseline divider (the divided style separates bar and results).
  const divider = () => (
    <View
      style={{
        // The search-view set publishes only divider.color; the 1dp
        // thickness is the divider module's shared row.
        height: DIVIDER_THICKNESS,
        backgroundColor: tokens.divider.color(),
        flexShrink: 0,
      }}
    />
  )

  // The DIVIDED (baseline) header — a factory over the LIVE props getters
  // (the divided row would freeze from a props snapshot; see the header
  // note above the old component site). Height and divider placement come
  // from the layout.
  const dividedHeader = () => (
    <View
      testID={baseID() != null
        ? `${baseID()}-bar`
        : undefined}
      style={{
        height: headerHeight(),
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: tokens.leadingSpace(),
        paddingRight: tokens.trailingSpace(),
      }}
    >
      <BackAffordance
        ref={node => (backNode = node)}
        onClose={props.onClose}
        color={tokens.header.leadingIcon.color()}
        iconSize={barTokens.icon.size()}
        testID={baseID() != null
          ? `${baseID()}-back`
          : undefined}
      />
      {/* icon↔label gap: the divided baseline's 16dp rows (the view set's
          leading-icon.leading-icon-label-space / label-trailing-icon-space). */}
      <View style={{
        width: tokens.leadingIcon.leadingIconLabelSpace(),
      }}
      />
      <Input
        ref={(node) => {
          fieldNode = node
        }}
        value={props.query}
        onChange={props.onChange}
        placeholder={props.placeholder}
        returnKeyType="search"
        role="search"
        accessibilityLabel={props.accessibilityLabel ?? props.placeholder}
        onFocus={() => props.onFocusChange?.(true)}
        onBlur={() => props.onFocusChange?.(false)}
        onSubmit={e => props.onSubmit?.(e.text)}
        testID={baseID() != null
          ? `${baseID()}-input`
          : undefined}
        style={[
          // header.input-text.{font,size,line-height,tracking,weight} composed
          // into the `type` aggregate.
          tokens.header.inputText.type(),
          {
            flex: 1,
            minWidth: 0,
            color: tokens.header.inputText.color(),
            placeholderColor: tokens.header.supportingText.color(),
          },
        ]}
      />
      <View style={{
        width: tokens.trailingIcon.labelTrailingIconSpace(),
      }}
      />
      {props.trailing != null
        ? (
            <View
              testID={baseID() != null
                ? `${baseID()}-trailing`
                : undefined}
              style={{
                width: TARGET,
                height: TARGET,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {props.trailing}
            </View>
          )
        : (
            <If when={props.query !== ''}>
              <ActionTarget
                icon="close"
                iconSize={barTokens.icon.size()}
                color={tokens.header.trailingIcon.color()}
                accessibilityLabel="Clear search"
                onPress={() => props.onChange?.({ value: '' })}
                testID={baseID() != null
                  ? `${baseID()}-clear`
                  : undefined}
              />
            </If>
          )}
    </View>
  )

  // ── Full-screen ──────────────────────────────────────────────────────
  const fullScreenSurface = () => (
    <View
      testID={baseID() != null
        ? `${baseID()}-surface`
        : undefined}
      class={`flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
        props.class ?? ''
      }`}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
        },
        surface.style,
        {
          backgroundColor: contained()
            ? tokens.contained.background.color()
            : tokens.container.color(),
          borderRadius: cornerRadiusFrom(md, tokens.fullScreen.container.shape(), 1),
        },
        props.style,
      ]}
    >
      {contained()
        ? barHeader()
        : dividedHeader()}
      {contained()
        ? null
        : divider()}
      {resultsScroll(true)}
    </View>
  )

  // ── Docked ───────────────────────────────────────────────────────────
  // specs.md Measurements · Focused search: the docked container is at
  // least 240dp and at most 2/3 of the screen. A percentage maxHeight
  // does not resolve against this shrink-wrapped column, so the ceiling
  // is a length from the window. The minimum yields when the window
  // itself is shorter (androidx coerceAtMost).
  const dockedMaxHeight = () =>
    Math.round(windowSize().height * DOCKED_HEIGHT_MAX_FRACTION)
  const dockedMinHeight = () =>
    Math.min(DOCKED_HEIGHT_MIN, dockedMaxHeight())
  /**
   * md.comp.search-view.container.elevation's nsh shadow channel (level3 on
   * both docked panels; the full-screen surface casts none).
   */
  const panelShadow = (): import('nsh').ViewStyle => {
    const shadow = tokens.container.elevation().boxShadow
    return shadow === null
      ? {}
      : { boxShadow: shadow }
  }
  /**
   * The floating panel: shadow and fill on the outer frame (overflow stays
   * visible so the level3 shadow is not cut), and a same-radius clip inside
   * so a result row's hover cannot paint past the 12dp corners.
   */
  const dockedFrame = (
    shape: Parameters<typeof cornerRadiusFrom>[1],
    body: JSX.Element | null,
  ) => {
    const radius = cornerRadiusFrom(md, shape, 1)
    return (
      <View
        style={{
          borderRadius: radius,
          backgroundColor: tokens.container.color(),
          ...panelShadow(),
          minHeight: dockedMinHeight(),
          maxHeight: dockedMaxHeight(),
          flexDirection: 'column',
        }}
      >
        <View
          style={{
            flexShrink: 1,
            borderRadius: radius,
            overflow: 'hidden',
            flexDirection: 'column',
          }}
        >
          {body}
        </View>
      </View>
    )
  }
  const dockedSurface = () => (
    <View
      testID={baseID() != null
        ? `${baseID()}-surface`
        : undefined}
      class={props.class}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
        },
        props.style,
      ]}
    >
      {/* The scrim covering main content (guidelines; androidx Scrim @
          0.32) — presses dismiss the popup (onDismissRequest → collapsed).
          It is a BACKDROP, not a full-screen "Close search" button: the
          back affordance is the named close control, and a focusable
          full-screen button would sit before the whole popup in the focus
          order. Hidden from AT and the Tab order (the dialog precedent);
          the pointer-only press remains. */}
      <View
        testID={baseID() != null
          ? `${baseID()}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={props.onClose}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
        }}
      />
      {/* The moving popup face: the enter motion binds here. The docked
          stage (specs Measurements — width min 360 max 720; the results'
          height min 240 / max 2/3 screen). */}
      <View
        class="pt-[env(safe-area-inset-top)]"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'center',
          // The moving stage is full-screen but only its popup children
          // should take presses; outside them the backdrop scrim must
          // receive the tap (a transparent full-screen face would otherwise
          // swallow it — the docked scrim regression).
          pointerEvents: 'box-none',
          ...surface.style,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: DOCKED_WIDTH_MAX,
            minWidth: DOCKED_WIDTH_MIN,
            flexDirection: 'column',
          }}
        >
          {contained()
            ? (
                <View style={{ flexDirection: 'column' }}>
                  {barHeader()}
                  {/* contained.docked.bar-results.gap = 2dp. */}
                  <View style={{
                    height: tokens.contained.docked.barResults.gap(),
                  }}
                  />
                  {/* contained.docked.results.shape = corner medium;
                      container.elevation = level3 on the floating panel. */}
                  {dockedFrame(
                    tokens.contained.docked.results.shape(),
                    resultsScroll(false),
                  )}
                </View>
              )
            : (
                dockedFrame(
                  tokens.docked.container.shape(),
                  <View style={{ flexDirection: 'column', flexShrink: 1 }}>
                    {dividedHeader()}
                    {divider()}
                    {resultsScroll(false)}
                  </View>,
                )
              )}
        </View>
      </View>
    </View>
  )

  return docked()
    ? dockedSurface()
    : fullScreenSurface()
}
