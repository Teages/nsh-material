/**
 * MD3 switch for nsh, rebuilt on the token-data architecture
 * (L1 component tokens ./tokens.ts + ./tokens.json's
 * non-color columns + sys.json → L2 ../../foundation/theme.ts → this renderer).
 * The hub's md.comp.switch set is the authoritative data (ONE set, 78
 * tokens — the hub ships no alternative switch forms); androidx Switch.kt
 * supplies the behavior evidence the hub tables leave silent (handle
 * offsets/travel, the press snap vs toggle springs). Every color deviation
 * is cited in ./tokens.ts and the geometry/motion ones in
 * ./tokens.json.
 *
 * ── Where every value comes from ───────────────────────────────────────
 * - Track 52×32, corner full, 2dp outline (unselected only — the set has
 *   no selected-outline token; androidx draws Color.Transparent).
 * - Handle 16 unselected / 24 selected / 24 with-icon / 28 pressed, corner
 *   full. Positions (hub-silent, androidx ThumbNode): rest inset
 *   (32−size)/2 from the track edge, checked offset 24 from the start,
 *   pressed inset = the 2dp outline width. Rendered as a content-box
 *   margin (restInset(OFF) − outlineWidth) + a translateX of
 *   checkedOffset − restInset(OFF) (16 plain, 20 with-icon — BOTH keyed
 *   to the OFF-state inset, the size the margin is fixed to) with a
 *   CENTER-origin press scale of 28/size — which lands the grown handle
 *   exactly on the androidx pressed geometry (off 2..30, on 22..50).
 * - Icons (props.icons = the hub's "icon on selected AND unselected"
 *   configuration): 16dp glyphs in both handles, which therefore take the
 *   24dp with-icon size in both states. Colors per the set (component
 *   tokens): selected icon md.sys.color.primary (HUB WINS — androidx says
 *   on-primary-container, recorded in ./tokens.ts), unselected icon
 *   surface-container-highest; glyphs check/close per the guidelines'
 *   "an X and a checkmark".
 * - Per-state handle colors: hover/focus/pressed swap the handle to
 *   primary-container (selected) / on-surface-variant (unselected) — the
 *   selected switch's real interaction feedback, since its state-layer
 *   color equals its track color (the set says so; the blend is a no-op).
 * - Disabled per the set's per-state rows: selected = on-surface track
 *   @0.12 + surface handle @1 + icon on-surface @0.38; unselected =
 *   surface-container-highest track @0.12 + outline on-surface @0.12
 *   (androidx composites it with the track opacity — delta recorded) +
 *   on-surface handle @0.38 + icon surface-container-highest @0.38.
 * - State layers: hover 0.08 / focus 0.1 (sys.json) as FLAT blends on the
 *   track itself, colors primary (selected) / on-surface (unselected).
 *
 * ── Single press-feedback strategy (Button/Fab precedent) ─────────────
 * The TRACK is the press host (role="switch", hitSlop lifted to the 48dp
 * target). PRESSED feedback = the Material ink: Android's native
 * android.ripple at the pressed state-layer color/alpha, the ported
 * ./ripple ink elsewhere, clipped by the track's own rounded frame
 * (overflow hidden). NO state-layer overlay children; hover/focus are the
 * flat blends above. Deviations recorded in the JSON's stateLayer.applied:
 * the official 40dp circle (androidx: an UNBOUNDED 40dp circle centered on
 * the thumb) is rendered host-frame-clipped (52×32) — neither official
 * shape is expressible through the view-bounded ripple/ink.
 * The official pressed HANDLE state (color swap + 28dp growth) rides the
 * press events: the growth is an instant scale set (androidx presses use
 * SnapSpec) and the color a signal-driven swap (a child cannot follow the
 * host's native active state); both spring/transition back on release.
 *
 * ── Motion (androidx evidence; hub-silent) ─────────────────────────────
 * Toggle: translateX springs with SPRING_FAST_SPATIAL (the transcribed
 * FastSpatial preset) and the 16↔24 size change rides a width/height CSS
 * transition over the same spring (AnimatedValue cannot bind width — the
 * Button corner-morph projection). Press: instant growth (SnapSpec),
 * spring back on release. Icon crossfade: SPRING_FAST_EFFECTS opacity
 * springs (the segmented-button check precedent; no official timing).
 *
 * ── Icon crossfade contract ────────────────────────────────────────────
 * Both glyphs live in the handle as resident absolute layers trading
 * places on the fast-effects spring; both fade out while disabled or
 * without `icons` ("none while disabled" — the legacy rule, kept). The
 * layers are hidden from accessibility (decorative).
 *
 * EVIDENCE BOUNDARY: the headless tests read TEXT spans only and the
 * switch renders none — color assertions run against the exported
 * `switchColors` resolver through fixture probes (fab-menu precedent);
 * they verify the RESOLVER + token data, not the rendered visuals
 *.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every props/signal read sits inside a
 * JSX expression, a `computed`, or an `effect`, so controlled `checked`
 * flips, `icons` changes and theme switches re-resolve everything.
 */

import type { ViewStyle } from 'nsh'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { BaseTheme } from '../../foundation/material-theme'
import type { SpringPreset } from '../../foundation/motion'
import type { SwitchTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, platform, signal, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  blend,
  cornerRadius,
  hitSlopForTarget,
  springFrom,
  springTransition,
  withAlpha,
} from '../../foundation/theme'
import { SWITCH_TOKENS } from './tokens'
import switchData from './tokens.json'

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

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). The
 * COLOR sets are component tokens now (./tokens.ts) — the JSON
 * carries only geometry and behavior.
 */
interface SwitchTokenData {
  track: { width: number, height: number, outlineWidth: number, shape: 'full' }
  handle: {
    unselected: number
    selected: number
    withIcon: number
    pressed: number
    checkedOffsetFromStart: number
  }
  icon: { size: number }
  behavior: { minTouchTarget: number }
}

const DATA = switchData as unknown as SwitchTokenData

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
 * The pre-token default sizes, kept for the exported `travel()` geometry
 * pin (tests call it without a scope).
 */
function defaultRestHandleSize(icons: boolean, checked: boolean): number {
  if (icons)
    return DATA.handle.withIcon
  return checked ? DATA.handle.selected : DATA.handle.unselected
}

/** The track's rest inset for a handle size (androidx thumbPaddingStart). */
function restInset(tokens: ComponentTokenTree<SwitchTokenContract>, handleSize: number): number {
  return (tokens.track.height() - handleSize) / 2
}

/**
 * The handle's travel: checked offset − the OFF-state rest inset (16
 * plain, 20 with-icon). Keyed to the OFF size — the size the handle's
 * margin is fixed to — so the springing translateX alone lands the grown
 * ON handle on the checked geometry (24..48, right edge inset 4): plain
 * left edge 8 + 16 = 24 ✓, with-icon 4 + 20 = 24 ✓. Keying it to the ON
 * inset instead leaves the plain checked handle at 28..52 — flush into
 * the track's right rounded edge (clipped bulge) and 2dp past it when
 * press-grown. Exported for the headless geometry pins (the
 * switchColors evidence-boundary pattern).
 */
export function travel(icons: boolean): number {
  return DATA.handle.checkedOffsetFromStart - (DATA.track.height - defaultRestHandleSize(icons, false)) / 2
}

/**
 * Scope-aware travel: the same androidx offset math over the token tree the
 * component bound, so themed handle/track sizes move the handle correctly.
 */
function travelWith(tokens: ComponentTokenTree<SwitchTokenContract>, icons: boolean): number {
  return DATA.handle.checkedOffsetFromStart - restInset(tokens, restHandleSize(tokens, icons, false))
}

/**
 * The MD3 switch: a 52×32 full-round track with a spring-animated handle,
 * rebuilt on the token stack (see the header).
 *
 * The track IS the press host — role="switch" (its accessibility role),
 * hitSlop-lifted to the 48dp target, overflow hidden so the pressed ink
 * clips to the track's own rounded frame. The handle renders inside it as
 * a vertically-centered child whose translateX springs between the
 * androidx-derived offsets; its press growth is a center-origin scale that
 * reproduces the official pressed geometry exactly.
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
  effect(() => {
    const motion = switchMotion(md)
    x.spring(props.checked
      ? travelWith(tokens, !!props.icons)
      : 0, motion.toggle)
  })

  // The press growth (androidx: SnapSpec while pressed, FastSpatial on
  // release) as a center-origin scale — 28/16 = 1.75 off, 28/24 ≈ 1.167
  // on — which lands the grown handle exactly on the official pressed
  // geometry (off 2..30, on 22..50 in track coordinates).
  const grow = createAnimatedValue(1)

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
      onHoverMove={(e) => {
        ripple.touchProps.onHoverMove(e)
        if (!hovered())
          hovered.set(true)
      }}
      onHoverOut={() => {
        ripple.touchProps.onHoverOut()
        hovered.set(false)
      }}
      onPressDown={() => {
        if (!props.disabled) {
          ripple.touchProps.onPressDown()
          pressed.set(true)
          // Instant growth (androidx presses with SnapSpec).
          grow.set(tokens.pressed.handle.height() / restHandleSize(tokens, !!props.icons, !!props.checked))
        }
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp()
        pressed.set(false)
        // The release glides back (androidx springs with FastSpatial).
        grow.spring(1, switchMotion(md).toggle)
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
          borderRadius: cornerRadius(tokens.track.shape(), tokens.track.height()),
          borderWidth: tokens.track.outline.width(),
          borderColor: colors().trackOutline ?? 'transparent',
          backgroundColor: colors().track,
          flexDirection: 'row',
          alignItems: 'center',
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'fastSpatial')),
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
      <View
        accessibilityElementsHidden
        style={{
          // restInset(OFF-state handle size) − outlineWidth in border-box
          // coordinates — keyed to the OFF size so a toggle slides the
          // handle purely via the springing translateX (no margin jump);
          // the checked offset lands the RIGHT edge per androidx
          // ThumbNode (the 16dp handle insets 8, the 24dp one 4).
          marginLeft: restInset(tokens, restHandleSize(tokens, !!props.icons, false)) - tokens.track.outline.width(),
          width: restHandleSize(tokens, !!props.icons, !!props.checked),
          height: restHandleSize(tokens, !!props.icons, !!props.checked),
          borderRadius: cornerRadius(tokens.handle.shape(), restHandleSize(tokens, !!props.icons, !!props.checked)),
          backgroundColor: colors().handle,
          transform: [
            { translateX: x },
            { scale: grow },
          ],
          transitionProperty: 'width, height, backgroundColor',
          ...springTransition(springFrom(md, 'fastSpatial')),
        }}
      >
        {/* On/off icons — resident absolute layers (no layout footprint;
            each centers in the current handle) trading places on the
            fast-effects spring; both fade while disabled or without
            icons. Decorative (hidden from accessibility). */}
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
