/**
 * MD3 search bar: the unfocused entry pill of the search family — a 56dp
 * corner-full container with leading/trailing icon slots, an optional avatar
 * and the contained style's 24→12dp focus margin morph.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SearchBarTokens.kt
 *
 * The focused docked / full-screen surfaces belong to SearchView
 * (../search-view/index.tsx), which owns `md.comp.search-view`.
 *
 * The bar root is not a press target (it hosts a live input), so the pressed
 * rows render on its interactive children; clearing keeps the input focused.
 *
 * The DISABLED bar (androidx `SearchBar.kt` `enabled: Boolean = true`: "When
 * `false`, this component will not respond to user input, and it will appear
 * visually disabled and disabled to accessibility services."): the input stops
 * taking input and reports the state, every trailing action refuses its press,
 * and the text/icons/hint take the disabled color rows. `disabled` is that one
 * switch — androidx's search input field composes the rows from the filled text
 * field set (`SearchBar.kt` ~2257-2281); see ./tokens.ts for the values.
 *
 * The TRAILING side carries one or two icon buttons — search/guidelines.md
 * "A search bar should have one or two trailing icons or icon buttons", "Use a
 * maximum of two trailing icons", and specs.md's example "3. With two trailing
 * icon buttons": the `trailingIcon` slot (one) plus `trailingActions`
 * descriptors (each its own 48dp target, name and press), rendered in the
 * bar's element order after the input — auto-clear, `trailingIcon`,
 * `trailingActions[]`, avatar. The auto-clear keeps its ruled behavior: it
 * shows only while `trailingIcon` is unset and the query is non-empty, so it
 * counts toward the hub's two-icon maximum.
 *
 * Every trailing button is NAMED — search/accessibility.md "Leading and
 * trailing icon buttons should be labeled according to their accessibility
 * guidance.": a named `trailingIcon` takes `trailingIconLabel` (default the
 * legacy "Search action"), a `trailingActions` descriptor requires its
 * `accessibilityLabel`, and an element slot owns its own label.
 *
 * `inputRef` hands the input's `InputRef` to a host that must focus the field
 * (search-view's contained layout focuses this input instead of a leading
 * button).
 */

import type { InputRef, JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { StaticColor } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SearchBarTokenContract } from './tokens'

import { effect, LayoutAnimation, platform, signal, View } from 'nsh'
import { Input } from 'nsh/base'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import {
  SEARCH_BAR_TOKEN_NAME,
  SEARCH_BAR_TOKENS,
  searchBarFocusIndicator,
  searchBarPlaceholderColor,

} from './tokens'

export * from './tokens'

export type SearchBarVariant = 'contained' | 'divided'
/**
 * An icon slot: a name from ./icon (sized + colored by the component) or
 * a caller-built element (caller owns size, color and handlers). `null`
 * removes the slot (leading: no icon; trailing: no actions at all).
 */
export type SearchBarIcon = IconSource | JSX.Element | null

/**
 * One extra trailing icon button (search/guidelines.md: "Additional modes of
 * searching like voice search", "A separate high-level action such as current
 * location or profile", "An overflow menu", "A decorative search icon"). Each
 * descriptor is its own 48dp target with its own name and press.
 */
export interface SearchBarTrailingAction {
  /** The visible icon: a name from ./icon or a caller element (it owns its look). */
  icon: Exclude<SearchBarIcon, null>
  /**
   * The action's spoken name — required: icon buttons carry no text and
   * search/accessibility.md wants them "labeled according to their
   * accessibility guidance".
   */
  accessibilityLabel: string
  /** The press report (ignored while the bar or the action is disabled). */
  onPress?: () => void
  /** Reports `accessibilityState.disabled` and refuses the press. */
  disabled?: boolean
  /** Defaults to `${bar testID}-action-<index>` (after the clear/trailing slots). */
  testID?: string
}

export interface SearchBarProps {
  /** The controlled query text. */
  value: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (e: { value: string }) => void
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
   * The spoken name for a NAMED `trailingIcon` — search/accessibility.md
   * "Leading and trailing icon buttons should be labeled according to their
   * accessibility guidance." Default the legacy generic "Search action"; an
   * element slot owns its own label.
   */
  trailingIconLabel?: string
  /**
   * Extra trailing icon buttons — the hub's two-button configuration
   * (guidelines: "A search bar should have one or two trailing icons or icon
   * buttons"; specs "3. With two trailing icon buttons"). Each renders after
   * `trailingIcon` and before the avatar, in order, as its own 48dp target
   * with its own name and press. The auto-clear is unaffected (it shows while
   * `trailingIcon` is unset and the query is non-empty); count it toward the
   * two-icon maximum.
   */
  trailingActions?: SearchBarTrailingAction[]
  /**
   * The disabled bar (androidx `SearchBar.kt` `enabled`): the input refuses
   * text and reports the state, the trailing actions refuse presses, and the
   * text/icons/hint take the disabled rows (./tokens.ts `disabled.*`). The
   * container keeps its enabled color — no disabled container row exists
   * upstream.
   */
  disabled?: boolean
  /**
   * The input's node — a host that must focus the field uses it (search-view's
   * contained layout focuses this input rather than a leading button). nsh
   * hands the `InputRef` to the ref callback; the harness observes the focus
   * through `onFocusChange`.
   */
  inputRef?: (node: InputRef) => void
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
   * Clamp the pill to specs.md's 360–720dp, shrinking the contained margin
   * before the pill drops under 360. SearchView passes false: its
   * full-screen header spans the window, and its docked column already
   * carries that width budget.
   */
  constrainWidth?: boolean
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). When the
   * width clamp is on, `class` sits on the measuring slot so `flex-1`
   * sizes the slot and the pill clamps inside it.
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/**
 * The divided style's action target: the hub is silent, so the sys a11y
 * minimum (48dp) applies.
 */
const ACTION_TARGET = 48
/**
 * The focused half of the contained margin morph. The unfocused half is the
 * `contained.leadingMargin` token; the focused 12dp is the search-view set's
 * row, held here as a constant so the bar never reads the view's data.
 */
const FOCUSED_MARGIN = 12
/**
 * specs.md Measurements · Search bar: the pill is 360–720dp. The contained
 * 24/12dp margin shrinks before the pill drops under 360 (a narrow slot
 * keeps the minimum and may extend a few points into the host's padding).
 */
const BAR_WIDTH_MIN = 360
const BAR_WIDTH_MAX = 720
/**
 * specs.md Color › Focused: 3dp, secondary, outer offset 2dp. The pinned
 * `md.sys.state.focusIndicator` rows are null, so the ring uses these until
 * a theme assigns the token (searchBarFocusIndicator).
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The pill's width inside a measured slot. A slot of 0 (before the first
 * layout) keeps the bar stretched; once the slot is known the pill clamps
 * to 360–720 and the contained margin yields first.
 */
function searchBarWidthBudget(
  slot: number,
  margin: number,
): { width: number | '100%', margin: number } {
  if (!(slot > 0))
    return { width: '100%', margin }
  const inner = slot - margin * 2
  if (inner >= BAR_WIDTH_MIN) {
    return {
      width: Math.min(BAR_WIDTH_MAX, inner),
      margin,
    }
  }
  return {
    width: BAR_WIDTH_MIN,
    margin: Math.max(0, Math.min(margin, (slot - BAR_WIDTH_MIN) / 2)),
  }
}

/**
 * The focused pill's outline. A theme that assigns the indicator rows wins;
 * otherwise the hub's resolved 3dp / +2dp ring is drawn.
 */
function searchBarFocusRing(tokens: Parameters<typeof searchBarFocusIndicator>[0]): import('nsh').ViewStyle {
  const published = searchBarFocusIndicator(tokens)
  if (published.outlineWidth != null)
    return published
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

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
 * row resolves in the reading theme.
 */
function morphLayoutSpring(
  md: BaseTheme,
  spec: import('../../foundation/token/keys').SpringSpec,
): import('nsh').LayoutAnimationConfig {
  const projected = springTransition(spec, bezierFrom(md, 'standard'))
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
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * One 48dp trailing action target (the clear affordance or a named
 * trailing icon): the ink ripple on non-Android, the native ripple on
 * Android, hover/focus state layers on the element itself — the pressed
 * state-layer rows apply to the bar's interactive children (see the
 * header). The layer color follows the content-color rule (the trailing
 * icon's on-surface-variant).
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
  /** Refuses the press and reports the disabled state (nsh's View `disabled`). */
  disabled?: boolean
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
      disabled={props.disabled}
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
  const md = useMaterialTheme()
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
  let input: InputRef | null = null
  let prevFocused = false
  effect(() => {
    const now = focused()
    if (now === prevFocused)
      return
    prevFocused = now
    // md.comp.search-bar.contained.motion.spring = the sys fast-spatial row.
    if (contained && layoutAnimationAllowed())
      LayoutAnimation.configureNext(morphLayoutSpring(md, tokens.contained.motion.spring()))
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
  /** Whether a trailing ICON button group exists (the clear, the slot, the extras). */
  const hasTrailingActions = () =>
    props.trailingIcon !== null || (props.trailingActions?.length ?? 0) > 0
  const hasTrailing = () => hasTrailingActions() || props.avatar !== undefined
  /**
   * The disabled slot color: the pair's color at its own opacity (the filled
   * text field composition androidx borrows — see ./tokens.ts).
   */
  const disabledSlotColor = (pair: { readonly color: () => StaticColor, readonly opacity: () => number }) =>
    withAlpha(pair.color(), pair.opacity())

  // Geometry: every value is a token row (the getters keep the reads in the
  // JSX expressions so theme overrides re-resolve).
  const barHeight = () => tokens.container.height()
  // corner full at the container height = the 28dp pill radius (an exact
  // number keeps color transitions step-free).
  const barRadius = () => cornerRadiusFrom(md, tokens.container.shape(), tokens.container.height())
  // Spacing: contained = 4dp from the 48dp targets on slot sides, the
  // 16dp no-actions rows otherwise; divided = the flat 16dp baseline.
  const actionTarget = () =>
    contained
      ? tokens.contained.avatar.targetSize()
      : ACTION_TARGET
  const slotLeadingSpace = () =>
    contained
      ? tokens.contained.leadingSpace()
      : tokens.leadingSpace()
  const bareLeadingSpace = () =>
    contained
      ? tokens.contained.noActions.leadingSpace()
      : tokens.leadingSpace()
  // The container's own trailing edge padding; the trailing-actions group's
  // trailing-space row duplicates this edge.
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
      : hasTrailingActions()
        ? tokens.trailingIcon.labelTrailingIconSpace()
        : 0
  // The gap between two trailing actions (contained.trailing-actions.gap).
  const trailingActionsGap = () => (contained
    ? tokens.contained.trailingActions.gap()
    : 0)

  // Margins: the contained morph (24 unfocused ↔ 12 focused); divided 0.
  const margin = () =>
    contained
      ? focused()
        ? FOCUSED_MARGIN
        : tokens.contained.leadingMargin()
      : 0
  // The width clamp measures the slot (the bar's parent) and sizes the pill
  // inside it. SearchView opts out — it owns the header's width itself.
  const clampWidth = props.constrainWidth !== false
  const slotWidth = signal(0)
  const budget = () => searchBarWidthBudget(slotWidth(), margin())

  const bar = (
    <View
      testID={props.testID}
      class={clampWidth
        ? undefined
        : props.class}
      style={[
        {
          height: barHeight(),
          borderRadius: barRadius(),
          backgroundColor: tokens.container.color(),
          marginLeft: clampWidth
            ? budget().margin
            : margin(),
          marginRight: clampWidth
            ? budget().margin
            : margin(),
          ...(clampWidth
            ? { width: budget().width }
            : {}),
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
          // md.comp.search-bar.focus.indicator.* — 3dp secondary, 2dp
          // outside, once the input holds focus (the sys rows are null).
          ...(focused()
            ? searchBarFocusRing(tokens)
            : {
                outlineWidth: 0,
                outlineStyle: 'none' as const,
              }),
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
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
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
          {renderIconSlot(
            leading(),
            tokens.icon.size(),
            props.disabled
              ? disabledSlotColor(tokens.disabled.leadingIcon)
              : tokens.leadingIcon.color(),
          )}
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
        role="search"
        // A disabled bar takes no text (androidx: "will not respond to user
        // input"): `disabled` refuses the press/focus and reports the state,
        // `readonly` keeps the text uneditable even where the focus arrives.
        disabled={props.disabled}
        readonly={props.disabled}
        caret={!props.disabled}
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
        ref={(node: InputRef) => {
          input = node
          props.inputRef?.(node)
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
            // The disabled text pair replaces the animated row while off
            // (androidx composes disabled text from the text field set).
            color: props.disabled
              ? disabledSlotColor(tokens.disabled.inputText)
              : tokens.inputText.color(),
            // md.comp.search-bar.supporting-text.color.
            // md.comp.search-bar.supporting-text.color at rest (the hint IS the
            // supporting text — guidelines), `hover.supporting-text.color`
            // while the pointer is on the bar (searchBarPlaceholderColor).
            placeholderColor: props.disabled
              ? disabledSlotColor(tokens.disabled.supportingText)
              : searchBarPlaceholderColor(tokens, hovered()),
          },
        ]}
      />
      <View style={{
        width: labelTrailingGap(),
      }}
      />
      {/* The trailing icon buttons in the bar's element order: the
          auto-clear (only while `trailingIcon` is unset and the query is
          non-empty), the `trailingIcon` slot, then the `trailingActions`
          descriptors — each pair separated by the contained
          trailing-actions gap. Every action takes the disabled color while
          the bar is disabled (an action's own `disabled` does the same). */}
      <If when={clearActive()}>
        <TrailingAction
          icon="close"
          iconSize={tokens.icon.size()}
          target={actionTarget()}
          color={() =>
            props.disabled
              ? disabledSlotColor(tokens.disabled.trailingIcon)
              : tokens.trailingIcon.color()}
          hoverOpacity={tokens.hover.stateLayer.opacity()}
          pressedOpacity={tokens.pressed.stateLayer.opacity()}
          accessibilityLabel="Clear search"
          disabled={props.disabled}
          onPress={() => {
            props.onChange?.({ value: '' })
            // Clear keeps input focus: the user continues typing after the
            // affordance.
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
          color={() =>
            props.disabled
              ? disabledSlotColor(tokens.disabled.trailingIcon)
              : tokens.trailingIcon.color()}
          hoverOpacity={tokens.hover.stateLayer.opacity()}
          pressedOpacity={tokens.pressed.stateLayer.opacity()}
          // The caller's name for the named form; the legacy generic name
          // stays the default, and an element slot owns its own label.
          accessibilityLabel={props.trailingIconLabel ?? 'Search action'}
          disabled={props.disabled}
          onPress={isIconSource(props.trailingIcon)
            ? props.onTrailingIconPress
            : undefined}
          testID={props.testID != null
            ? `${props.testID}-action`
            : undefined}
        />
      </If>
      {(props.trailingActions ?? []).map((action, index) => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <If when={index > 0 || props.trailingIcon != null}>
            <View style={{
              width: trailingActionsGap(),
            }}
            />
          </If>
          <TrailingAction
            icon={action.icon}
            iconSize={tokens.icon.size()}
            target={actionTarget()}
            color={() =>
              props.disabled || action.disabled
                ? disabledSlotColor(tokens.disabled.trailingIcon)
                : tokens.trailingIcon.color()}
            hoverOpacity={tokens.hover.stateLayer.opacity()}
            pressedOpacity={tokens.pressed.stateLayer.opacity()}
            accessibilityLabel={action.accessibilityLabel}
            disabled={props.disabled || action.disabled}
            onPress={action.onPress}
            testID={action.testID
              ?? (props.testID != null
                ? `${props.testID}-action-${index}`
                : undefined)}
          />
        </View>
      ))}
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
              borderRadius: cornerRadiusFrom(md, tokens.avatar.shape(), tokens.avatar.size()),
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
  if (!clampWidth)
    return bar
  // The slot is what the pill clamps against. `class` (flex-1 in a bar
  // row) sizes this slot; the pill centers inside it.
  return (
    <View
      class={props.class}
      style={{
        alignItems: 'center',
        alignSelf: 'stretch',
        justifyContent: 'center',
        minWidth: 0,
      }}
      onLayout={({ bounds }) => {
        const next = bounds.size.width
        if (next !== slotWidth())
          slotWidth.set(next)
      }}
    >
      {bar}
    </View>
  )
}
