/**
 * MD3 switch: a 52×32 full-round track with a spring-animated handle, icons in
 * both handles, and the hub's per-state track/handle colors.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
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
   * Whether the switch is on (controlled: the caller flips it from `onChange`;
   * defaults false).
   */
  checked?: boolean
  /** Called with the next state when pressed. */
  onChange?: (next: boolean) => void
  /**
   * The hub's three icon configurations: omitted/`false` = none, `"selected"` =
   * a check on the on-handle only, `true` = check on, close off. No glyph while
   * disabled.
   */
  icons?: boolean | 'selected'
  /** Takes no presses and shows the disabled colors. */
  disabled?: boolean
  /**
   * What screen readers read; defaults to "Switch" (the track draws no text).
   * Pass the visible row's label ("Wi-Fi", …) when composing a row.
   */
  accessibilityLabel?: string
  /** On the press target (the track). */
  testID?: string
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

const TRACK_HEIGHT = 32
/**
 * NOTE: the handle's LAYOUT box, the largest rest diameter. nsh AnimatedValues
 * cannot bind width/height, so every visual diameter is this box times ONE scale —
 * two animating sizes made the release grow past the official 28dp maximum.
 */
const HANDLE_BOX = 24
/** androidx maxBound: (52 − 24) − 4 = 24 in the track's coordinates. */
const CHECKED_OFFSET = 24

/** Android's pressed feedback is the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box, so the press host expands by `switchWebOutset`. */
const IS_WEB = platform.os === 'web'

/** specs.md Focused › Focus indicator; the pinned `md.sys.state` rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/** The state a resolver call resolves: disabled first, then pressed > focused > hovered. */
export interface SwitchColorState {
  checked?: boolean
  disabled?: boolean
  hovered?: boolean
  focused?: boolean
  pressed?: boolean
}

/**
 * The colors of a Switch for a value/interaction state, read from
 * `md.comp.switch.*` (`tokens` defaults to the nearest theme's tree; `null`
 * outline = not drawn). Exported for the headless probes (text spans only).
 */
export function switchColors(
  state: SwitchColorState,
  tokens: ComponentTokenTree<SwitchTokenContract>,
): {
  /** The track fill; also the hover/focus `blend(...)` and ripple input (static). */
  track: string
  /** The unselected track's border; null when the track draws none. */
  trackOutline: AnimatedColor | null
  /** The handle's `backgroundColor` (animated-capable). */
  handle: AnimatedColor
  /** The state icons' color (a static Canvas paint). */
  icon: string
  /** The active interaction row's state-layer color (the ink base). */
  stateLayer: string
  stateLayerOpacity: number
  /** The hover row: track `blend(...)` color + sys opacity. */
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
      // The hub's shared disabled track opacity; the outline takes the same alpha.
      track: withAlpha(d.track.color(), trackOpacity),
      trackOutline:
        trackOutline === null
          ? null
          : withAlpha(trackOutline, trackOpacity),
      handle: withAlpha(d.handle.color(), d.handle.opacity()),
      icon: withAlpha(d.icon.color(), d.icon.opacity()),
      // Unused while disabled (the engine skips hover/focus/active).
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
 * The resting diameter for a value + icons configuration; `"selected"` shows
 * the glyph only on the checked side, so only that handle takes the with-icon row.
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

/** The scale rendering `diameter` out of the constant handle box (16/24, 28/24, 1). */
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
 * The handle travel: the checked offset minus the rest inset of the constant box
 * (24 − 4 = 20). Exported for the headless geometry pins.
 */
export function travel(): number {
  return CHECKED_OFFSET - (TRACK_HEIGHT - HANDLE_BOX) / 2
}

/** Scope-aware travel: the same offset math over the bound token tree. */
function travelWith(tokens: ComponentTokenTree<SwitchTokenContract>, icons: boolean | 'selected' | undefined): number {
  return CHECKED_OFFSET - restInset(tokens, restHandleSize(tokens, icons, true))
}

/**
 * The hover/focus circle over the handle: androidx's unbounded thumb ripple (radius
 * size / 2) centered on the constant box, hence the negative inset.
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
 * The drag-to-toggle rule: releasing past the midpoint of the travel selects on.
 * NOTE: velocity-free — the hub publishes no velocity rule (house decision).
 */
export function switchDragTarget(offset: number, max: number): boolean {
  return offset > max / 2
}

/**
 * The `focus.indicator.*` ring as an OUTLINE outside the track; the 3dp / 2dp
 * fallbacks apply while the sys rows are null. A non-positive thickness draws nothing.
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

/** How far the track must grow on every side to meet the 48dp target (32dp → 8dp). */
export function switchTargetOutset(width: number, height: number): number {
  return hitSlopForTarget(width, height) ?? 0
}

/** `switchTargetOutset` on web, where `hitSlop` does not grow the border box. */
function switchWebOutset(width: number, height: number): number {
  if (!IS_WEB)
    return 0
  return switchTargetOutset(width, height)
}

/** The motion specs in the reading theme scope: the toggle slide (fastSpatial), icon crossfade (fastEffects). */
export function switchMotion(md: BaseTheme): { toggle: SpringPreset, icon: SpringPreset } {
  return {
    toggle: springPresetFrom(md, 'fastSpatial'),
    icon: springPresetFrom(md, 'fastEffects'),
  }
}

/** The MD3 switch (see the header). */
export function Switch(props: SwitchProps) {
  const ripple = createRipple()
  /** The Switch's own tokens; the defaults live in the definition (unregistered works). */
  const tokens = useCompTokens<SwitchTokenContract>('switch', SWITCH_TOKENS)
  const md = useMaterialTheme()
  // Signals: the CHILD handle's colors cannot follow the host's native state styles.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const dragging = signal(false)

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

  // Mounted at its rest position, so nothing moves on mount.
  const x = createAnimatedValue(props.checked
    ? travelWith(tokens, props.icons)
    : 0)
  // The single size owner (see HANDLE_BOX), mounted at its rest scale.
  const handleScale = createAnimatedValue(
    scaleFor(tokens, props.icons, restHandleSize(tokens, props.icons, !!props.checked)),
  )
  effect(() => {
    const motion = switchMotion(md)
    const target = props.checked
      ? travelWith(tokens, props.icons)
      : 0
    if (dragging()) {
      // The pointer owns the offset while dragged.
      return
    }
    if (pressed()) {
      // androidx keeps the pressed geometry while the finger is down: a flip
      // under the finger only re-snaps the slide.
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

  // Config 3 mounts BOTH glyph layers, config 2 only the check layer (observable
  // without reading pixels).
  const showOnIcon = () => props.icons === true || props.icons === 'selected'
  const showOffIcon = () => props.icons === true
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
   * The hover/focus layer is a CIRCLE on the handle (the hub's "the hover area
   * grows" cue, androidx's thumb ripple), not a blend over the track.
   */
  const layerCircle = () =>
    stateLayerCircle(tokens.stateLayer.size(), restHandleSize(tokens, props.icons, true))
  const stateLayerVisible = () =>
    !props.disabled && !pressed() && (hovered() || focused())
  const stateLayerColor = () => focused()
    ? withAlpha(colors().focusLayer, colors().focusLayerOpacity)
    : withAlpha(colors().hoverLayer, colors().hoverLayerOpacity)

  // Drag: the hub's "when tapped or dragged, the handle size grows" over
  // androidx's tap-only. PanResponder claims a horizontal move past the 6pt axis
  // lock and its grant cancels the press, so a drag leaves no press-suppression
  // flag to swallow the next keyboard Space (the raw onTouchMove path before it did).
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

  /** The painted track (border, fill, handle); on web it is inset inside the press host. */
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
      {...dragResponder.panHandlers}
      onPress={() => {
        if (props.disabled)
          return
        // A drag owns the release; a keyboard activation always toggles.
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
          // androidx presses with SnapSpec: pressed size and offset land at once.
          x.set(props.checked
            ? travelWith(tokens, props.icons)
            : 0)
          handleScale.set(scaleFor(tokens, props.icons, tokens.pressed.handle.height()))
        }
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp()
        // A granted drag already decided in the pan release; the effect owns both springs.
        pressed.set(false)
      }}
      onLayout={outset() > 0
        ? undefined
        : ripple.touchProps.onLayout}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      android={{
        ripple: {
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
          // Negative margins keep the margin box on the 52×32 track.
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
      // No whole-track hover/focus blend: the layer is the circle on the handle.
      hoverStyle={props.disabled
        ? undefined
        : { cursor: 'pointer' }}
      activeStyle={props.disabled
        ? undefined
        : { cursor: 'pointer' }}
      // Web draws the ring on the visual face below: the host there is the hit box.
      focusVisibleStyle={outset() > 0
        ? undefined
        : switchFocusIndicator(tokens)}
    >
      {/* On web the 52×32 pill sits inside the expanded hit box, unclickable so
          the host owns the hit; elsewhere it fills the host. */}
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
        {/* NOTE: the pressed ink is clipped by this absolute layer, not by the
          root — the 40dp hover/focus halo must extend past the track (androidx's
          unbounded thumb ripple), and nsh clips children only through the style's
          overflow switch (a border radius does not clip by itself). */}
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
        {/* The constant handle box the slide owns: marginLeft is its rest inset in
          border-box coordinates, and translateX moves circle and icons together. */}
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
          {/* The 40dp hover/focus circle, riding the slot's translateX. Decorative;
            the root does not clip, so only a clipping ancestor can bound it. */}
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
          {/* The handle circle: the center-origin scale spreads every diameter
            about the slot's center (16/24, 24, 28 pressed). */}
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
          {/* Resident absolute layers, centered in the slot so the scale never
            resizes the glyph; the CHECK layer exists in configurations 2 and 3,
            the CLOSE layer only in 3. Decorative (hidden from a11y). */}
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
                // A projected frame, not a stop: the control's `focused` gate stands in.
                ...switchFocusIndicator(tokens),
              }}
            />
          )
        : null}
    </View>
  )
}
