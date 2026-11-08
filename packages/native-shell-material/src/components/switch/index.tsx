/**
 * MD3 switch: a 52×32 full-round track with a spring-animated handle, icons in
 * both handles, and the hub's per-state track/handle colors.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Switch.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SwitchTokens.kt
 */

import type { ViewStyle } from 'nsh'

import type { SpringPreset } from '../../foundation/motion'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SwitchTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, platform, signal, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { SWITCH_TOKENS } from './tokens'

export * from './tokens'

export interface SwitchProps {
  /**
   * Whether the switch is on (controlled: the caller owns the state and
   * flips it from `onChange`, like Button's contract; defaults false).
   */
  checked?: boolean
  /** Called with the next state when pressed. */
  onChange?: (next: boolean) => void
  /**
   * Shows the state icons — the hub's "Icon on selected and unselected
   * switch" configuration: a 16dp check in the on-handle and a 16dp close
   * in the off-handle (both handles 24dp while showing); neither while
   * disabled.
   */
  icons?: boolean
  /** Takes no presses and shows the disabled colors. */
  disabled?: boolean
  /**
   * What screen readers read for the control. Defaults to "Switch": the
   * track draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass the visible row's label
   * ("Wi-Fi", …) per the hub's labeling guidance.
   */
  accessibilityLabel?: string
  /** On the press target (the track). */
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

const TRACK_HEIGHT = 32
/**
 * The handle's LAYOUT box: the selected/with-icon rest diameter (24dp) —
 * the largest rest size. nsh AnimatedValues cannot bind width/height, so the
 * box stays constant and every visual diameter (16dp unselected rest, 24dp
 * selected/with-icon rest, 28dp pressed) is this box times ONE scale
 * AnimatedValue — androidx ThumbNode's single size Animatable (pressed >
 * checked > unchecked targets, SnapSpec while pressed, the spring
 * otherwise). Two animating sizes multiplied together are what made the
 * release grow past the official 28dp maximum.
 */
const HANDLE_BOX = 24
/** androidx maxBound: (52 − 24) − 4 = 24 in the track's coordinates. */
const CHECKED_OFFSET = 24

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The state a resolver call resolves. Precedence mirrors the engine's
 * state-style order: disabled first, then pressed > focused > hovered.
 */
export interface SwitchColorState {
  checked?: boolean
  disabled?: boolean
  hovered?: boolean
  focused?: boolean
  pressed?: boolean
}

/**
 * The colors of a Switch for an interaction/value state, read from the
 * component token tree (md.comp.switch.*) — `null` outline = not drawn (the
 * set has no selected-outline token). `tokens` defaults to the tree of the
 * nearest theme scope (an unregistered switch still resolves its defaults);
 * the component passes the tree it bound in its body. Exported because the
 * headless tests can only read TEXT spans (spanStyle) and the switch renders
 * none — the fixture binds probe Texts to this same resolver; the CDP probe
 * is the visual cross-check. Pure data:
 * call it inside JSX/computed when it must be reactive.
 */
export function switchColors(
  state: SwitchColorState,
  tokens: ComponentTokenTree<SwitchTokenContract>,
): {
  /**
   * The track: also the hover/focus `blend(...)` input and the ripple
   * chain's input — static.
   */
  track: string
  /**
   * The unselected track's border — consumed only by View `borderColor`
   * (animated-capable; null when the track draws none).
   */
  trackOutline: AnimatedColor | null
  /** The handle child's View `backgroundColor` (animated-capable). */
  handle: AnimatedColor
  /** The state icons' color — the Icon's static Canvas paint. */
  icon: string
  /** The active interaction row's state-layer color (the ink base). */
  stateLayer: string
  stateLayerOpacity: number
  /**
   * The hover row — track `blend(...)` color + sys opacity, both as
   * tokens so a themed override reaches the composite.
   */
  hoverLayer: string
  hoverLayerOpacity: number
  focusLayer: string
  focusLayerOpacity: number
  /** The pressed row — the ink/Android-ripple input. */
  pressedLayer: string
  pressedLayerOpacity: number
} {
  const checked = state.checked ?? false
  const enabled = checked ? tokens.selected : tokens.unselected
  if (state.disabled) {
    const d = checked ? tokens.disabled.selected : tokens.disabled.unselected
    const trackOpacity = tokens.disabled.track.opacity()
    const trackOutline = d.track.outline.color()
    return {
      // The hub's shared disabled.track.opacity composites the side track
      // color; the unselected outline takes the same alpha (androidx).
      track: withAlpha(d.track.color(), trackOpacity),
      trackOutline:
        trackOutline === null
          ? null
          : withAlpha(trackOutline, trackOpacity),
      handle: withAlpha(d.handle.color(), d.handle.opacity()),
      icon: withAlpha(d.icon.color(), d.icon.opacity()),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness from the enabled hover row.
      stateLayer: enabled.hover.stateLayer.color(),
      stateLayerOpacity: enabled.hover.stateLayer.opacity(),
      hoverLayer: enabled.hover.stateLayer.color(),
      hoverLayerOpacity: enabled.hover.stateLayer.opacity(),
      focusLayer: enabled.focus.stateLayer.color(),
      focusLayerOpacity: enabled.focus.stateLayer.opacity(),
      pressedLayer: enabled.pressed.stateLayer.color(),
      pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
    }
  }
  const active = state.pressed
    ? enabled.pressed
    : state.focused
      ? enabled.focus
      : state.hovered
        ? enabled.hover
        : null
  const handle = active === null
    ? enabled.handle.color()
    : active.handle.color()
  const trackOutline = active === null
    ? enabled.track.outline.color()
    : active.track.outline.color()
  return {
    track: active === null
      ? enabled.track.color()
      : active.track.color(),
    trackOutline,
    handle,
    icon: active === null
      ? enabled.icon.color()
      : active.icon.color(),
    stateLayer: (active ?? enabled.hover).stateLayer.color(),
    stateLayerOpacity: (active ?? enabled.hover).stateLayer.opacity(),
    hoverLayer: enabled.hover.stateLayer.color(),
    hoverLayerOpacity: enabled.hover.stateLayer.opacity(),
    focusLayer: enabled.focus.stateLayer.color(),
    focusLayerOpacity: enabled.focus.stateLayer.opacity(),
    pressedLayer: enabled.pressed.stateLayer.color(),
    pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
  }
}

/**
 * The handle's resting diameter from the token tree for a value + icons
 * configuration (the spec's with-icon / selected / unselected handle rows).
 */
function restHandleSize(
  tokens: ComponentTokenTree<SwitchTokenContract>,
  icons: boolean,
  checked: boolean,
): number {
  if (icons)
    return tokens.withIcon.handle.height()
  return checked
    ? tokens.selected.handle.height()
    : tokens.unselected.handle.height()
}

/**
 * The scale that renders `diameter` out of the constant handle box: the
 * unselected rest 16/24, the pressed 28/24, or 1 for the box-sized rests.
 */
function scaleFor(
  tokens: ComponentTokenTree<SwitchTokenContract>,
  icons: boolean,
  diameter: number,
): number {
  return diameter / restHandleSize(tokens, icons, true)
}

/** The track's rest inset for a handle size (androidx thumbPaddingStart). */
function restInset(tokens: ComponentTokenTree<SwitchTokenContract>, handleSize: number): number {
  return (tokens.track.height() - handleSize) / 2
}

/**
 * The handle's travel: androidx's checked offset minus the rest inset of
 * the constant 24dp box (24 − 4 = 20), so the springing translateX lands
 * the box on the checked geometry (24..48, right edge inset 4): the
 * unselected rest shrinks about the box's own center (8 + (24−16)/2 = left
 * edge 8 ✓) and the pressed size grows about it (4 − (28−24)/2 = left
 * edge 2 ✓). Exported for the headless geometry pins (the switchColors
 * evidence-boundary pattern).
 */
export function travel(): number {
  return CHECKED_OFFSET - (TRACK_HEIGHT - HANDLE_BOX) / 2
}

/**
 * Scope-aware travel: the same offset math over the token tree the
 * component bound, so themed handle/track sizes move the handle correctly.
 */
function travelWith(tokens: ComponentTokenTree<SwitchTokenContract>, icons: boolean): number {
  return CHECKED_OFFSET - restInset(tokens, restHandleSize(tokens, icons, true))
}

/**
 * The MD3 switch: a 52×32 full-round track with a spring-animated handle,
 * rebuilt on the token stack (see the header).
 *
 * The track IS the press host — role="switch" (its accessibility role),
 * hitSlop-lifted to the 48dp target, overflow hidden so the pressed ink
 * clips to the track's own rounded frame. The handle renders inside it as
 * a constant 24dp slot whose translateX springs between the
 * androidx-derived offsets; every visual diameter — the 16dp unselected
 * rest, the 24dp selected/with-icon rest and the 28dp press — is that box
 * times ONE center-origin scale (androidx's single size Animatable), so
 * no pair of animations ever fights over the size and the handle never
 * exceeds the official 28dp pressed maximum.
 */
/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel for
 * a line outside the border). The thickness/offset VALUES are absent from both
 * pinned snapshots (sys.json `focusIndicator` note), so the defaults read
 * `null` and no ring is drawn — the focus state layer remains the cue. A theme
 * that assigns `comp.switch.focus.indicator.thickness` / `.offset` gets a real
 * ring here: the channel is wired, not an inert null.
 */
export function switchFocusIndicator(
  tokens: ComponentTokenTree<SwitchTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The Switch's motion specs in the reading theme scope: the toggle slide
 * (fast spatial) and the icon crossfade (fast effects). The renderer calls
 * this at each animation setup, so `md.sys.motion.spring.*` overrides reach
 * the actual springs; exported so the scope contract is testable.
 */
export function switchMotion(md: BaseTheme): { toggle: SpringPreset, icon: SpringPreset } {
  return {
    toggle: springPresetFrom(md, 'fastSpatial'),
    icon: springPresetFrom(md, 'fastEffects'),
  }
}

export function Switch(props: SwitchProps) {
  const ripple = createRipple()
  /**
   * The Switch's own component tokens (md.comp.switch.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED switch still renders from the defaults.
   */
  const tokens = useCompTokens<SwitchTokenContract>('switch', SWITCH_TOKENS)
  // The reading scope: the motion springs are read from it at each animation
  // setup, so a sys.motion.spring override reaches the real toggle.
  const md = useMaterialTheme()
  // Interaction signals for the CHILD handle's per-state colors (the
  // track's own hover/focus blends are native state styles; a child
  // cannot follow the host's native states). Ripple composes its own
  // handlers with these.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  // All colors for one state, resolved once (reactive: re-reads on
  // value/disabled/interaction/theme changes inside the JSX below).
  const colors = computed(() =>
    switchColors(
      {
        checked: props.checked,
        disabled: props.disabled,
        hovered: hovered(),
        focused: focused(),
        pressed: pressed(),
      },
      tokens,
    ),
  )

  // The handle slide (androidx: FastSpatial on a checked change). The
  // first run restates the mount state, so nothing moves on mount.
  const x = createAnimatedValue(props.checked
    ? travelWith(tokens, !!props.icons)
    : 0)
  // The handle's visual diameter — the constant box times ONE scale, the
  // single size owner (androidx's sizeAnim: pressed 28 > checked/with-icon
  // 24 > unselected 16; SnapSpec while pressed, the spring otherwise).
  // Mounted at its rest scale, so nothing moves on mount.
  const handleScale = createAnimatedValue(
    scaleFor(tokens, !!props.icons, restHandleSize(tokens, !!props.icons, !!props.checked)),
  )
  effect(() => {
    const motion = switchMotion(md)
    const target = props.checked
      ? travelWith(tokens, !!props.icons)
      : 0
    if (pressed()) {
      // androidx keeps the pressed geometry while the finger is down
      // (ThumbNode: pressed size target 28, offset snapped to the pressed
      // bound): a value flip under the finger only re-snaps the slide.
      x.set(target)
      return
    }
    void springTo(x, target, motion.toggle)
    void springTo(
      handleScale,
      scaleFor(tokens, !!props.icons, restHandleSize(tokens, !!props.icons, !!props.checked)),
      motion.toggle,
    )
  })

  // The on/off icon crossfade: resident layers trading places on the
  // fast-effects spring; both fade out while disabled or without icons.
  // Values start from the mount state, so mounting doesn't flash.
  const onIconOpacity = createAnimatedValue(
    !!props.icons && !props.disabled && !!props.checked
      ? 1
      : 0,
  )
  const offIconOpacity = createAnimatedValue(
    !!props.icons && !props.disabled && !props.checked
      ? 1
      : 0,
  )
  effect(() => {
    const show = !!props.icons && !props.disabled
    const motion = switchMotion(md)
    onIconOpacity.spring(show && props.checked
      ? 1
      : 0, motion.icon)
    offIconOpacity.spring(show && !props.checked
      ? 1
      : 0, motion.icon)
  })

  // UNIMPLEMENTED(behavior): the hover/focus state layer as a 40dp circle AT THE HANDLE (androidx's thumb draws an unbounded ripple of radius StateLayerSize/2; this switch blends the state layer over the whole track and the hub's `md.comp.switch.state-layer.size` row has no consumer) — .agents/skills/material-design/references/components/switch/accessibility.md "When hovered (in both on and off states), the hover area grows, providing a visual cue that the handle is interactive."
  /**
   * The flat state-layer composite for the track's hover/focus styles: the
   * interaction row's color over the track color (for the selected switch
   * the set makes the layer = the track color, so the blend is the no-op the
   * spec defines — the handle carries the feedback).
   */
  const trackLayerBackground = (layer: string, opacity: number): string =>
    layer === colors().track
      ? colors().track
      : blend(colors().track, layer, opacity)

  return (
    <View
      role="switch"
      disabled={props.disabled}
      onPress={() => {
        if (!props.disabled)
          props.onChange?.(!props.checked)
      }}
      accessibilityState={{ checked: !!props.checked, disabled: !!props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? 'Switch'}
      hitSlop={hitSlopForTarget(tokens.track.width(), tokens.track.height())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (!props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onMouseMove={() => {
        if (!hovered())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      // UNIMPLEMENTED(behavior): dragging the switch (the handle growing while dragged, and drag-to-toggle) — .agents/skills/material-design/references/components/switch/accessibility.md "When tapped or dragged, the handle size grows, providing interaction feedback." androidx's Switch is tap-only (`toggleable`, its ripple passes `enableDragIndication = false`), so this is the hub over the pinned precedent.
      onPressDown={(e) => {
        if (!props.disabled) {
          ripple.touchProps.onPressDown(e)
          pressed.set(true)
          // androidx presses with SnapSpec: the pressed size and the
          // pressed offset land at once (ThumbNode's pressed measure
          // targets). The center-origin scale reproduces the pressed
          // bounds from the rest position: off 2..30, on 22..50 in track
          // coordinates.
          x.set(props.checked
            ? travelWith(tokens, !!props.icons)
            : 0)
          handleScale.set(scaleFor(tokens, !!props.icons, tokens.pressed.handle.height()))
        }
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp()
        pressed.set(false)
        // The release glides back (androidx springs with FastSpatial);
        // the pressed-aware effect above owns both springs, and reduced
        // motion lands them at once.
      }}
      onLayout={ripple.touchProps.onLayout}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      android={{
        ripple: {
          // The pressed state-layer color per state (primary selected /
          // on-surface unselected) at the sys pressed alpha.
          color: withAlpha(colors().pressedLayer, colors().pressedLayerOpacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          width: tokens.track.width(),
          height: tokens.track.height(),
          borderRadius: cornerRadiusFrom(md, tokens.track.shape(), tokens.track.height()),
          borderWidth: tokens.track.outline.width(),
          borderColor: colors().trackOutline ?? 'transparent',
          backgroundColor: colors().track,
          flexDirection: 'row',
          alignItems: 'center',
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
          overflow: 'hidden',
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: trackLayerBackground(colors().hoverLayer, colors().hoverLayerOpacity),
      }}
      focusStyle={{
        backgroundColor: trackLayerBackground(colors().focusLayer, colors().focusLayerOpacity),
        ...switchFocusIndicator(tokens),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded
          frame (overflow:hidden above); color = the pressed state-layer
          color (a no-op blend on the selected track, per the set). */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
      {/* The handle slot: the constant 24dp box the slide owns —
          marginLeft = restInset(box) − outlineWidth in border-box
          coordinates; the springing translateX moves the circle and the
          icons together (checked offset lands the RIGHT edge per androidx
          ThumbNode: box left edge 4 + travel 20 = 24). A constant box is
          what lets ONE scale own every visual diameter (HANDLE_BOX). */}
      <View
        accessibilityElementsHidden
        style={{
          marginLeft: restInset(tokens, restHandleSize(tokens, !!props.icons, true)) - tokens.track.outline.width(),
          width: restHandleSize(tokens, !!props.icons, true),
          height: restHandleSize(tokens, !!props.icons, true),
          transform: [
            { translateX: x },
          ],
        }}
      >
        {/* The handle circle, inset 0 in the slot: the center-origin scale
            spreads every diameter about the slot's center — 16/24
            unselected rest, 24 selected rest, 28 pressed — landing the
            official rest insets (8) and pressed bounds (off 2..30, on
            22..50 in track coordinates) exactly. */}
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: cornerRadiusFrom(md, tokens.handle.shape(), restHandleSize(tokens, !!props.icons, true)),
            backgroundColor: colors().handle,
            transform: [
              { scale: handleScale },
            ],
            transitionProperty: 'backgroundColor',
            ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
          }}
        />
        {/* UNIMPLEMENTED(variant): the icon on the SELECTED switch alone (the hub's configuration 2 of 3 — `icons` shows the check and the close together, its configurations 1 and 3) — .agents/skills/material-design/references/components/switch/specs.md "Configurations 1. Without icons 2. Icon on selected switch 3. Icon on selected and unselected switch" */}
        {/* On/off icons — resident absolute layers (no layout footprint;
            each centers in the slot, so the scale never resizes the glyph
            — androidx keeps the icon 16dp at every handle size), trading
            places on the fast-effects spring; both fade while disabled or
            without icons. Decorative (hidden from accessibility). */}
        <View
          accessibilityElementsHidden
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: onIconOpacity,
          }}
        >
          <Icon name="check" size={tokens.selected.icon.size()} color={colors().icon} />
        </View>
        <View
          accessibilityElementsHidden
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: offIconOpacity,
          }}
        >
          <Icon name="close" size={tokens.unselected.icon.size()} color={colors().icon} />
        </View>
      </View>
    </View>
  )
}
