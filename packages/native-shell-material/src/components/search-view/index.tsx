/* Material 3 docked and full-screen search views.
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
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

export type SearchViewVariant = SearchBarVariant
export type SearchViewLayout = 'fullScreen' | 'docked'

export interface SearchResultItem {
  id: string
  /** The row’s visible and spoken name. */
  label: string
  /** Pressed from the row (Enter/Space on the focused row). */
  onPress?: () => void
}

export interface SearchViewProps {
  /** Controlled expansion state. Set true to open and false to start the exit. */
  open: boolean
  /** Requests close on back, scrim press, Escape, or a native modal dismissal attempt. */
  onOpenChange?: (open: boolean) => void
  /** The controlled query text. */
  query: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (e: { value: string }) => void
  /** Shown while the query is empty (the header's supporting-text rows). */
  placeholder?: string
  /** Caller-rendered suggestions or results in a scroll area. Use List for roving keyboard focus. */
  results?: JSX.Element
  /**
   * Built-in rows with one Tab stop, arrow and Home/End navigation, and
   * Enter/Space activation. Ignored when `results` is supplied.
   */
  resultItems?: SearchResultItem[]
  /**
   * Polite announcement when results appear or the query or message changes.
   * Defaults to "Search results updated".
   */
  resultsAnnouncement?: string
  /** Caller-rendered replacement for the default clear action. It owns its appearance and handlers. */
  trailing?: JSX.Element
  /** Reports the submitted query without requesting closure. */
  onSubmit?: (query: string) => void
  /** `contained` (default, embedded SearchBar) or `divided` (flat header and divider). */
  variant?: SearchViewVariant
  /** `fullScreen` (default, fills the window) or `docked` (popup with a scrim). */
  layout?: SearchViewLayout
  /** Reports when the header input gains or loses focus. Blur leaves the view open. */
  onFocusChange?: (focused: boolean) => void
  /** Spoken name of the query field. Defaults to the hinted search text. */
  accessibilityLabel?: string
  testID?: string
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
}

const TARGET = 48

// NOTE: Android already draws native press ink. Suppress the JS ink there to avoid a double ripple.
const IS_ANDROID = platform.os === 'android'

const SURFACE_RISE = -8

const DOCKED_WIDTH_MIN = 360
const DOCKED_WIDTH_MAX = 720
const DOCKED_HEIGHT_MIN = 240
const DOCKED_HEIGHT_MAX_FRACTION = 0.6667
// NOTE: The search-view set only gives a divider colour. Use Divider’s 1dp thickness because nsh has no hairline unit.
const DIVIDER_THICKNESS = 1

// NOTE: Without shared geometry from the entry bar, the view approximates expansion with a fade and short slide.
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

function ActionTarget(props: {
  icon: IconSource
  iconSize: number
  color: string
  accessibilityLabel: string
  onPress?: () => void
  testID?: string
  ref?: (node: ViewRef) => void
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  // TODO(nsh): Allocating layer colours inside bind getters can interrupt mount
  // — remove the caches when the getters can allocate without interrupting mount.
  const hoverBg = computed(() => withAlpha(props.color, stateLayerOpacityFrom(md, 'hover')))
  const focusBg = computed(() => withAlpha(props.color, stateLayerOpacityFrom(md, 'focus')))
  return (
    <View
      // TODO(nsh): A forwarded ref value can trigger a write to read-only props
      // — remove the callback guard when forwarding cannot write back to props.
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
        // NOTE: The ripple’s corner-reaching ink exceeds the target, so clip it to keep it out of layout.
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

/** Renders the docked or full-screen Material 3 search surface with a query field and results. */
export function SearchView(props: SearchViewProps) {
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // TODO(nsh): The focused query input can swallow the modal's Escape
  // — remove the always-on binding when Escape reaches onDismissAttempt during editing.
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

type SearchSurfaceProps = SearchViewProps & {
  onClose: () => void
  onExited: () => void
}

function SearchSurface(props: SearchSurfaceProps) {
  // TODO(nsh): Parallel springs can time out and discard a press-triggered mount
  // — remove the keyframed workaround when those springs can start within the mount budget.
  const md = useMaterialTheme()
  const surface = createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
  })
  const tokens = useCompTokens<SearchViewTokenContract>(
    SEARCH_VIEW_TOKEN_NAME,
    SEARCH_VIEW_TOKENS,
  )
  // NOTE: The view set has no icon size or docked bar height, so the embedded bar supplies those values.
  const barTokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )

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
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  const contained = () => (props.variant ?? 'contained') === 'contained'
  const docked = () => (props.layout ?? 'fullScreen') === 'docked'
  const headerHeight = () =>
    docked()
      ? tokens.docked.header.container.height()
      : tokens.fullScreen.header.container.height()
  const baseID = () => props.testID

  // TODO(nsh): The native dialog leaves initial focus unset. Use the query field
  // with the back button as fallback — remove when the dialog can set keyboard and AT focus on open.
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

  // NOTE: Announce result changes without moving focus. Async callers can change the message when the query stays the same.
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
      // NOTE: The standalone clamp would cap the full-screen header at 720dp. The docked column already clamps its width.
      constrainWidth={false}
      style={
        docked()
          ? {
              marginLeft: 0,
              marginRight: 0,
              paddingLeft: tokens.leadingSpace(),
              paddingRight: tokens.trailingSpace(),
              borderRadius: cornerRadiusFrom(md, tokens.contained.docked.bar.shape(), barTokens.container.height()),
            }
          : {
              marginLeft: tokens.contained.leadingMargin(),
              marginRight: tokens.contained.trailingMargin(),
              paddingLeft: tokens.leadingSpace(),
              paddingRight: tokens.trailingSpace(),
              height: tokens.contained.fullScreen.bar.container.height(),
            }
      }
    />
  )

  // NOTE: Built-in results expose list semantics on the wrapper. Caller-rendered List content owns its own keyboard stops.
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

  const resultsScroll = (fill: boolean) => !hasResults()
    ? null
    : (
        <Scroll
          testID={baseID() != null
            ? `${baseID()}-results`
            : undefined}
          // NOTE: A zero flex basis pins the docked popup at its minimum height. Let its content size the scroll area.
          style={fill
            ? { flex: 1 }
            : { flexShrink: 1 }}
        >
          {props.results !== undefined
            ? props.results
            : resultRows()}
        </Scroll>
      )

  const divider = () => (
    <View
      style={{
        height: DIVIDER_THICKNESS,
        backgroundColor: tokens.divider.color(),
        flexShrink: 0,
      }}
    />
  )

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

  // TODO(nsh): Percentage maxHeight does not resolve in the shrink-wrapped column
  // — remove the window-based calculation when nsh supports a viewport-relative ceiling here.
  const dockedMaxHeight = () =>
    Math.round(windowSize().height * DOCKED_HEIGHT_MAX_FRACTION)
  const dockedMinHeight = () =>
    Math.min(DOCKED_HEIGHT_MIN, dockedMaxHeight())
  const panelShadow = (): import('nsh').ViewStyle => {
    const shadow = tokens.container.elevation().boxShadow
    return shadow === null
      ? {}
      : { boxShadow: shadow }
  }
  // NOTE: Clipping the outer frame would cut the shadow. Clip the result rows in a separate inner frame.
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
      {/* NOTE: A focusable scrim would put a full-screen stop before the popup.
          The named back button serves keyboard and assistive technology users. */}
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
          // NOTE: The transparent stage would intercept taps meant for the backdrop. Only popup children take presses.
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
                  <View style={{
                    height: tokens.contained.docked.barResults.gap(),
                  }}
                  />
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
