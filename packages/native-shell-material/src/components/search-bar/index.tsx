/* Material 3 search bar.
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SearchBarTokens.kt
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
/** A built-in icon name, caller-rendered element, or empty slot (`null`). */
export type SearchBarIcon = IconSource | JSX.Element | null

/** One extra trailing icon button with a 48dp target. */
export interface SearchBarTrailingAction {
  /** Built-in icon name or caller-rendered icon. */
  icon: Exclude<SearchBarIcon, null>
  /** Required spoken name because the action has no text label. */
  accessibilityLabel: string
  /** The press report (ignored while the bar or the action is disabled). */
  onPress?: () => void
  /** Reports `accessibilityState.disabled` and refuses the press. */
  disabled?: boolean
  /** Defaults to `${bar testID}-action-<index>`, indexed within `trailingActions`. */
  testID?: string
}

export interface SearchBarProps {
  /** The controlled query text. */
  value: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (e: { value: string }) => void
  /** Hinted search text, also used as the default accessible name. */
  placeholder?: string
  /** `contained` (default, animated focus margins) or `divided` (flat margins). */
  variant?: SearchBarVariant
  /** Leading icon. Defaults to a decorative search glyph. Pass `null` to hide it. */
  leadingIcon?: SearchBarIcon
  /** Trailing icon. Omit for auto-clear on a nonempty query, or pass `null` to suppress auto-clear. */
  trailingIcon?: SearchBarIcon
  /** Called for built-in trailing icons. Caller-rendered icons handle their own presses. */
  onTrailingIconPress?: () => void
  /** Spoken name of the trailing button. Defaults to "Search action". */
  trailingIconLabel?: string
  /** Buttons after the trailing slot and before the avatar. Count auto-clear toward the two-icon limit. */
  trailingActions?: SearchBarTrailingAction[]
  /** Reports disabled, blocks query edits and trailing presses, and dims text and icons. */
  disabled?: boolean
  /** Receives the native input ref for programmatic focus. */
  inputRef?: (node: InputRef) => void
  /** Optional avatar content, clipped to a 30dp circle inside a 48dp slot. */
  avatar?: JSX.Element
  /** The return key ("search") submits the query. */
  onSubmit?: (query: string) => void
  /** Reports whether the input gained or lost focus. */
  onFocusChange?: (focused: boolean) => void
  /** Spoken name of the input. Defaults to the hinted search text. */
  accessibilityLabel?: string
  /** Clamp the pill to 360–720dp (default). Pass false to let the host size it. */
  constrainWidth?: boolean
  /** Layout classes applied to the measuring slot when width clamping is on. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

// NOTE: The divided style publishes no action target size, so it uses the 48dp accessibility minimum.
const ACTION_TARGET = 48
// NOTE: The focused margin lives in SearchView’s set. Reading it here would create a family cycle.
const FOCUSED_MARGIN = 12
const BAR_WIDTH_MIN = 360
const BAR_WIDTH_MAX = 720
// NOTE: The search spec gives a 3dp ring with a 2dp offset. The shared rows leave both values null.
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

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
  // NOTE: Preserving the spec minimum after margins reach zero can overflow a narrow host.
  return {
    width: BAR_WIDTH_MIN,
    margin: Math.max(0, Math.min(margin, (slot - BAR_WIDTH_MIN) / 2)),
  }
}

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

// NOTE: Android already draws native press ink. Suppress the JS ink there to avoid a double ripple.
const IS_ANDROID = platform.os === 'android'

// TODO(nsh): Animated values and style transitions cannot drive margins
// — remove the LayoutAnimation projection when nsh can animate them directly.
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

function TrailingAction(props: {
  icon: Exclude<SearchBarIcon, null>
  iconSize: number
  target: number
  color: () => string
  hoverOpacity: number
  pressedOpacity: number
  accessibilityLabel: string
  onPress?: () => void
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

/** Renders the Material 3 query pill with an editable input and trailing actions. */
export function SearchBar(props: SearchBarProps) {
  const tokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )
  const md = useMaterialTheme()
  const variant = props.variant ?? 'contained'
  const contained = variant === 'contained'
  const focused = signal(false)
  const hovered = signal(false)
  let input: InputRef | null = null
  let prevFocused = false
  effect(() => {
    const now = focused()
    if (now === prevFocused)
      return
    prevFocused = now
    if (contained && layoutAnimationAllowed())
      LayoutAnimation.configureNext(morphLayoutSpring(md, tokens.contained.motion.spring()))
  })

  const leading = () => (props.leadingIcon === undefined
    ? 'search'
    : props.leadingIcon)
  const clearActive = () => props.trailingIcon === undefined && props.value !== ''
  const hasLeading = () => leading() !== null
  // NOTE: Reserve trailing padding before clear appears so the query does not shift on the first edit.
  const hasTrailingActions = () =>
    props.trailingIcon !== null || (props.trailingActions?.length ?? 0) > 0
  const hasTrailing = () => hasTrailingActions() || props.avatar !== undefined
  const disabledSlotColor = (pair: { readonly color: () => StaticColor, readonly opacity: () => number }) =>
    withAlpha(pair.color(), pair.opacity())

  const barHeight = () => tokens.container.height()
  // NOTE: Resolve the full corner to a numeric radius so the colour transition stays continuous.
  const barRadius = () => cornerRadiusFrom(md, tokens.container.shape(), tokens.container.height())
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
  const slotTrailingSpace = () =>
    contained
      ? tokens.contained.trailingSpace()
      : tokens.trailingSpace()
  const bareTrailingSpace = () =>
    contained
      ? tokens.contained.noActions.trailingSpace()
      : tokens.trailingSpace()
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
  const trailingActionsGap = () => (contained
    ? tokens.contained.trailingActions.gap()
    : 0)

  const margin = () =>
    contained
      ? focused()
        ? FOCUSED_MARGIN
        : tokens.contained.leadingMargin()
      : 0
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
          // NOTE: The non-focusable pill draws the ring from the input's focus signal.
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
      // TODO(nsh): Input exposes no per-state placeholder colour, so the bar tracks hover — remove when Input supports it.
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
    >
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
        // TODO(nsh): Disabled inputs can still receive focus — remove the
        // readonly guard when disabled blocks edits even on a focused input.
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
          tokens.inputText.type(),
          {
            flex: 1,
            minWidth: 0,
            color: props.disabled
              ? disabledSlotColor(tokens.disabled.inputText)
              : tokens.inputText.color(),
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
            // NOTE: Clear returns focus to the input so typing can continue after the button press.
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
