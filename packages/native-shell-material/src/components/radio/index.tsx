/**
 * MD3 Expressive radio button + radio group: a 20dp glyph with its state layer,
 * single-select group rows, and the labelled 48dp row.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { RadioTokenContract } from './tokens'
import { createAnimatedValue, effect, platform, signal, Text, View } from 'nsh'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { SYS_A11Y } from '../../foundation/theme/tokens/sys'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom, typeStyleFrom } from '../../foundation/token/read'
import { RADIO_TOKENS } from './tokens'

export * from './tokens'

const RING_STROKE = 2
/** androidx draws a 12dp dot inside the 2dp ring, 10dp rendered. */
const DOT_SIZE = 10
const ROW_HEIGHT = 48
/** NOTE: renderer-only row metrics — the hub publishes no token rows for them. */
const LABEL_GAP = 12
const ROW_PADDING = 8

/** Android's pressed feedback is the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** iOS: the one platform that cannot carry a labeled radiogroup (see its `label`). */
const IS_IOS = platform.os === 'ios'
/** Web hit-tests the border box, so `hitSlop` never grows it (see `radioWebTouchFrame`). */
const IS_WEB = platform.os === 'web'

/**
 * NOTE: web hit-tests the border box, so the press host grows to the 48dp target
 * with equal negative margins (native keeps `hitSlop`).
 */
function radioWebTouchFrame(visual: number): {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
} | undefined {
  if (!IS_WEB || visual >= SYS_A11Y.minTouchTarget)
    return undefined
  const inset = (visual - SYS_A11Y.minTouchTarget) / 2
  return {
    width: SYS_A11Y.minTouchTarget,
    height: SYS_A11Y.minTouchTarget,
    marginTop: inset,
    marginRight: inset,
    marginBottom: inset,
    marginLeft: inset,
  }
}

export interface RadioColorsState {
  selected?: boolean
  disabled?: boolean
  /** The active interaction row whose icon color paints the glyph (pressed > focus > hover). */
  interaction?: 'hover' | 'focus' | 'pressed'
}

export interface RadioColors {
  /** The glyph color (ring + dot), or on-surface @0.38 while disabled. */
  icon: AnimatedColor
  /** The dot's color — equals `icon`; spelled out for probe clarity. */
  dot: AnimatedColor
  hoverLayer: string
  focusLayer: string
  /** The pressed state-layer BASE color (no alpha): the ink and ripple input. */
  pressedBase: string
  pressedRipple: string
  label: AnimatedColor
}

/**
 * The radio's colors for a state, read from `md.comp.radio-button.*` (`tokens`
 * defaults to the nearest theme's tree). Exported for the headless probes, which
 * only verify the resolver's values and reactivity.
 */
export function radioColors(
  state: RadioColorsState = {},
  tokens: ComponentTokenTree<RadioTokenContract>,
): RadioColors {
  const selected = state.selected ?? false
  const set = selected ? tokens.selected : tokens.unselected
  let icon: AnimatedColor
  if (state.disabled) {
    const disabled = selected ? tokens.disabled.selected : tokens.disabled.unselected
    // The hub splits the disabled row into color + opacity.
    icon = withAlpha(disabled.icon.color(), disabled.icon.opacity())
  }
  else {
    icon = state.interaction === undefined
      ? set.icon.color()
      : set[state.interaction].icon.color()
  }
  return {
    icon,
    dot: icon,
    // Each interaction row carries its layer color and its own sys opacity row.
    hoverLayer: withAlpha(set.hover.stateLayer.color(), set.hover.stateLayer.opacity()),
    focusLayer: withAlpha(set.focus.stateLayer.color(), set.focus.stateLayer.opacity()),
    pressedBase: set.pressed.stateLayer.color(),
    pressedRipple: withAlpha(
      set.pressed.stateLayer.color(),
      set.pressed.stateLayer.opacity(),
    ),
    label: tokens.label(),
  }
}

/** The radio glyph: the 40dp state-layer circle with the 20dp ring and the resident dot. */
function RadioGlyph(props: {
  selected: boolean
  iconColor: AnimatedColor
  layerColor: string | undefined
  hidden: boolean
  tokens: ComponentTokenTree<RadioTokenContract>
}) {
  const md = useMaterialTheme()
  const dotScale = createAnimatedValue(props.selected ? 1 : 0)
  const dotOpacity = createAnimatedValue(props.selected ? 1 : 0)
  effect(() => {
    if (props.selected) {
      void springTo(dotScale, 1, springPresetFrom(md, 'fastEffects'))
      dotOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      void timingTo(dotScale, 0, exitOverlayFrom(md))
      dotOpacity.timing(0, exitOverlayFrom(md))
    }
  })
  return (
    <View
      accessibilityElementsHidden={props.hidden || undefined}
      style={{
        width: props.tokens.stateLayer.size(),
        height: props.tokens.stateLayer.size(),
        borderRadius: cornerRadiusFrom(md, 'full', props.tokens.stateLayer.size()),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: props.layerColor,
      }}
    >
      {/* The ring: the hub's 20dp icon box with androidx's 2dp stroke inside the
          bounds. The color transitions on the DefaultEffects approximation. */}
      <View
        style={{
          width: props.tokens.icon.size(),
          height: props.tokens.icon.size(),
          borderRadius: cornerRadiusFrom(md, 'full', props.tokens.icon.size()),
          borderWidth: RING_STROKE,
          borderColor: props.iconColor,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
        }}
      >
        {/* The dot: androidx's 12dp nominal minus the stroke = 10dp rendered. */}
        <View
          style={{
            width: DOT_SIZE,
            height: DOT_SIZE,
            borderRadius: cornerRadiusFrom(md, 'full', DOT_SIZE),
            backgroundColor: props.iconColor,
            opacity: dotOpacity,
            transform: [
              { scale: dotScale },
            ],
          }}
        />
      </View>
    </View>
  )
}

export interface RadioProps {
  /** Whether the dot is shown. */
  checked: boolean
  /**
   * Called when pressed. The bare Radio reports EVERY press — no-deselect is the
   * RadioGroup's rule.
   */
  onChange?: () => void
  /** Takes no presses and shows the disabled glyph (on-surface @0.38). */
  disabled?: boolean
  /**
   * The visible label: given, the radio becomes the 48dp ROW, label included in
   * the press target and in the one accessibility element. Config-level.
   */
  label?: string
  /** What screen readers read; defaults to `label`, then "Radio" (the circle draws no text). */
  accessibilityLabel?: string
  /** `accessibilityHint` on the control: what selecting it does. */
  accessibilityHint?: string
  testID?: string
  class?: string
  style?: any
}

/** A single radio button (see the header). */
export function Radio(props: RadioProps) {
  const ripple = createRipple()
  /** The Radio's own tokens; the defaults live in the definition. */
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  const label = props.label
  const md = useMaterialTheme()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  /** Colors for the host's own styles: selection/disabled-aware, per JSX evaluation. */
  const colors = () =>
    radioColors({ selected: props.checked, disabled: props.disabled }, tokens)
  /** The glyph follows the active interaction row (pressed > focus > hover). */
  const glyphColors = () =>
    radioColors(
      {
        selected: props.checked,
        disabled: props.disabled,
        interaction: pressed()
          ? 'pressed'
          : focused()
            ? 'focus'
            : hovered()
              ? 'hover'
              : undefined,
      },
      tokens,
    )

  /** Composed with the hover tracking: ripple's `onMouseLeave` must still run. */
  const onMouseLeave = () => {
    hovered.set(false)
  }
  const onTouchStart = (e: GestureResponderEvent) => {
    if (props.disabled)
      return
    const visual = tokens.stateLayer.size()
    const frame = radioWebTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onTouchStart(e)
      return
    }
    // The ink is laid out in the 40dp circle, inside the 48dp host.
    const dx = (frame.width - visual) / 2
    const dy = (frame.height - visual) / 2
    ripple.touchProps.onTouchStart({
      ...e,
      locationX: e.locationX - dx,
      locationY: e.locationY - dy,
    })
  }
  const onPressDown = (e: PressEvent) => {
    if (props.disabled)
      return
    pressed.set(true)
    const visual = tokens.stateLayer.size()
    const frame = radioWebTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onPressDown(e)
      return
    }
    const dx = (frame.width - visual) / 2
    const dy = (frame.height - visual) / 2
    ripple.touchProps.onPressDown({
      ...e,
      position: e.position
        ? { x: e.position.x - dx, y: e.position.y - dy }
        : e.position,
    })
  }
  const onPressUp = () => {
    pressed.set(false)
    ripple.touchProps.onPressUp()
  }

  /** An explicit `accessibilityLabel` wins, else the visible label, else "Radio". */
  const controlName = () => props.accessibilityLabel ?? props.label ?? 'Radio'

  /**
   * The row's circle feedback: the ROW owns hover/focus, so the glyph paints from
   * the signals. The pressed row IS the hub's pressed feedback.
   */
  const rowLayer = () => pressed()
    ? colors().pressedRipple
    : focused()
      ? colors().focusLayer
      : hovered()
        ? colors().hoverLayer
        : undefined

  const trackHoverFocus = {
    onMouseEnter: () => {
      if (!props.disabled)
        hovered.set(true)
    },
    onMouseLeave,
    onFocus: () => {
      if (!props.disabled)
        focused.set(true)
    },
    onBlur: () => {
      focused.set(false)
    },
  }

  // The Material radio ROW (`label` given): ONE control, label inside.
  if (label) {
    return (
      <View
        role="radio"
        // The label inside is part of the control, not a second stop.
        accessible
        disabled={props.disabled}
        accessibilityState={{ checked: props.checked, disabled: props.disabled }}
        accessibilityLabel={controlName()}
        accessibilityHint={props.accessibilityHint}
        testID={props.testID}
        // The row is 48dp tall, so it IS the target (no hitSlop needed).
        onPress={() => {
          if (!props.disabled)
            props.onChange?.()
        }}
        {...trackHoverFocus}
        onPressDown={() => {
          if (!props.disabled)
            pressed.set(true)
        }}
        onPressUp={() => {
          pressed.set(false)
        }}
        class={props.class}
        style={[
          {
            minHeight: ROW_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
            // The glyph's 40dp circle supplies the leading inset.
            columnGap: LABEL_GAP,
          },
          props.style,
        ]}
      >
        <RadioGlyph
          selected={props.checked}
          iconColor={glyphColors().icon}
          layerColor={rowLayer()}
          hidden
          tokens={tokens}
        />
        <Text style={[
          typeStyleFrom(md, 'bodyLarge'),
          { color: colors().label },
        ]}
        >
          {/* Through `props`, so a label change stays a live binding. */}
          {props.label ?? ''}
        </Text>
      </View>
    )
  }

  return (
    <View
      role="radio"
      disabled={props.disabled}
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      accessibilityLabel={controlName()}
      accessibilityHint={props.accessibilityHint}
      testID={props.testID}
      hitSlop={radioWebTouchFrame(tokens.stateLayer.size())
        ? undefined
        : hitSlopForTarget(tokens.stateLayer.size(), tokens.stateLayer.size())}
      onPress={() => {
        if (!props.disabled)
          props.onChange?.()
      }}
      onTouchStart={onTouchStart}
      {...trackHoverFocus}
      onPressDown={onPressDown}
      onPressUp={onPressUp}
      onLayout={radioWebTouchFrame(tokens.stateLayer.size())
        ? undefined
        : ripple.touchProps.onLayout}
      android={{
        // androidx RadioButton.kt: ripple(bounded = false, radius = StateLayerSize / 2).
        ripple: {
          color: colors().pressedRipple,
          borderless: true,
          radius: tokens.stateLayer.size() / 2,
        },
      }}
      class={props.class}
      style={[
        (() => {
          const visual = tokens.stateLayer.size()
          const frame = radioWebTouchFrame(visual)
          if (!frame) {
            return {
              width: visual,
              height: visual,
              borderRadius: cornerRadiusFrom(md, 'full', visual),
              alignItems: 'center' as const,
              justifyContent: 'center' as const,
              overflow: 'hidden' as const,
            }
          }
          return {
            width: frame.width,
            height: frame.height,
            marginTop: frame.marginTop,
            marginRight: frame.marginRight,
            marginBottom: frame.marginBottom,
            marginLeft: frame.marginLeft,
            alignItems: 'center' as const,
            justifyContent: 'center' as const,
          }
        })(),
        props.style,
      ]}
      hoverStyle={radioWebTouchFrame(tokens.stateLayer.size())
        ? undefined
        : { backgroundColor: colors().hoverLayer }}
      focusStyle={radioWebTouchFrame(tokens.stateLayer.size())
        ? undefined
        : { backgroundColor: colors().focusLayer }}
    >
      {radioWebTouchFrame(tokens.stateLayer.size())
        ? (
            <View
              onLayout={ripple.touchProps.onLayout}
              style={{
                width: tokens.stateLayer.size(),
                height: tokens.stateLayer.size(),
                borderRadius: cornerRadiusFrom(md, 'full', tokens.stateLayer.size()),
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                pointerEvents: 'none',
                backgroundColor: focused()
                  ? colors().focusLayer
                  : hovered()
                    ? colors().hoverLayer
                    : undefined,
              }}
            >
              {IS_ANDROID
                ? null
                : ripple.ink(colors().pressedBase)}
              <RadioGlyph
                selected={props.checked}
                iconColor={glyphColors().icon}
                layerColor={undefined}
                hidden={false}
                tokens={tokens}
              />
            </View>
          )
        : (
            <>
              {/* The pressed ink (non-Android), clipped by this view's own circle. */}
              {IS_ANDROID
                ? null
                : ripple.ink(colors().pressedBase)}
              <RadioGlyph
                selected={props.checked}
                iconColor={glyphColors().icon}
                layerColor={undefined}
                hidden={false}
                tokens={tokens}
              />
            </>
          )}
    </View>
  )
}

export interface RadioGroupOption {
  id: string
  label: string
  /** This row takes no presses and shows the disabled glyph (its label does not dim). */
  disabled?: boolean
}

export interface RadioGroupProps {
  /** The choices, in order; each row's `label` also names its radio for screen readers. */
  options: RadioGroupOption[]
  /**
   * The selected option's `id`. `''` (or an unknown id) starts the group with
   * none selected, which the hub allows.
   */
  value: string
  /**
   * Called with the chosen `id`. Pressing the ALREADY-SELECTED option calls
   * nothing (the group never deselects).
   */
  onChange?: (id: string) => void
  /**
   * The group's title, announced as the `radiogroup`'s name where the platform
   * keeps a labeled group's children (Android, macOS, web ARIA). PLATFORM
   * LIMIT(iOS): nsh's iOS layer turns a labeled view into ONE element, which
   * would hide the rows — remove when nsh exposes a container role set.
   */
  label?: string
  testID?: string
  class?: string
  style?: any
}

/**
 * A single-select group of radios: `role="radiogroup"` with one `role="radio"` row
 * per option. Hover, focus and pressed paint the 40dp circle's state layer — a
 * ripple on the row would dye the label. ONE Tab stop (foundation/roving-focus),
 * arrows move the focus and select.
 */
export function RadioGroup(props: RadioGroupProps) {
  /** The rows read the same token tree the bare Radio does (one context lookup). */
  const md = useMaterialTheme()
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  /**
   * PLATFORM LIMIT(nsh): the hub's Shift+Tab clause needs an entry direction nsh
   * does not expose (`focusable` is a boolean stop, no tab-index channel), so both
   * directions land on the group's one stop. Remove when nsh exposes it.
   */
  const roving = rovingFocus({
    count: () => props.options.length,
    orientation: 'vertical',
    disabled: index => props.options[index]?.disabled === true,
    initial: () => props.options.findIndex(option => option.id === props.value),
    onActivate: (index) => {
      const option = props.options[index]
      if (option !== undefined && option.disabled !== true && option.id !== props.value)
        props.onChange?.(option.id)
    },
  })
  return (
    <View
      role="radiogroup"
      accessibilityLabel={IS_IOS ? undefined : props.label}
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column' },
        props.style,
      ]}
    >
      <Each of={props.options} key={o => o.id}>
        {(o, index) => {
          // Per-row state — runs once per row; rows persist across selection
          // changes, so the signals and the dot's animated values live for the
          // row's lifetime.
          const hovered = signal(false)
          const focused = signal(false)
          const pressed = signal(false)
          const selected = () => props.value === o().id
          const disabled = () => o().disabled === true
          const colors = () =>
            radioColors(
              {
                selected: selected(),
                disabled: disabled(),
                interaction: pressed()
                  ? 'pressed'
                  : focused()
                    ? 'focus'
                    : hovered()
                      ? 'hover'
                      : undefined,
              },
              tokens,
            )
          /** The glyph circle's state layer while the ROW is pressed, hovered or focused. */
          const layerColor = () => {
            if (disabled())
              return undefined
            if (pressed())
              return colors().pressedRipple
            return hovered()
              ? colors().hoverLayer
              : focused()
                ? colors().focusLayer
                : undefined
          }

          const onMouseLeave = () => {
            hovered.set(false)
          }
          const onPressDown = () => {
            if (!disabled())
              pressed.set(true)
          }
          const onPressUp = () => {
            pressed.set(false)
          }

          // The row's roving-focus callbacks, composed with its own focus signal.
          const rovingItem = roving.itemProps(index())

          return (
            <View
              role="radio"
              ref={rovingItem.ref}
              focusable={roving.isStop(index())}
              // The label inside it is part of the control, not a second stop.
              accessible
              disabled={disabled()}
              accessibilityState={{
                checked: selected(),
                disabled: disabled(),
              }}
              accessibilityLabel={o().label}
              testID={props.testID
                ? `${props.testID}-${o().id}`
                : o().id}
              onPress={() => {
                // Single-select, no deselect: an already-selected row is a no-op.
                if (disabled() || selected())
                  return
                props.onChange?.(o().id)
              }}
              onMouseEnter={() => hovered.set(true)}
              onMouseLeave={onMouseLeave}
              onFocus={() => {
                focused.set(true)
                rovingItem.onFocus()
              }}
              onBlur={() => {
                focused.set(false)
                rovingItem.onBlur()
              }}
              onPressDown={onPressDown}
              onPressUp={onPressUp}
              style={{
                minHeight: ROW_HEIGHT,
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: LABEL_GAP,
                paddingLeft: ROW_PADDING,
                paddingRight: ROW_PADDING,
              }}
            >
              <RadioGlyph
                selected={selected()}
                iconColor={colors().icon}
                layerColor={layerColor()}
                hidden
                tokens={tokens}
              />
              {/* The adjacent label: on-surface, never dimming (the hub's label rule). */}
              <Text style={[
                typeStyleFrom(md, 'bodyLarge'),
                { color: colors().label },
              ]}
              >
                {o().label}
              </Text>
            </View>
          )
        }}
      </Each>
    </View>
  )
}
