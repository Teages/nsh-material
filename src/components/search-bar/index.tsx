/**
 * MD3 search bar for nsh, rebuilt on the token-data architecture (L1
 * component tokens ./search-bar/tokens.ts + the NON-token measurements of
 * ./tokens.json → L2 ../../foundation/theme.ts → this renderer) — the
 * unfocused bar of the M3 "search" family (md.comp.search-bar, "For
 * baseline search bar and expressive search"); the focused docked /
 * full-screen surfaces belong to SearchView (../search-view/index.tsx) and the
 * related md.comp.search-view rows are owned there (the JSON's
 * focusedSurface keeps the recorded configuration axes).
 *
 * ── Where every value comes from ─────────────────────────
 * - Container: 56dp corner-full pill (radius pinned to 28) on
 *   surface-container-high at M3 level 3 (the dual key+ambient shadow) —
 *   the hub's ONE container.elevation row for the enabled bar, so the
 *   elevated state IS level3; androidx ContainerElevation agrees).
 * - Styles: contained (default, the recommended expressive style) and
 *   divided (baseline: "Doesn't have the latest visual style, motion, or
 *   flexibility") — both share the Common-token container; they differ in
 *   the spacing rows (4dp-from-target vs 16dp baseline), the outer
 *   margins and the motion. Every geometry/shape/type/state row is a
 *   COMPONENT TOKEN (md.comp.searchBar.* in ./tokens.ts): the renderer reads
 *   `tokens.container.{height,shape,elevation}`, the spacing rows, the icon
 *   size, the avatar geometry, the body-large type rows and the fast-spatial
 *   spring. ./tokens.json keeps only provenance, the guidelines margin pair,
 *   the a11y action target and the behavior/legacy notes.
 * - The Expressive focus morph: the contained bar's margins shrink
 *   24dp → 12dp when the input takes focus ("The search bar grows wider
 *   when focused", overview; guidelines Anatomy pins the two margin
 *   values; the numeric 12dp rows live in md.comp.search-view.contained.*)
 *   and spring back on blur. Container shape/color/elevation NEVER change
 *   ("remains the same shape in both the unfocused and focused states").
 * - Colors: COMPONENT TOKENS (md.comp.search-bar.*) in
 *   ./search-bar/tokens.ts — leading icon on-surface (prior-build delta — the
 *   pre-rebuild build drew on-surface-variant; hub + androidx pin
 *   on-surface), trailing icon + supporting text (the placeholder hint)
 *   on-surface-variant, input text on-surface, all at body-large. The
 *   bar's hover state layer is on-surface at the 8% hover opacity,
 *   pre-composited into the background (flat blend — no overlay children,
 *   CONVENTIONS L3).
 * - Focus INDICATOR (secondary): transcribed, NOT applied — the sys
 *   thickness/offset values are absent from both snapshots (sys.json
 *   state.focusIndicator); the platform input carries the focus
 *   expression. Escalated for the sys-values wave.
 *
 * ── Press semantics (single-ripple strategy) ───────────────────────────
 * The BAR itself is not a press target — it hosts the platform Input
 * directly (the collapsed-bar press-to-expand belongs to the SearchView
 * flow), so the pressed state rows apply to the bar's interactive
 * CHILDREN: the trailing icon button / default clear affordance, which
 * render as 48dp action targets with the ink ripple on non-Android and
 * the native android.ripple on Android, hover/focus state layers on the
 * element itself (state-layer rule: the layer uses the content color —
 * the trailing icon's on-surface-variant), per Button's wiring. CLEAR
 * KEEPS INPUT FOCUS: hub + androidx are
 * silent (the guidelines define the affordance as a focused-state
 * element; androidx ships no built-in clear — a caller slot), ruled by
 * affordance placement + text-field clear precedents; the handler
 * re-focuses the input imperatively after reporting onChange("") (the
 * JSON's behavior.clearKeepsFocus).
 *
 * ── Slots ──────────────────────────────────────────────────────────────
 * Leading: default the non-functional `search` icon (guidelines: "either
 * a navigational icon button, such as a menu or arrow, or a
 * non-functional search icon"); `null` removes it. Trailing: default the
 * clear affordance while the query is non-empty (accessibility use case
 * "Clear the input text"); an explicit icon replaces it (one or two
 * trailing icons is the guideline cap — compose a pair inside the slot
 * element); `null` removes every trailing action. Avatar: a 30dp round
 * stage inside a 48dp target ("Combine an avatar with up to one other
 * trailing icon button"). Icon names are rendered at the token size and
 * color; elements are the escape hatch and own their look.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every md.sys.color/signal read lives in a
 * JSX expression or a closure the expression calls, so theme switches and
 * focus flips re-resolve.
 */

import type { JSX, YNode } from 'nsh'
import type { IconName } from '../../foundation/icon'
import type { SearchBarTokenContract } from './tokens'

import { effect, LayoutAnimation, platform, signal, View } from 'nsh'
import { Input } from 'nsh/base'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import {
  blend,
  cornerRadius,
  springTransition,
  stateLayerOpacityFrom,
  withAlpha,
} from '../../foundation/theme'
import {
  SEARCH_BAR_TOKEN_NAME,
  SEARCH_BAR_TOKENS,
  searchBarFocusIndicator,
  searchBarPlaceholderColor,

} from './tokens'
import searchBarData from './tokens.json'

export * from './tokens'

export type SearchBarVariant = 'contained' | 'divided'
/**
 * An icon slot: a name from ./icon (sized + colored by the component) or
 * a caller-built element (caller owns size, color and handlers). `null`
 * removes the slot (leading: no icon; trailing: no actions at all).
 */
export type SearchBarIcon = IconName | JSX.Element | null

export interface SearchBarProps {
  /** The controlled query text. */
  value: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (next: string) => void
  /**
   * The hinted search text — the set's supporting-text rows
   * (on-surface-variant, body-large); doubles as the accessibility label
   * per the hub ("The hinted search text should be used as the
   * accessibility label describing the search bar").
   */
  placeholder?: string
  /**
   * The style axis: "contained" (default — the recommended expressive
   * style: 24↔12dp margin morph on focus, 4dp-from-target spacing, spring
   * motion) or "divided" (baseline 16dp spacing, no margins/motion).
   */
  variant?: SearchBarVariant
  /**
   * Leading icon; default the non-functional "search" icon, `null` for
   * none. A name renders at 24dp in on-surface; an element owns itself.
   */
  leadingIcon?: SearchBarIcon
  /**
   * Trailing icon; default the clear affordance while the query is
   * non-empty, `null` for no trailing actions. A name renders at 24dp in
   * on-surface-variant and reports presses to `onTrailingIconPress`; an
   * element owns its press handling (and its accessibility label).
   */
  trailingIcon?: SearchBarIcon
  /** Press report for a NAMED trailingIcon (elements handle their own). */
  onTrailingIconPress?: () => void
  /**
   * The optional avatar: a 30dp round stage (corner full) inside a 48dp
   * target — an image, initials, any element; it owns its look.
   */
  avatar?: JSX.Element
  /** The return key ("search") submits the query. */
  onSubmit?: (query: string) => void
  /**
   * The input took or lost the focus (the focused-search trigger — the
   * caller opens its suggestions/results surface here; it also drives the
   * contained style's margin morph internally).
   */
  onFocusChange?: (focused: boolean) => void
  /**
   * What screen readers call the bar's input; default the placeholder
   * (the hinted search text, per the hub labeling rule).
   */
  accessibilityLabel?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/**
 * Typed view over the remaining JSON data (JSON values arrive widened to
 * string; the cast documents the schema, which is ours and reviewed by
 * tests). Everything here is a NON-token row: the guidelines' focused
 * margin (owned numerically by the search-view set) and the a11y action
 * target. All component rows live in ./tokens.ts.
 */
interface SearchBarTokenData {
  focus: {
    marginMorph: { unfocused: number, focused: number, source: string, status: string }
  }
  baseline: {
    actionTarget: { size: number, source: string }
  }
}

const DATA = searchBarData as unknown as SearchBarTokenData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The focus margin-morph LayoutAnimation projection: margins are layout —
 * AnimatedValue cannot bind them and style transitions do not apply — so the
 * token's fast-spatial spring row is projected onto ONE config (damping
 * fraction + the ±2% settle duration from `springTransition`) that serves
 * both directions. Built per focus flip inside the effect, because the spring
 * row resolves in the reading theme; the JSON's motion note records the
 * projection itself.
 */
function morphLayoutSpring(spec: import('../../foundation/theme').SpringSpec): import('nsh').LayoutAnimationConfig {
  const projected = springTransition(spec)
  return {
    duration: Number(projected.transitionDuration),
    update: { type: 'spring', springDamping: spec.damping },
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched; null/undefined → nothing).
 */
function renderIconSlot(
  spec: SearchBarIcon,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === null || spec === undefined)
    return null
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
    : spec
}

/**
 * One 48dp trailing action target (the clear affordance or a named
 * trailing icon): the ink ripple on non-Android, the native ripple on
 * Android, hover/focus state layers on the element itself — the pressed
 * state-layer rows apply to the bar's interactive children (see the
 * header). The layer color follows the content-color rule (the trailing
 * icon's on-surface-variant; the JSON's pressed.applied).
 */
function TrailingAction(props: {
  icon: Exclude<SearchBarIcon, null>
  /** md.comp.search-bar.icon.size. */
  iconSize: number
  target: number
  /**
   * The action content color (the trailing-icon token leaf) — a getter so
   * the state layers follow theme/override changes.
   */
  color: () => string
  /** md.comp.search-bar.hover.state-layer.opacity (sys hover rate). */
  hoverOpacity: number
  /** md.comp.search-bar.pressed.state-layer.opacity (sys pressed rate). */
  pressedOpacity: number
  accessibilityLabel: string
  onPress?: () => void
  testID?: string
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const layer = props.color
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      testID={props.testID}
      {...ripple.touchProps}
      android={{
        ripple: {
          color: layer(),
          foreground: true,
        },
      }}
      style={{
        width: props.target,
        height: props.target,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: props.target / 2,
      }}
      // The state-layer rule: the layer takes the action's CONTENT color
      // (on-surface-variant) at the bar set's own opacity rows.
      activeStyle={{
        backgroundColor: withAlpha(layer(), props.pressedOpacity),
      }}
      hoverStyle={{
        backgroundColor: withAlpha(layer(), props.hoverOpacity),
      }}
      focusStyle={{
        backgroundColor: withAlpha(layer(), stateLayerOpacityFrom(md, 'focus')),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(layer())}
      {renderIconSlot(props.icon, props.iconSize, layer())}
    </View>
  )
}

/**
 * The MD3 search bar: the unfocused query pill of the search family (see
 * the header). Hosts the platform input directly — the bar takes no
 * presses itself; its trailing actions ripple.
 */
export function SearchBar(props: SearchBarProps) {
  /**
   * The bar's own component tokens (md.comp.search-bar.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED bar still resolves its defaults.
   */
  const tokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )
  const variant = props.variant ?? 'contained'
  const contained = variant === 'contained'
  // The contained style's focus response: the 24↔12dp margin morph (the
  // divided baseline animates nothing).
  const focused = signal(false)
  // Whether the pointer rests on the bar (the framework's hover edges — the
  // same signal the bar's own `hoverStyle` layer rides): the PLACEHOLDER takes
  // `hover.supportingText.color` while it does (see the placeholder read).
  const hovered = signal(false)
  // The clear affordance's re-focus target (imperative node, the
  // time-picker/search-view ref precedent).
  let input: YNode | null = null
  let prevFocused = false
  effect(() => {
    const now = focused()
    if (now === prevFocused)
      return
    prevFocused = now
    // md.comp.search-bar.contained.motion.spring = the sys fast-spatial row.
    if (contained)
      LayoutAnimation.configureNext(morphLayoutSpring(tokens.contained.motion.spring()))
  })

  // Slot resolution (undefined = the spec default, null = removed).
  const leading = () => (props.leadingIcon === undefined
    ? 'search'
    : props.leadingIcon)
  const clearActive = () => props.trailingIcon === undefined && props.value !== ''
  // Whether each side carries action slots (the contained 4/16 padding
  // split): the trailing side reserves its target whenever ANY trailing
  // action can exist (the clear pops inside it mid-typing, so the
  // padding must not flip under the user's hands); only a bar with every
  // trailing action removed (trailingIcon = null, no avatar) drops to the
  // no-actions rows.
  const hasLeading = () => leading() !== null
  const hasTrailing = () => props.trailingIcon !== null || props.avatar !== undefined

  // Geometry: every value is a token row (the getters keep the reads in the
  // JSX expressions so theme overrides re-resolve).
  const barHeight = () => tokens.container.height()
  // corner full at the container height = the 28dp pill radius (an exact
  // number keeps color transitions step-free).
  const barRadius = () => cornerRadius(tokens.container.shape(), tokens.container.height())
  // Spacing: contained = 4dp from the 48dp targets on slot sides, the
  // 16dp no-actions rows otherwise; divided = the flat 16dp baseline.
  const actionTarget = () =>
    contained
      ? tokens.contained.avatar.targetSize()
      : DATA.baseline.actionTarget.size
  const slotLeadingSpace = () =>
    contained
      ? tokens.contained.leadingSpace()
      : tokens.leadingSpace()
  const bareLeadingSpace = () =>
    contained
      ? tokens.contained.noActions.leadingSpace()
      : tokens.leadingSpace()
  // The container's own trailing edge padding; the trailing-actions group's
  // trailing-space row duplicates this edge (recorded in ./tokens.json).
  const slotTrailingSpace = () =>
    contained
      ? tokens.contained.trailingSpace()
      : tokens.trailingSpace()
  const bareTrailingSpace = () =>
    contained
      ? tokens.contained.noActions.trailingSpace()
      : tokens.trailingSpace()
  // Icon↔label gaps: contained.icon-label.gap on the leading side, the
  // trailing-actions leading-space on the trailing side; the baseline's 16dp
  // rows apply only where the corresponding slot exists (they measure to the
  // icon, and a removed slot measures 0).
  const iconLabelGap = () =>
    contained
      ? tokens.contained.iconLabel.gap()
      : hasLeading()
        ? tokens.leadingIcon.leadingIconLabelSpace()
        : 0
  const labelTrailingGap = () =>
    contained
      ? tokens.contained.trailingActions.leadingSpace()
      : props.trailingIcon !== null
        ? tokens.trailingIcon.labelTrailingIconSpace()
        : 0
  // The gap between two trailing actions (contained.trailing-actions.gap).
  const trailingActionsGap = () => (contained
    ? tokens.contained.trailingActions.gap()
    : 0)

  // Margins: the contained morph (24 unfocused ↔ 12 focused); divided 0. The
  // focused value is the search-view set's row — see ./tokens.json.
  const margin = () =>
    contained
      ? focused()
        ? DATA.focus.marginMorph.focused
        : tokens.contained.leadingMargin()
      : 0

  return (
    <View
      role="search"
      testID={props.testID}
      class={props.class}
      style={[
        {
          height: barHeight(),
          borderRadius: barRadius(),
          backgroundColor: tokens.container.color(),
          marginLeft: margin(),
          marginRight: margin(),
          // md.comp.search-bar.container.elevation = level3.
          ...(tokens.container.elevation().boxShadow === null
            ? {}
            : { boxShadow: tokens.container.elevation().boxShadow }),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: hasLeading()
            ? slotLeadingSpace()
            : bareLeadingSpace(),
          paddingRight: hasTrailing()
            ? slotTrailingSpace()
            : bareTrailingSpace(),
          // md.comp.search-bar.focus.indicator.* — an OUTLINE ring once a
          // theme assigns the two unpublished sys rows (null → no ring).
          ...(focused()
            ? searchBarFocusIndicator(tokens)
            : {}),
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: blend(
          tokens.container.color(),
          tokens.hover.stateLayer.color(),
          tokens.hover.stateLayer.opacity(),
        ),
      }}
      // The hover EDGES (not the style) also re-color the placeholder: a live
      // input has no per-state placeholder channel of its own, but the BAR
      // does — `placeholderColor` is a style key, so the state read below
      // picks `hover.supportingText.color` while the pointer rests here. The
      // pressed row stays without a bar-level press (the root is not
      // pressable; presses belong to the input) and is recorded as such.
      onHoverIn={() => hovered.set(true)}
      onHoverOut={() => hovered.set(false)}
    >
      {/* Leading icon: the non-functional search (or the caller's slot) in
          its 48dp target; the input sits iconLabelGap away. */}
      <If when={hasLeading()}>
        <View
          style={{
            width: contained
              ? actionTarget()
              : tokens.icon.size(),
            height: contained
              ? actionTarget()
              : tokens.icon.size(),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {renderIconSlot(leading(), tokens.icon.size(), tokens.leadingIcon.color())}
        </View>
      </If>
      <View style={{
        width: iconLabelGap(),
      }}
      />
      <Input
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder}
        returnKeyType="search"
        accessibilityLabel={props.accessibilityLabel ?? props.placeholder}
        onFocus={() => {
          focused.set(true)
          props.onFocusChange?.(true)
        }}
        onBlur={() => {
          focused.set(false)
          props.onFocusChange?.(false)
        }}
        onSubmit={e => props.onSubmit?.(e.text)}
        ref={(node: YNode) => {
          input = node
        }}
        testID={props.testID != null
          ? `${props.testID}-input`
          : undefined}
        style={[
          // md.comp.search-bar.input-text.{font,size,line-height,tracking,
          // weight} composed into the `type` aggregate.
          tokens.inputText.type(),
          {
            flex: 1,
            minWidth: 0,
            color: tokens.inputText.color(),
            // md.comp.search-bar.supporting-text.color.
            // md.comp.search-bar.supporting-text.color at rest (the hint IS the
            // supporting text — guidelines), `hover.supporting-text.color`
            // while the pointer is on the bar (searchBarPlaceholderColor).
            placeholderColor: searchBarPlaceholderColor(tokens, hovered()),
          },
        ]}
      />
      <View style={{
        width: labelTrailingGap(),
      }}
      />
      <If when={clearActive()}>
        <TrailingAction
          icon="close"
          iconSize={tokens.icon.size()}
          target={actionTarget()}
          color={() => tokens.trailingIcon.color()}
          hoverOpacity={tokens.hover.stateLayer.opacity()}
          pressedOpacity={tokens.pressed.stateLayer.opacity()}
          accessibilityLabel="Clear search"
          onPress={() => {
            props.onChange?.('')
            // Clear keeps input focus (the JSON's behavior.clearKeepsFocus
            // ruling): the user continues typing after the affordance.
            input?.focus()
          }}
          testID={props.testID != null
            ? `${props.testID}-clear`
            : undefined}
        />
      </If>
      <If when={props.trailingIcon != null && clearActive()}>
        <View style={{
          width: trailingActionsGap(),
        }}
        />
      </If>
      <If when={props.trailingIcon != null}>
        <TrailingAction
          icon={props.trailingIcon as Exclude<SearchBarIcon, null>}
          iconSize={tokens.icon.size()}
          target={actionTarget()}
          color={() => tokens.trailingIcon.color()}
          hoverOpacity={tokens.hover.stateLayer.opacity()}
          pressedOpacity={tokens.pressed.stateLayer.opacity()}
          // Named icons get a generic label — callers needing a specific
          // one pass the element escape hatch (it owns its label).
          accessibilityLabel="Search action"
          onPress={typeof props.trailingIcon === 'string'
            ? props.onTrailingIconPress
            : undefined}
          testID={props.testID != null
            ? `${props.testID}-action`
            : undefined}
        />
      </If>
      <If when={props.avatar !== undefined}>
        <View
          testID={props.testID != null
            ? `${props.testID}-avatar`
            : undefined}
          style={{
            width: actionTarget(),
            height: actionTarget(),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* The 30dp corner-full stage (avatar.size/shape): the element
              renders clipped inside it. */}
          <View
            style={{
              width: tokens.avatar.size(),
              height: tokens.avatar.size(),
              borderRadius: cornerRadius(tokens.avatar.shape(), tokens.avatar.size()),
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {props.avatar}
          </View>
        </View>
      </If>
    </View>
  )
}
