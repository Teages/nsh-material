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
import { computed, createAnimatedValue, effect, PanResponder, platform, signal, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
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
   * The hub's three icon configurations (switch/specs.md §Configurations):
   * omitted/`false` = "1. Without icons"; `"selected"` = "2. Icon on selected
   * switch" (a check in the on-handle only; the off-handle keeps its 16dp
   * rest and no glyph); `true` = "3. Icon on selected and unselected switch"
   * (the check on, the close off; both handles 24dp while showing). No glyph
   * is drawn while disabled.
   */
  icons?: boolean | 'selected'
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
 * Web hit-tests the border box (`elementFromPoint`). `hitSlop` never grows
 * that box, so the press host expands by [[switchWebOutset]] instead.
 */
const IS_WEB = platform.os === 'web'

/**
 * specs.md Focused › Focus indicator: 3dp secondary, 2dp outside the track.
 * The pinned `md.sys.state.focusIndicator` rows are null, so these are the
 * fallback when a theme has not assigned the token.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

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
 * The `"selected"` configuration shows the glyph only on the selected side,
 * so only the CHECKED handle takes the with-icon row there (the unselected
 * handle stays at its 16dp rest).
 */
function restHandleSize(
  tokens: ComponentTokenTree<SwitchTokenContract>,
  icons: boolean | 'selected' | undefined,
  checked: boolean,
): number {
  if (icons === true || (icons === 'selected' && checked))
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
  icons: boolean | 'selected' | undefined,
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
function travelWith(tokens: ComponentTokenTree<SwitchTokenContract>, icons: boolean | 'selected' | undefined): number {
  return CHECKED_OFFSET - restInset(tokens, restHandleSize(tokens, icons, true))
}

/**
 * The hover/focus state-layer circle over the handle. androidx draws the
 * thumb's state layer as an unbounded ripple of radius StateLayerSize / 2
 * (Switch.kt:194-196), so the circle is the `md.comp.switch.state-layer.size`
 * square (40dp, SwitchTokens.kt:110) centered on the constant handle box
 * (24dp): its inset is (box − size)/2 (−8dp here) and its radius size/2 (the
 * set's state-layer.shape = corner.full). Pure for the headless anatomy
 * test.
 */
export function stateLayerCircle(size: number, box: number): { size: number, inset: number, radius: number } {
  return {
    size,
    inset: (box - size) / 2,
    radius: size / 2,
  }
}

/** The drag offset: the press-start offset + the pointer delta, clamped to the track. */
export function switchDragOffset(start: number, delta: number, max: number): number {
  return Math.min(max, Math.max(0, start + delta))
}

/**
 * The drag-to-toggle rule: releasing past the MIDPOINT of the handle travel
 * selects on, otherwise off. Velocity-free — the hub publishes no velocity
 * rule, so the family uses the positional midpoint (house decision).
 */
export function switchDragTarget(offset: number, max: number): boolean {
  return offset > max / 2
}

/**
 * The MD3 switch: a 52×32 full-round track with a spring-animated handle,
 * rebuilt on the token stack (see the header).
 *
 * The track IS the press host — role="switch" (its accessibility role).
 * Native lifts it to the 48dp target with hitSlop. Web hit-tests the border
 * box, so there the host grows by `switchWebOutset` and negative margins keep
 * the margin box on the 52×32 track; the painted track and the focus ring
 * stay on that visual face. The track does NOT clip its children
 * (the 40dp hover/focus halo at the handle must extend past it, like
 * androidx's unbounded thumb ripple); the pressed ink lives in its own
 * absolute, rounded, clipping layer instead. The handle renders inside it as
 * a constant 24dp slot whose translateX springs between the
 * androidx-derived offsets; every visual diameter — the 16dp unselected
 * rest, the 24dp selected/with-icon rest and the 28dp press — is that box
 * times ONE center-origin scale (androidx's single size Animatable), so
 * no pair of animations ever fights over the size and the handle never
 * exceeds the official 28dp pressed maximum.
 */
/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel for
 * a line outside the border). Thickness and offset fall back to the specs.md
 * 3dp / 2dp rows while the pinned sys values are null; a theme that assigns
 * the tokens wins. A non-positive thickness draws nothing.
 */
export function switchFocusIndicator(
  tokens: ComponentTokenTree<SwitchTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = tokens.focus.indicator.offset() ?? FOCUS_RING_OFFSET
  if (thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * How far a track must grow on every side to meet the 48dp target.
 * `hitSlopForTarget`'s symmetric slop: the 32dp track → 8dp, so the border
 * box is at least 48×48 (a 52×32 track becomes 68×48). Zero when the track
 * already meets the target on its shorter side.
 */
export function switchTargetOutset(width: number, height: number): number {
  return hitSlopForTarget(width, height) ?? 0
}

/**
 * [[switchTargetOutset]] on web, where `hitSlop` does not grow the border box
 * `elementFromPoint` uses. Zero off web (native keeps `hitSlop`). Negative
 * margins of this outset keep the margin box on the 52×32 track.
 */
function switchWebOutset(width: number, height: number): number {
  if (!IS_WEB)
    return 0
  return switchTargetOutset(width, height)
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
  // Whether a pointer drag currently owns the handle offset (#2); the slide
  // effect below yields to it.
  const dragging = signal(false)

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
    ? travelWith(tokens, props.icons)
    : 0)
  // The handle's visual diameter — the constant box times ONE scale, the
  // single size owner (androidx's sizeAnim: pressed 28 > checked/with-icon
  // 24 > unselected 16; SnapSpec while pressed, the spring otherwise).
  // Mounted at its rest scale, so nothing moves on mount.
  const handleScale = createAnimatedValue(
    scaleFor(tokens, props.icons, restHandleSize(tokens, props.icons, !!props.checked)),
  )
  effect(() => {
    const motion = switchMotion(md)
    const target = props.checked
      ? travelWith(tokens, props.icons)
      : 0
    if (dragging()) {
      // The pointer owns the offset while dragged (onTouchMove sets it
      // directly); the release springs from where the finger left it.
      return
    }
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
      scaleFor(tokens, props.icons, restHandleSize(tokens, props.icons, !!props.checked)),
      motion.toggle,
    )
  })

  // The icon configuration (switch/specs.md §Configurations). Config 3
  // (`icons`) mounts BOTH glyph layers; config 2 (`icons="selected"`) mounts
  // only the check layer, so the off-handle has no glyph at all — that
  // conditional mount is what makes the configuration rule observable
  // without reading pixels (the glyphs are Canvas); config 1 mounts neither.
  const showOnIcon = () => props.icons === true || props.icons === 'selected'
  const showOffIcon = () => props.icons === true
  // The crossfade: the resident layers trade places on the fast-effects
  // spring; both fade while disabled. Values start from the mount state.
  const onIconOpacity = createAnimatedValue(
    showOnIcon() && !props.disabled && !!props.checked
      ? 1
      : 0,
  )
  const offIconOpacity = createAnimatedValue(
    showOffIcon() && !props.disabled && !props.checked
      ? 1
      : 0,
  )
  effect(() => {
    const motion = switchMotion(md)
    onIconOpacity.spring(
      showOnIcon() && !props.disabled && props.checked
        ? 1
        : 0,
      motion.icon,
    )
    offIconOpacity.spring(
      showOffIcon() && !props.disabled && !props.checked
        ? 1
        : 0,
      motion.icon,
    )
  })

  /**
   * The hover/focus state layer is a CIRCLE on the handle (the hub's
   * accessibility page: "When hovered (in both on and off states), the hover
   * area grows, providing a visual cue that the handle is interactive";
   * androidx paints it on the thumb as a ripple of radius StateLayerSize/2,
   * Switch.kt:194-196), not a blend over the whole track. It sits centered on
   * the constant handle box and follows the handle's translateX; the pressed
   * state uses the ink/ripple instead.
   */
  const layerCircle = () =>
    stateLayerCircle(tokens.stateLayer.size(), restHandleSize(tokens, props.icons, true))
  const stateLayerVisible = () =>
    !props.disabled && !pressed() && (hovered() || focused())
  const stateLayerColor = () => focused()
    ? withAlpha(colors().focusLayer, colors().focusLayerOpacity)
    : withAlpha(colors().hoverLayer, colors().hoverLayerOpacity)

  // Drag state (the hub's "When tapped or dragged, the handle size grows";
  // androidx is tap-only — `enableDragIndication = false`, Switch.kt:163 — so
  // dragging is the design page over the pinned precedent). nsh's
  // PanResponder is the library's pointer-drag channel (the Slider's own
  // pattern): it ignores touch-down, claims a horizontal move past the 6pt
  // axis lock (so a vertical scroll starting on the switch keeps the touch),
  // and its grant cancels the press — so a drag leaves no press-suppression
  // flag behind for the next keyboard activation (the previous raw
  // onTouchMove path had to swallow a delayed release press and could
  // swallow the next Space; the responder has no such state).
  let dragStartChecked = false
  let dragStartOffset = 0
  const maxTravel = () => travelWith(tokens, props.icons)
  const dragResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) =>
      !props.disabled && Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => {
      dragStartChecked = !!props.checked
      dragStartOffset = props.checked
        ? maxTravel()
        : 0
      dragging.set(true)
      // The handle grows for the whole drag (the hub's feedback).
      pressed.set(true)
      handleScale.set(scaleFor(tokens, props.icons, tokens.pressed.handle.height()))
    },
    onPanResponderMove: (_, g) => {
      x.set(switchDragOffset(dragStartOffset, g.dx, maxTravel()))
    },
    onPanResponderRelease: (_, g) => {
      const final = switchDragOffset(dragStartOffset, g.dx, maxTravel())
      const target = switchDragTarget(final, maxTravel())
      dragging.set(false)
      pressed.set(false)
      if (target !== dragStartChecked)
        props.onChange?.(target)
    },
    onPanResponderTerminate: () => {
      dragging.set(false)
      pressed.set(false)
    },
  })

  /**
   * The painted track (border, fill, handle). On web it is inset inside the
   * expanded press host; elsewhere it IS the host.
   */
  const trackChrome = () => ({
    borderRadius: cornerRadiusFrom(md, tokens.track.shape(), tokens.track.height()),
    borderWidth: tokens.track.outline.width(),
    borderColor: colors().trackOutline ?? 'transparent',
    backgroundColor: colors().track,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    transitionProperty: 'backgroundColor, borderColor',
    ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
  })
  const outset = () => switchWebOutset(tokens.track.width(), tokens.track.height())

  return (
    <View
      role="switch"
      disabled={props.disabled}
      // The pan responder claims a horizontal drag; its grant cancels the
      // press, so no release Press follows a drag (the Slider's contract).
      {...dragResponder.panHandlers}
      onPress={() => {
        if (props.disabled)
          return
        // A drag owns the release; a keyboard activation (no touch) lands
        // here directly and always toggles.
        if (dragging())
          return
        props.onChange?.(!props.checked)
      }}
      accessibilityState={{ checked: !!props.checked, disabled: !!props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? 'Switch'}
      hitSlop={outset() > 0
        ? undefined
        : hitSlopForTarget(tokens.track.width(), tokens.track.height())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (props.disabled)
          return
        const o = outset()
        if (o === 0) {
          ripple.touchProps.onTouchStart(e)
          return
        }
        // The ink is laid out in the 52×32 track, inside the expanded host.
        ripple.touchProps.onTouchStart({
          ...e,
          locationX: e.locationX - o,
          locationY: e.locationY - o,
        })
      }}
      onMouseMove={() => {
        if (!hovered())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onPressDown={(e) => {
        if (!props.disabled) {
          const o = outset()
          if (o === 0) {
            ripple.touchProps.onPressDown(e)
          }
          else {
            ripple.touchProps.onPressDown({
              ...e,
              position: e.position
                ? { x: e.position.x - o, y: e.position.y - o }
                : e.position,
            })
          }
          pressed.set(true)
          // androidx presses with SnapSpec: the pressed size and the
          // pressed offset land at once (ThumbNode's pressed measure
          // targets). The center-origin scale reproduces the pressed
          // bounds from the rest position: off 2..30, on 22..50 in track
          // coordinates.
          x.set(props.checked
            ? travelWith(tokens, props.icons)
            : 0)
          handleScale.set(scaleFor(tokens, props.icons, tokens.pressed.handle.height()))
        }
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp()
        // A plain press clears the pressed geometry and lets onPress toggle;
        // a granted drag already decided in the pan release. The pressed-aware
        // effect owns both springs.
        pressed.set(false)
      }}
      onLayout={outset() > 0
        ? undefined
        : ripple.touchProps.onLayout}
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
        (() => {
          const width = tokens.track.width()
          const height = tokens.track.height()
          const o = outset()
          // accessibility.md Cursor: a hand pointer while the control can be used.
          const cursor = props.disabled ? 'default' as const : 'pointer' as const
          if (o === 0) {
            return {
              width,
              height,
              cursor,
            }
          }
          // Border box meets the 48dp target. Negative margins keep the
          // margin box on the 52×32 track so neighboring rows do not move.
          return {
            width: width + o * 2,
            height: height + o * 2,
            marginTop: -o,
            marginRight: -o,
            marginBottom: -o,
            marginLeft: -o,
            cursor,
            // The spec ring is drawn on the visual track, not this hit box.
            outlineStyle: 'none' as const,
          }
        })(),
        props.style,
      ]}
      // No whole-track hover/focus blend: the state layer is the circle on
      // the handle (androidx paints it on the thumb). Native draws the focus
      // ring on this box (it is the track). Web draws it on the visual face.
      hoverStyle={props.disabled
        ? undefined
        : { cursor: 'pointer' }}
      activeStyle={props.disabled
        ? undefined
        : { cursor: 'pointer' }}
      // The ring is the KEYBOARD cue (`focus-visible:`). Native draws it on
      // this box (it IS the track); web draws it on the visual face below,
      // because the host is the 48dp hit box and the ring must follow the
      // 52×32 pill.
      focusVisibleStyle={outset() > 0
        ? undefined
        : switchFocusIndicator(tokens)}
    >
      {/* The painted track. On web it sits inside the expanded hit box so the
          52×32 pill does not stretch to the 48dp target; elsewhere it fills
          the host. pointerEvents none on web lets the host own the hit. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={outset() > 0
          ? ripple.touchProps.onLayout
          : undefined}
        style={outset() > 0
          ? {
              position: 'absolute',
              top: outset(),
              right: outset(),
              bottom: outset(),
              left: outset(),
              pointerEvents: 'none',
              ...trackChrome(),
            }
          : {
              width: tokens.track.width(),
              height: tokens.track.height(),
              ...trackChrome(),
            }}
      >
        {/* The pressed ink (non-Android) — inside its own clip layer. The
          ROOT no longer clips (`overflow` removed): the 40dp hover/focus halo
          at the handle must extend past the 24dp handle and the 32dp track,
          matching androidx's unbounded thumb ripple (Switch.kt:176-197
          `ripple(bounded = false, radius = StateLayerSize / 2)`), and nsh
          clips children ONLY via the style's overflow switch (core
          measure.rs:165 `overflow_hidden`, style.rs:3670 K::Overflow) — a
          background/border radius does not clip by itself. This absolute
          layer (the track's radius, the border-box inset) restores exactly the
          old ink clip; nothing else in the root needs one. */}
        {IS_ANDROID
          ? null
          : (
              <View
                testID={props.testID
                  ? `${props.testID}-ink`
                  : undefined}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  top: -tokens.track.outline.width(),
                  left: -tokens.track.outline.width(),
                  right: -tokens.track.outline.width(),
                  bottom: -tokens.track.outline.width(),
                  borderRadius: cornerRadiusFrom(md, tokens.track.shape(), tokens.track.height()),
                  overflow: 'hidden',
                }}
              >
                {ripple.ink(colors().stateLayer)}
              </View>
            )}
        {/* The handle slot: the constant 24dp box the slide owns —
          marginLeft = restInset(box) − outlineWidth in border-box
          coordinates; the springing translateX moves the circle and the
          icons together (checked offset lands the RIGHT edge per androidx
          ThumbNode: box left edge 4 + travel 20 = 24). A constant box is
          what lets ONE scale own every visual diameter (HANDLE_BOX). */}
        <View
          accessibilityElementsHidden
          style={{
            marginLeft: restInset(tokens, restHandleSize(tokens, props.icons, true)) - tokens.track.outline.width(),
            width: restHandleSize(tokens, props.icons, true),
            height: restHandleSize(tokens, props.icons, true),
            transform: [
              { translateX: x },
            ],
          }}
        >
          {/* The hover/focus state-layer circle (40dp from the token row),
            centered on the constant handle box and riding the slot's
            translateX with the handle. Decorative. The root does NOT clip, so
            the halo extends past the 24dp handle and the 32dp track like
            androidx's unbounded thumb ripple (Switch.kt:176-197); only an
            ancestor that itself clips (a Scroll/List viewport or any
            overflow-hidden container) can bound it. */}
          {stateLayerVisible()
            ? (
                <View
                  testID={props.testID
                    ? `${props.testID}-state-layer`
                    : undefined}
                  accessibilityElementsHidden
                  style={{
                    position: 'absolute',
                    left: layerCircle().inset,
                    top: layerCircle().inset,
                    width: layerCircle().size,
                    height: layerCircle().size,
                    borderRadius: cornerRadiusFrom(md, tokens.stateLayer.shape(), layerCircle().size),
                    backgroundColor: stateLayerColor(),
                    pointerEvents: 'none',
                  }}
                />
              )
            : null}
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
              borderRadius: cornerRadiusFrom(md, tokens.handle.shape(), restHandleSize(tokens, props.icons, true)),
              backgroundColor: colors().handle,
              transform: [
                { scale: handleScale },
              ],
              transitionProperty: 'backgroundColor',
              ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
            }}
          />
          {/* On/off icons — resident absolute layers (no layout footprint;
            each centers in the slot, so the scale never resizes the glyph
            — androidx keeps the icon 16dp at every handle size), trading
            places on the fast-effects spring; both fade while disabled.
            The CHECK layer exists in configurations 2 and 3, the CLOSE layer
            only in configuration 3 — so the selected-only configuration has
            no glyph layer on the off handle at all (the anatomy that makes
            the rule observable headlessly). Decorative (hidden from a11y). */}
          {showOnIcon()
            ? (
                <View
                  testID={props.testID
                    ? `${props.testID}-icon-on`
                    : undefined}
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
              )
            : null}
          {showOffIcon()
            ? (
                <View
                  testID={props.testID
                    ? `${props.testID}-icon-off`
                    : undefined}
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
              )
            : null}
        </View>
      </View>
      {outset() > 0 && focused() && !props.disabled
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                position: 'absolute',
                top: outset(),
                right: outset(),
                bottom: outset(),
                left: outset(),
                borderRadius: cornerRadiusFrom(md, tokens.track.shape(), tokens.track.height()),
                pointerEvents: 'none',
                // A projected frame, not a stop: it cannot carry
                // `focusVisibleStyle`, so the control's `focused` gate stands in
                // for it (on the web `onFocus` IS the keyboard's focus).
                ...switchFocusIndicator(tokens),
              }}
            />
          )
        : null}
    </View>
  )
}
