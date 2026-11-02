/**
 * MD3 Expressive radio button + radio group for nsh, rebuilt on the
 * token-data architecture (L1 component tokens ./tokens.ts +
 * ./tokens.json's non-color columns + sys.json → L2 ../../foundation/theme.ts →
 * this renderer; ../button/index.tsx is the reference implementation this
 * follows).
 *
 * ── Where every value comes from (tokens.ts/radio.json cite sources) ──
 * - The hub ships ONE set, md.comp.radio-button (26 tokens): the glyph
 *   (icon.size 20dp, stroke 2dp, dot 12dp→10dp rendered), its state
 *   layer (40dp circle) and the touch target (48dp). There is no
 *   Expressive size ladder and no label tokens — the adjacent label has
 *   a COLOR rule only (on-surface, never dimming); its body-large type
 *   and the 12/8 row gaps are pre-rebuild API values recorded in the
 *   JSON's behavior block.
 * - Colors: COMPONENT TOKENS (md.comp.radio-button.*) in
 *   ./tokens.ts — selected glyph = primary in EVERY state;
 *   unselected glyph = on-surface-variant resting, darkening to
 *   on-surface under hover/focus/press; disabled glyph = on-surface @0.38
 *   (hub = androidx). The pressed state layers are the set's one
 *   asymmetric pair: a selected radio layers ON-SURFACE, an unselected
 *   one layers PRIMARY (hover/focus layer with the icon color instead).
 *   The source deltas live in the token file's header.
 * - Motion: the dot is resident and springs in/out (selection pops,
 *   ./motion) — androidx animates the dot RADIUS on FastSpatial instead
 *   (delta recorded); the glyph color transitions on the default-effects
 *   approximation (androidx animateColorAsState DefaultEffects).
 *
 * ── Single press-feedback strategy (same as Button) ───────────────────
 * The PRESSED indication is the Material ink ripple: Android's native
 * `android.ripple` — for the bare Radio transcribed exactly from
 * androidx (borderless, radius = state-layer/2, a 40dp circle) — or the
 * ported ./ripple ink elsewhere, clipped by the host's own rounded
 * frame (overflow hidden). Hover/focus are flat state layers (the
 * 40dp circle's color at md.sys.state alphas): native
 * hoverStyle/focusStyle on the bare Radio's host; on a group row the
 * ROW is the press host (hub a11y: label-or-circle selection), so the
 * row's hover/focus signals paint the circle inside it. No state-layer
 * overlay children (CONVENTIONS.md); activeStyle carries nothing (the
 * ripple replaces the pressed layer).
 *
 * ── Selection semantics ───────────────────────────────────────────────
 * Single-select per hub accessibility: selecting one deselects the
 * others, and a group can never deselect — pressing an ALREADY-SELECTED
 * row is a no-op (onChange is not called; hub keyboard: "If already
 * selected, does nothing"; material-web fires no change event either).
 * A bare Radio reports every press (its caller owns the state; the
 * group enforces the rule). A11y roles follow the hub labeling table:
 * group = radiogroup, each row = radio labeled by its adjacent label
 * (upgraded from the legacy role=button + selected rows); the glyph is
 * hidden from accessibility inside rows.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (bodies run once per mount) — every token/props read sits
 * inside a JSX expression or an accessor closure; per-row state (the
 * ripple instance, the hover/focus signals, the dot's animated values)
 * lives inside the Each row, which persists across selection changes.
 */

import type { GestureResponderEvent } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/theme'

import type { RadioTokenContract } from './tokens'
import { createAnimatedValue, effect, platform, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { useMaterialTheme } from '../../foundation/material-theme'
import { EXIT_OVERLAY, springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  cornerRadius,

  hitSlopForTarget,
  springFrom,
  springTransition,

  typeStyleFrom,
  withAlpha,
} from '../../foundation/theme'
import { RADIO_TOKENS } from './tokens'
import data from './tokens.json'

export * from './tokens'

/**
 * Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 */
interface SizeData {
  icon: number
  stateLayer: number
  target: number
  strokeWidth: number
  dotSize: number
  dotRendered: number
}
interface BehaviorData {
  minTouchTarget: number
  rowHeight: number
  labelGap: number
  rowPadding: number
  rowShape: CornerToken
  labelType: TypeRole
}

const SIZES = data.size as unknown as SizeData
const BEHAVIOR = data.behavior as unknown as BehaviorData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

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
 * (scale + opacity, SPRING_FAST_EFFECTS — ./motion "selection pops")
 * when it selects and fades out over EXIT_OVERLAY when it deselects,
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
      dotScale.spring(1, springPresetFrom(md, 'fastEffects'))
      dotOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      dotScale.timing(0, EXIT_OVERLAY)
      dotOpacity.timing(0, EXIT_OVERLAY)
    }
  })
  return (
    <View
      accessibilityElementsHidden={props.hidden || undefined}
      style={{
        width: props.tokens.stateLayer.size(),
        height: props.tokens.stateLayer.size(),
        borderRadius: cornerRadius('full', props.tokens.stateLayer.size()),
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
          borderRadius: cornerRadius('full', props.tokens.icon.size()),
          borderWidth: SIZES.strokeWidth,
          borderColor: props.iconColor,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'borderColor',
          ...springTransition(springFrom(md, 'defaultEffects')),
        }}
      >
        {/* The dot: androidx draws 12dp nominal − half the stroke =
            10dp rendered (see radio.json dotRendered); always in the
            tree — opacity + scale carry the in/out. */}
        <View
          style={{
            width: SIZES.dotRendered,
            height: SIZES.dotRendered,
            borderRadius: cornerRadius('full', SIZES.dotRendered),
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
   * What screen readers read for the control. Defaults to "Radio": the
   * circle draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass the visible row's label.
   */
  accessibilityLabel?: string
  /** On the 40×40 press target (hitSlop lifts it to the 48dp minimum). */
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
 * A single radio button: the 40dp state-layer circle IS the press
 * host, lifted to the 48dp target with hitSlop. Pressed feedback per
 * the single ripple strategy — Android: androidx's exact unbounded
 * ripple (borderless, radius 20, selection-aware pressed color); other
 * platforms: the ported ink clipped by the circle. Hover/focus paint
 * the circle's state layer natively (hoverStyle/focusStyle) and drive
 * the glyph's interacted color through JS signals (child views cannot
 * react to the host's native state styles).
 */
export function Radio(props: RadioProps) {
  const ripple = createRipple()
  /**
   * The Radio's own component tokens (md.comp.radio-button.*), bound to
   * the nearest theme. Bound here, in the body, because a context lookup
   * happens once; an UNREGISTERED radio still renders from the defaults.
   */
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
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
   * onHoverOut must still run — it clears the ink origin).
   */
  const onHoverOut = () => {
    hovered.set(false)
    ripple.touchProps.onHoverOut()
  }
  const onTouchStart = (e: GestureResponderEvent) => {
    if (!props.disabled)
      ripple.touchProps.onTouchStart(e)
  }
  const onPressDown = () => {
    if (props.disabled)
      return
    pressed.set(true)
    ripple.touchProps.onPressDown()
  }
  const onPressUp = () => {
    pressed.set(false)
    ripple.touchProps.onPressUp()
  }

  return (
    <View
      role="radio"
      disabled={props.disabled}
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? 'Radio'}
      testID={props.testID}
      hitSlop={hitSlopForTarget(tokens.stateLayer.size(), tokens.stateLayer.size())}
      onPress={() => {
        if (!props.disabled)
          props.onChange?.()
      }}
      onTouchStart={onTouchStart}
      onHoverIn={() => hovered.set(true)}
      onHoverOut={onHoverOut}
      onHoverMove={ripple.touchProps.onHoverMove}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={onPressDown}
      onPressUp={onPressUp}
      onLayout={ripple.touchProps.onLayout}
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
        {
          width: tokens.stateLayer.size(),
          height: tokens.stateLayer.size(),
          borderRadius: cornerRadius('full', tokens.stateLayer.size()),
          alignItems: 'center',
          justifyContent: 'center',
          // Clips the (non-Android) ink at the circle.
          overflow: 'hidden',
        },
        props.style,
      ]}
      hoverStyle={{ backgroundColor: colors().hoverLayer }}
      focusStyle={{ backgroundColor: colors().focusLayer }}
    >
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
  /** The selected option's `id`. */
  value: string
  /**
   * Called with the chosen option's `id`. Pressing the ALREADY-SELECTED
   * option calls nothing (the group can never deselect — hub
   * accessibility; see the header).
   */
  onChange?: (id: string) => void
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
 * the press host, per hub accessibility). The pressed feedback is the
 * row's ripple (Android native at the selection-aware pressed alpha;
 * the ported ink clipped by the row's rounded frame elsewhere), and
 * the row's hover/focus signals paint the 40dp circle's state layer
 * inside it — the row itself carries no background layer (the state
 * layer belongs to the radio's circle).
 */
export function RadioGroup(props: RadioGroupProps) {
  /**
   * The group's rows read the same component token tree the bare Radio
   * does — bound once for the whole group (one context lookup).
   */
  const md = useMaterialTheme()
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  return (
    <View
      role="radiogroup"
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column' },
        props.style,
      ]}
    >
      <Each of={props.options} key={o => o.id}>
        {(o) => {
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the ripple instance, the hover/focus
          // signals and the dot's animated values live for the row's
          // lifetime.
          const ripple = createRipple()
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
           * The glyph circle's state layer while the ROW is hovered or
           * focused (the press host is the row; the layer is the
           * circle's).
           */
          const layerColor = () => {
            if (disabled())
              return undefined
            return hovered()
              ? colors().hoverLayer
              : focused()
                ? colors().focusLayer
                : undefined
          }

          const onHoverOut = () => {
            hovered.set(false)
            ripple.touchProps.onHoverOut()
          }
          const onTouchStart = (e: GestureResponderEvent) => {
            if (!disabled())
              ripple.touchProps.onTouchStart(e)
          }
          const onPressDown = () => {
            if (disabled())
              return
            pressed.set(true)
            ripple.touchProps.onPressDown()
          }
          const onPressUp = () => {
            pressed.set(false)
            ripple.touchProps.onPressUp()
          }

          return (
            <View
              role="radio"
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
              onTouchStart={onTouchStart}
              onHoverIn={() => hovered.set(true)}
              onHoverOut={onHoverOut}
              onHoverMove={ripple.touchProps.onHoverMove}
              onFocus={() => focused.set(true)}
              onBlur={() => focused.set(false)}
              onPressDown={onPressDown}
              onPressUp={onPressUp}
              onLayout={ripple.touchProps.onLayout}
              android={{
                // The row is the press host (segmented-button per-row
                // precedent): a bounded foreground ripple over the row
                // frame — the bare Radio keeps androidx's exact
                // unbounded circle ripple (see Radio above).
                ripple: { color: colors().pressedRipple, foreground: true },
              }}
              style={[
                {
                  minHeight: BEHAVIOR.rowHeight,
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: BEHAVIOR.labelGap,
                  paddingLeft: BEHAVIOR.rowPadding,
                  paddingRight: BEHAVIOR.rowPadding,
                  // The row's press silhouette; clips the ink.
                  borderRadius: cornerRadius(BEHAVIOR.rowShape, BEHAVIOR.rowHeight),
                  overflow: 'hidden',
                },
              ]}
            >
              {/* The pressed ink (non-Android): clipped by this row's
                  rounded frame; color = the selection-aware pressed
                  state layer. */}
              {IS_ANDROID
                ? null
                : ripple.ink(colors().pressedBase)}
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
                typeStyleFrom(md, BEHAVIOR.labelType),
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
