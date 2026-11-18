/**
 * MD3 Expressive radio button + radio group: a 20dp glyph with its state layer
 * and touch target, single-select group rows that are the press host. Given
 * `label`, a bare radio renders as the Material radio row: the 48dp row —
 * label included — is the one control (the hub's "select either the text
 * label or the radio button").
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/
 *   {specs,accessibility,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/RadioButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/RadioButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/ListItem.kt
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
/** The pre-rebuild row metrics, kept as API values (no hub token rows). */
const LABEL_GAP = 12
const ROW_PADDING = 8

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'
/** iOS: the one platform that cannot carry a labeled radiogroup (see its `label`). */
const IS_IOS = platform.os === 'ios'
/** Web hit-tests the border box, so `hitSlop` never grows it (see `radioWebTouchFrame`). */
const IS_WEB = platform.os === 'web'

/**
 * Web's hit test is the border box (`elementFromPoint`), and the 40dp state
 * layer is under the 48dp target. The press host grows to that target; equal
 * negative margins keep the margin box on the visual circle. Native keeps
 * `hitSlop`. Undefined when the circle already meets the target, or off web.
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
  /** The hub's `selected` states. */
  selected?: boolean
  /** The hub's `disabled` icon rows (on-surface @0.38). */
  disabled?: boolean
  /**
   * The active interaction row whose icon color should paint the glyph
   * (pressed wins over focus, focus over hover). Each hub row is read
   * separately, so `pressed.icon.color` overrides are honoured.
   */
  interaction?: 'hover' | 'focus' | 'pressed'
}

export interface RadioColors {
  /**
   * The glyph color (ring + selected dot): the enabled icon rows, or
   * on-surface @0.38 while disabled. Painted through the ring's
   * `borderColor` and the dot's `backgroundColor` — animatable slots, so a
   * theme may override with an `AnimatedNode` (the disabled rows resolve as
   * static `withAlpha` derivations).
   */
  icon: AnimatedColor
  /**
   * The dot's color — equals `icon` (the dot shows only while
   * selected); spelled out for probe clarity.
   */
  dot: AnimatedColor
  /**
   * The hover state-layer composite (the layer color at md.sys.state
   * hover alpha 0.08 — `withAlpha`), selection-aware.
   */
  hoverLayer: string
  /** The focus state-layer composite (alpha 0.1), selection-aware. */
  focusLayer: string
  /**
   * The pressed state-layer BASE color (no alpha) — the ink input on
   * non-Android platforms and the Android ripple color's `withAlpha`
   * input.
   */
  pressedBase: string
  /** The Android native ripple color (pressedBase at the 0.1 alpha). */
  pressedRipple: string
  /**
   * The adjacent label: on-surface in every state (the hub set has no
   * disabled label row — the label does not dim). Consumed only by the
   * label Text's `color` (`AnimatedColor`).
   */
  label: AnimatedColor
}

/**
 * The radio's colors for a state, read from the component token tree
 * (md.comp.radio-button.*). `tokens` defaults to the tree of the nearest
 * theme scope (an unregistered radio still resolves its defaults); the
 * component passes the tree it bound in its body. Exported because the
 * headless tests can only read TEXT spans (spanStyle): the fixture binds
 * probe Texts to this same resolver — that verifies the RESOLVER's values
 * and reactivity, not the rendered visuals. Pure data: call it inside JSX/computed when it must be
 * reactive.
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
    // The hub splits the disabled row into color + opacity; compose them
    // into the static color the glyph paints.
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
    // Each interaction row carries its own layer color AND sys opacity row;
    // `withAlpha` composes them at read time (scope-aware overrides).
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

/**
 * The radio glyph: the 40dp state-layer circle with the 20dp ring and
 * the resident dot. Rendered once per mount; the dot springs in
 * (scale + opacity, the fast-effects spring — ./motion "selection pops")
 * when it selects and fades out over the exit pairing when it deselects,
 * with values started from the mount state so a radio mounted checked
 * doesn't play the entrance. `layerColor` paints the circle's state
 * layer (a group row's hover/focus signals; the bare Radio paints its
 * own host natively and passes undefined).
 */
function RadioGlyph(props: {
  selected: boolean
  iconColor: AnimatedColor
  layerColor: string | undefined
  hidden: boolean
  tokens: ComponentTokenTree<RadioTokenContract>
}) {
  // The reading scope of THIS glyph (a nested provider included), read at the
  // animation setup so sys.motion.spring overrides reach the dot.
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
      {/* The ring: the hub's 20dp icon box with androidx's 2dp stroke
          (inside the bounds, like the canvas math). Its color transitions
          on the default-effects approximation (androidx
          animateColorAsState DefaultEffects). */}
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
        {/* The dot: androidx draws 12dp nominal − half the stroke =
            10dp rendered (see radio.json dotRendered); always in the
            tree — opacity + scale carry the in/out. */}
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
   * Called when pressed. The bare Radio reports EVERY press — the
   * single-select no-deselect rule is the RadioGroup's (its selected
   * rows swallow the re-press); a bare Radio's caller owns its state.
   */
  onChange?: () => void
  /** Takes no presses and shows the disabled glyph (on-surface @0.38). */
  disabled?: boolean
  /**
   * The visible label. Given, the radio becomes the Material radio ROW: a
   * 48dp-high press host — label included, so tapping the text selects —
   * that is the ONE accessibility element (role, state and name on the row,
   * the 20dp glyph hidden from assistive tech). Omit it for the bare circle
   * the caller composes into its own row or into a `RadioGroup` (whose rows
   * are their own labelled press hosts). Config-level: the layout follows
   * the first mount, not a runtime swap.
   */
  label?: string
  /**
   * What screen readers read for the control. Defaults to `label`, then
   * "Radio": the circle draws no text, so with neither the control would be
   * unnamed in the accessibility tree — pass the visible row's label.
   */
  accessibilityLabel?: string
  /**
   * `accessibilityHint` on the control: what selecting it does, when the
   * name alone cannot say it.
   */
  accessibilityHint?: string
  /** On the press host (40dp circle; web border box and native hitSlop reach 48dp). */
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/**
 * A single radio button: the 40dp state-layer circle is the visual.
 * Native lifts the press host to the 48dp target with hitSlop. Web
 * hit-tests the border box, so there the host grows to 48dp and negative
 * margins keep the margin box on the circle; hover, focus and the ink
 * stay on the 40dp circle (a host hoverStyle would fill the 48dp box).
 * Pressed feedback per the single ripple strategy — Android: androidx's
 * exact unbounded ripple (borderless, radius 20, selection-aware pressed
 * color); other platforms: the ported ink clipped by the circle. Hover
 * and focus drive the glyph's interacted color through JS signals (child
 * views cannot react to the host's native state styles).
 */
export function Radio(props: RadioProps) {
  const ripple = createRipple()
  /**
   * The Radio's own component tokens (md.comp.radio-button.*), bound to
   * the nearest theme. Bound here, in the body, because a context lookup
   * happens once; an UNREGISTERED radio still renders from the defaults.
   */
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  /** The row layout's label (a local so the branch below narrows it). */
  const label = props.label
  // The reading scope: the corner radii below are read inside the JSX
  // expressions, so a shape override re-resolves instead of freezing.
  const md = useMaterialTheme()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  /**
   * Colors for the host's own styles: selection/disabled-aware, per
   * JSX evaluation (reactive to props + theme).
   */
  const colors = () =>
    radioColors({ selected: props.checked, disabled: props.disabled }, tokens)
  /**
   * The glyph follows the active hub interaction row (pressed > focus >
   * hover), so every per-state icon row is a live override address.
   */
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

  /**
   * The ripple handlers composed with the hover tracking (ripple's
   * onMouseLeave must still run — it clears the ink origin).
   */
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

  /**
   * What the control is announced as: an explicit `accessibilityLabel` wins,
   * else the visible label, else "Radio".
   */
  const controlName = () => props.accessibilityLabel ?? props.label ?? 'Radio'

  /**
   * The row layout's circle feedback: the ROW is the hovered/focused element,
   * so the glyph paints the interaction layer from the shared signals, with
   * the same precedence its icon rows use (pressed > focus > hover). The
   * pressed row IS the hub's pressed feedback, so the row needs no ripple.
   */
  const rowLayer = () => pressed()
    ? colors().pressedRipple
    : focused()
      ? colors().focusLayer
      : hovered()
        ? colors().hoverLayer
        : undefined

  /** Hover/focus tracking, shared by the bare circle and the row. */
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

  // ── The Material radio ROW (`label` given) ───────────────────────────
  // The hub requires the text label to be part of the target ("A radio button
  // is successfully selected when a person clicks or taps either the radio
  // button icon or the label"), so the row is ONE control: role/state/name on
  // the row, the 20dp glyph hidden from assistive tech — androidx's
  // single-selection `ListItem` overload puts the same semantics on the row.
  // Config-level: swapping `label` at runtime swaps the layout on the next
  // mount, not in place.
  if (label) {
    return (
      <View
        role="radio"
        // ONE element on both platforms: the label inside is part of the
        // control, not a second stop (nsh `accessible`).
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
            // The glyph's 40dp circle supplies the leading inset; the label
            // follows the row's 12dp gap.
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
          {/* Read through `props` so a label change stays a live binding
              (the layout branch above is the mount-time part). */}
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
        // androidx RadioButton.kt: ripple(bounded = false,
        // radius = StateLayerSize / 2) — the 40dp circle.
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
              // Clips the (non-Android) ink at the circle.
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
              {/* The pressed ink (non-Android): clipped by this view's own
                  circle; color = the selection-aware pressed state layer. */}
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
  /**
   * This row takes no presses and shows the disabled glyph (its label
   * does NOT dim — the hub set has no disabled label row).
   */
  disabled?: boolean
}

export interface RadioGroupProps {
  /**
   * The choices, in order. Each row's `label` also names its radio for
   * screen readers (hub labeling table).
   */
  options: RadioGroupOption[]
  /**
   * The selected option's `id`. `''` (or an id no option carries) starts the
   * group with NONE selected, which the hub allows ("A radio group can start
   * with one radio button selected, or none selected").
   */
  value: string
  /**
   * Called with the chosen option's `id`. Pressing the ALREADY-SELECTED
   * option calls nothing (the group can never deselect — hub
   * accessibility; see the header).
   */
  onChange?: (id: string) => void
  /**
   * The group's title — the hub's "The accessibility label for a group of
   * radio buttons is typically the same as its title". Announced as the
   * `radiogroup`'s name where the platform keeps a labeled group's children
   * (Android's RadioGroup class, macOS's radio group, web ARIA); nsh's iOS
   * layer turns any labeled view into ONE element, which would hide the rows,
   * so there the group stays unnamed and the caller's visible title carries
   * it.
   */
  label?: string
  /**
   * On the group; each row gets `${testID}-${id}` (or just `id` when
   * omitted).
   */
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/**
 * A single-select group of radios: `role="radiogroup"` with one
 * `role="radio"` row per option (the whole row — circle + label — is
 * the press host, per hub accessibility). Hover, focus and pressed all
 * paint the 40dp circle's state layer — the row itself has no
 * background. A ripple on the row would dye the label; the hub's state
 * layer is the circle (same piece the labelled radio uses).
 *
 * The group is ONE Tab stop (foundation/roving-focus): the selected row, else
 * the first enabled one, answers Tab; the arrows move the focus and select
 * (wrapping, skipping disabled rows), and Home/End reach the enabled ends
 * (hub accessibility: "Arrows: Moves focus and selects the previous or next
 * radio button. Wraps focus and selection between the first and last radio
 * buttons."). Every row keeps `role="radio"` + `accessibilityState.checked`.
 */
export function RadioGroup(props: RadioGroupProps) {
  /**
   * The group's rows read the same component token tree the bare Radio
   * does — bound once for the whole group (one context lookup).
   */
  const md = useMaterialTheme()
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  /**
   * The group's roving focus (foundation/roving-focus): ONE Tab stop — the
   * selected row, else the first enabled one — with the arrows moving the
   * keyboard focus and selecting, wrapping past the ends and skipping disabled
   * rows (hub radio-button accessibility: "Arrows: Moves focus and selects the
   * previous or next radio button. Wraps focus and selection between the first
   * and last radio buttons."). Home/End reach the enabled ends.
   *
   * PLATFORM LIMIT: the hub's Shift+Tab clause ("Shift+Tab instead focuses on
   * the last radio if none are selected") needs the entry direction, which nsh
   * does not expose: `focusable` is a boolean Tab stop with no tab-index or
   * direction channel (nsh types `focusable?: boolean`, `props.rs`
   * `focus_stop`). Both directions land on the group's one stop.
   */
  const roving = rovingFocus({
    count: () => props.options.length,
    orientation: 'vertical',
    disabled: index => props.options[index]?.disabled === true,
    initial: () => props.options.findIndex(option => option.id === props.value),
    onActivate: (index) => {
      const option = props.options[index]
      // Single-select, no deselect: the already-selected row reports nothing.
      if (option !== undefined && option.disabled !== true && option.id !== props.value)
        props.onChange?.(option.id)
    },
  })
  return (
    <View
      role="radiogroup"
      // The group's name (hub labeling).
      // PLATFORM LIMIT(iOS): nsh's iOS layer makes a labeled view ONE element
      // and `radiogroup` is not one of its container roles, so the label there
      // would hide the rows; the hub's "accessibility label for a group is
      // typically the same as its title" stays with the caller's visible title.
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
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the hover/focus/pressed signals and the
          // dot's animated values live for the row's lifetime.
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
          /**
           * The glyph circle's state layer while the ROW is pressed,
           * hovered or focused. The press host is the row; the layer
           * stays the 40dp circle (pressed wins, then the existing
           * hover-over-focus order).
           */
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

          // The row's roving-focus callbacks (one Tab stop per group, arrows
          // moving it) composed with the row's own focus signal.
          const rovingItem = roving.itemProps(index())

          return (
            <View
              role="radio"
              ref={rovingItem.ref}
              focusable={roving.isStop(index())}
              // ONE element per row on both platforms: the label inside it
              // is part of the control (nsh `accessible`).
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
                // Single-select, no deselect: an already-selected row is
                // a no-op (hub keyboard rule; material-web fires no
                // change event on a selected radio either).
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
              {/* The adjacent label: on-surface at body-large, never
                  dimming (the hub's adjacent-label rule). */}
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
