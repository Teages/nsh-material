/**
 * MD3 search view for nsh, rebuilt on the token-data architecture (L1
 * component tokens ./search-view/tokens.ts + the NON-token measurements of
 * ./tokens.json → L2 ../../foundation/theme.ts → this renderer; Button and
 * the SearchBar are the reference implementations): the FOCUSED-SEARCH
 * surface of the search family — md.comp.search-view, "For baseline search
 * view and expressive search when activated". Every hub ROW (shapes, heights,
 * spacing, the header type columns, colors) is a token leaf the renderer
 * reads; ./tokens.json keeps only measurements/provenance. The unfocused
 * entry pill is SearchBar (../search-bar/index.tsx); this file owns the
 * docked / full-screen expanded layouts that search-bar.json's focusedSurface
 * block records as an ownership handoff.
 *
 * ── The hub's focused-search flow, wired ───────────────────────────────
 * "When a search entry point is selected, it opens focused search"
 * (guidelines/behavior; accessibility: "selecting the entry point opens
 * focused search"). The caller pairs an entry SearchBar with this view:
 * the bar's onFocusChange(true) → open the view; the view's close paths →
 * onOpenChange(false), which "releases focus, dismisses any suggestions
 * or results, and returns the search bar to its original state" (the
 * back-icon rule). The view also FORWARDS its own header's focus through
 * onFocusChange — but a plain blur never closes the view: "When search
 * results are queried, the input text should remain visible, but not in
 * focus" — submitting releases the focus while the results stay visible,
 * so focus loss is not a close signal (the JSON's apiMapping records the
 * ruling). Close paths: the back affordance, the docked scrim press, and
 * Escape — all through ONE close() helper (Keyboard.dismiss() first, so
 * the software keyboard never lingers over the revealed page).
 *
 * ── Header: the embedded SearchBar ─────────────────────────────────────
 * The CONTAINED (recommended, default) style's header IS the rebuilt
 * SearchBar (md.comp.search-view's stage = the bar, "remains the same
 * shape in both the unfocused and focused states"), pinned to the view's
 * rows through the documented override channel (props.style merges after
 * the component's own): the stage margins held at the focused 12dp family
 * (md.comp.search-view.contained.leading/trailing-margin — the value the
 * bar's morph lands on; pinned because the surface IS the focused state
 * and the submit-blur must not walk them back to 24) and the header's
 * 16dp edge paddings (md.comp.search-view.leading/trailing-space; specs
 * Measurements §Focused search "Leading padding 16dp"). The bar's own
 * container rows (surface-container-high pill, level3, 56dp) and slot
 * machinery (leading + trailing icons, the default clear affordance,
 * placeholder-as-label, 48dp ink-ripple targets) are CONSUMED from the
 * `comp.searchBar` token tree by reference (read one way through
 * useCompTokens) — see the JSON's `consumed` block for the citations.
 * The DIVIDED (baseline) style's header is NOT a pill — it is a flat
 * region of the surface (56dp docked / 72dp full-screen header container
 * heights, md.comp.search-view.*.header.container.height) with the
 * outline divider separating it from the results ("In the divided
 * (baseline) style, a divider separates the search bar and results") —
 * composed here from the view set's own header rows, because the pill's
 * shape/elevation rows are the wrong anatomy for the baseline panel.
 *
 * ── Layouts ────────────────────────────────────────────────────────────
 * Full-screen (default): "expands to fill the screen", "Default for
 * compact window sizes" — one corner-none surface; contained fills it
 * with surface-container-low (md.comp.search-view.contained.background)
 * behind the high bar pill; divided fills surface-container-high
 * (container.color) with the 72dp header + divider. Docked: "opens a list
 * below the search bar, with a scrim covering main content", "Best for
 * medium and expanded windows" — a top-anchored popup column (width
 * 360–720dp, results min 240dp / max 2/3 of screen height) over a
 * scrim @ 32% (hub-silent numerically; androidx dockedDropdownScrimColor
 * = Scrim @ 0.32 — the JSON's androidxDelta); contained splits the popup
 * into the bar pill + 2dp gap + corner-medium dropdown, divided keeps ONE
 * corner-extra-large panel (docked.container.shape) with the divider.
 * The hub swaps layouts by window size — a HOST decision wired to the
 * `layout` prop (the component does not measure the window).
 *
 * ── Motion ─────────────────────────────────────────────────────────────
 * The hub search-view set carries NO motion rows, so the show/hide
 * follows the library's overlay precedent (the JSON's motion block): the
 * surface enters with the overlay pairing's fade plus an 8pt settle from
 * the bar that spawned it (Emphasized Decelerate over medium4/400 ms —
 * an approximation of the official collapsed→expanded container
 * transform: nsh motions animate one view's opacity/transform only, no
 * shared-element morph) and exits to the mirror image (Emphasized
 * Accelerate over short4/200 ms); the unmount waits for the exit
 * (dialog.tsx's mounted/exiting/seq discipline: only the latest exit may
 * report the unmount; a re-open replays the entrance). ROUTED FIX
 * (verification round): the spring-based entrance (the fab-menu pairing) started
 * inside the press batch hung every press-open mount headlessly — the keyframed overlay pairing is the
 * press-open projection with the green record; the FastEffects/
 * FastSpatial springs stay RECORDED in the JSON (the bar stage keeps its
 * own spring rows). Reduced motion applies natively (animation.md).
 *
 * ── Known gaps (JSON notExposed.keyboardFocusOnOpen) ───────────────────
 * androidx focuses the input "on the first expansion" (FocusRequester) —
 * the embedded SearchBar exposes no autoFocus/input-ref escape (its file
 * owns the input component), so opening does not focus the header input; the
 * user's first tap does. Escalated for a SearchBar API follow-up.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every md.sys.color/signal read lives in a
 * JSX expression or a closure the expression calls, so theme switches and
 * open/close flips re-resolve.
 */

import type { JSX } from 'nsh'
import type { IconName } from '../../foundation/icon'
import type { SearchBarTokenContract, SearchBarVariant } from '../search-bar'

import type { SearchViewTokenContract } from './tokens'
import {
  cleanup,
  computed,
  createMotion,
  effect,
  Keyboard,
  keymap,
  platform,
  Scroll,
  signal,
  View,
} from 'nsh'
import { Input } from 'nsh/base'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { ENTER_OVERLAY, EXIT_OVERLAY } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { cornerRadius, stateLayerOpacityFrom, withAlpha } from '../../foundation/theme'
import {
  SEARCH_BAR_TOKEN_NAME,
  SEARCH_BAR_TOKENS,
  SearchBar,

} from '../search-bar'
import searchBarData from '../search-bar/tokens.json'
import {
  SEARCH_VIEW_TOKEN_NAME,
  SEARCH_VIEW_TOKENS,

} from './tokens'
import searchData from './tokens.json'

export * from './tokens'

/**
 * The style axis is shared with SearchBar (SearchViewVariant); the hub's
 * two focused layouts.
 */
export type SearchViewVariant = SearchBarVariant
/** The focused-search layout (guidelines Focused search layouts). */
export type SearchViewLayout = 'fullScreen' | 'docked'

export interface SearchViewProps {
  /**
   * Controlled focused-search state: false renders nothing, true the
   * expanded surface. Flip it back to false in `onOpenChange` to close.
   * Pair with an entry SearchBar's onFocusChange (the hub's
   * focused-search flow: selecting the entry point opens focused search).
   */
  open: boolean
  /**
   * Called with the next state on every close path (back affordance,
   * docked scrim, Escape). The view animates its own enter/exit; the
   * caller only flips `open`.
   */
  onOpenChange?: (open: boolean) => void
  /** The controlled query text. */
  query: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (next: string) => void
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

/**
 * Typed views over the remaining JSON data (JSON values arrive widened to
 * string; the casts document the schema, which is ours and reviewed by
 * tests). Everything here is a NON-token row: the docked size budget, the
 * borrowed divider thickness, the a11y action target and the overlay motion
 * projection. All component rows live in ./tokens.ts.
 */
interface SearchViewTokenData {
  docked: {
    widthMin: number
    widthMax: number
    heightMin: number
    heightMaxFraction: number
  }
  divider: { thickness: number }
  motion: { enter: { rise: number } }
}

const DATA = searchData as unknown as SearchViewTokenData

/**
 * The 48dp header action target — the sys a11y floor, read from the
 * SEARCH-BAR owner (search-bar.json `baseline.actionTarget`, cited not
 * duplicated).
 */
const BAR = searchBarData as unknown as { baseline: { actionTarget: { size: number } } }
const TARGET = BAR.baseline.actionTarget.size

/**
 * Android gets its pressed feedback from the native ripple (see the
 * search-bar header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The entrance settle: an 8pt rise (the JSON's motion.enter.rise — the
 * overlay fade+slide approximation, see the header).
 */
const SURFACE_RISE = DATA.motion.enter.rise

/**
 * The surface's enter: fades in while settling 8pt down from the bar that
 * spawned it — the overlay enter pairing (Emphasized Decelerate over
 * medium4/400 ms, motion.ts ENTER_OVERLAY — the MD3 motion duration scale
 * "Element enters screen"), the press-open projection of the recorded
 * spring pair (the JSON's motion block). Keyframed on purpose: an
 * earlier verification round hung press-open mounts when springs were started
 * inside the press batch (the routed-fix note on the surface).
 */
const SURFACE_ENTER: import('nsh').MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: {
    opacity: [0, 1],
    translateY: [SURFACE_RISE, 0],
  },
}

/**
 * The exit mirrors the enter — back up toward the bar and out — at the
 * overlay exit pairing (Emphasized Accelerate over short4/200 ms, §338
 * "Element exits permanently"); the unmount waits for it (seq below).
 */
const SURFACE_EXIT: import('nsh').MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: {
    opacity: [1, 0],
    translateY: [0, SURFACE_RISE],
  },
}

/**
 * One 48dp header action target (the back affordance, the divided
 * style's default clear): the ink ripple on non-Android, the native
 * ripple on Android, hover/focus state layers on the element itself at
 * the content color (the bar's action machinery, consumed).
 */
function ActionTarget(props: {
  icon: IconName
  /** md.comp.search-bar.icon.size (consumed; the view set has none). */
  iconSize: number
  color: string
  accessibilityLabel: string
  onPress?: () => void
  testID?: string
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
      <Icon name={props.icon} size={props.iconSize} color={props.color} />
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
}) {
  return (
    <ActionTarget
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
  // surface so the exit animation plays out before the unmount.
  return (
    <If when={mounted()}>
      <SearchSurface {...props} onClose={close} onExited={() => mounted.set(false)} />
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
   * the back affordance, the docked scrim and Escape route through it.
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
 * replays it from the flip effect instead.
 */
function SearchSurface(props: SearchSurfaceProps) {
  // Mount-enter (dialog.tsx's overlay-exact pattern — the press-open mount
  // machinery with a green headless record; see the motion block in
  // ./tokens.json for the routed-fix note): the surface mounts
  // fresh per open, so the `enter` motion plays every opening. THE
  // ROUTED-FIX NOTE (10× press-open hangs): the previous
  // build started fab-menu-style Animated-parallel SPRINGS inside the
  // press batch's mount; headlessly the mount render pass blew the
  // engine's 2s budget mid-render and the whole
  // commit was discarded. The keyframed overlay pairing (durations, not
  // spring frame-pumps) is the proven press-open projection.
  const surface = createMotion({ enter: SURFACE_ENTER })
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
  // carries no icon-size row and no bar height; `consumed.*` in
  // ./tokens.json cites them). It still resolves when the app never
  // registered the namespace.
  const barTokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )

  // Exit bookkeeping (dialog.tsx): `exiting` marks an exit in flight (a
  // re-open then replays the entrance, interrupting it); `seq` invalidates
  // stale exits — only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void surface.play(SURFACE_ENTER)
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await surface.play(SURFACE_EXIT)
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
      leadingIcon={(
        <BackAffordance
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
      style={
        docked()
          ? {
              marginLeft: 0,
              marginRight: 0,
              paddingLeft: tokens.leadingSpace(),
              paddingRight: tokens.trailingSpace(),
              // md.comp.search-view.contained.docked.bar.shape = corner full;
              // the height is the bar's own container row (consumed).
              borderRadius: cornerRadius(tokens.contained.docked.bar.shape(), barTokens.container.height()),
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

  // The results Scroll — the "container for search suggestions or
  // results" (the app supplies the content; "Use the list component").
  const resultsScroll = () => (
    <Scroll
      testID={baseID() != null
        ? `${baseID()}-results`
        : undefined}
      style={{ flex: 1 }}
    >
      {props.results}
    </Scroll>
  )

  // The baseline divider (the divided style separates bar and results).
  const divider = () => (
    <View
      style={{
        // thickness is the borrowed divider row (the search-view set
        // publishes only divider.color).
        height: DATA.divider.thickness,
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
      role="search"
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
        value={props.query}
        onChange={props.onChange}
        placeholder={props.placeholder}
        returnKeyType="search"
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
                onPress={() => props.onChange?.('')}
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
      class={`absolute inset-0 z-50 flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
        props.class ?? ''
      }`}
      style={[
        surface.style,
        {
          backgroundColor: contained()
            ? tokens.contained.background.color()
            : tokens.container.color(),
          borderRadius: cornerRadius(tokens.fullScreen.container.shape(), 1),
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
      {resultsScroll()}
    </View>
  )

  // ── Docked ───────────────────────────────────────────────────────────
  // The popup's height budget: the results min 240dp / max 2/3 of the
  // screen height (specs Measurements — percentage form, the engine's
  // LengthValue).
  const popupHeight = (): import('nsh').ViewStyle => ({
    minHeight: DATA.docked.heightMin,
    maxHeight: `${Math.round(DATA.docked.heightMaxFraction * 10000) / 100}%` as `${number}%`,
  })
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
  const dockedSurface = () => (
    <View
      testID={baseID() != null
        ? `${baseID()}-surface`
        : undefined}
      class={`absolute inset-0 z-50 ${props.class ?? ''}`}
      style={props.style}
    >
      {/* The scrim covering main content (guidelines; androidx Scrim @
          0.32) — presses dismiss the popup (onDismissRequest → collapsed). */}
      <View
        role="button"
        accessibilityLabel="Close search"
        onPress={props.onClose}
        testID={baseID() != null
          ? `${baseID()}-scrim`
          : undefined}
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
          flexDirection: 'column',
          alignItems: 'center',
          ...surface.style,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: DATA.docked.widthMax,
            minWidth: DATA.docked.widthMin,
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
                  <View
                    style={{
                      // contained.docked.results.shape = corner medium;
                      // container.elevation = level3 on the floating panel.
                      borderRadius: cornerRadius(tokens.contained.docked.results.shape(), 1),
                      backgroundColor: tokens.container.color(),
                      ...panelShadow(),
                      ...popupHeight(),
                      flexDirection: 'column',
                    }}
                  >
                    {resultsScroll()}
                  </View>
                </View>
              )
            : (
                <View
                  style={{
                    // docked.container.shape = corner extra-large (baseline panel);
                    // the docked panel carries container.elevation (level3).
                    borderRadius: cornerRadius(tokens.docked.container.shape(), 1),
                    backgroundColor: tokens.container.color(),
                    ...panelShadow(),
                    ...popupHeight(),
                    flexDirection: 'column',
                  }}
                >
                  {dividedHeader()}
                  {divider()}
                  {resultsScroll()}
                </View>
              )}
        </View>
      </View>
    </View>
  )

  return docked()
    ? dockedSurface()
    : fullScreenSurface()
}
