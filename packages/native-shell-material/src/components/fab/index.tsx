/**
 * MD3 Expressive FAB: `Fab` (icon-only or labeled), the controlled
 * expand/collapse form and `AnimatedFab` (the shape-morphing example). Sizes,
 * geometry and colors are component tokens in ./tokens.ts.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/extended-fab/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 *
 * NAMING (R18): the size prop now speaks the hub's vocabulary — icon-only
 * `small` 40 / `regular` 56 / `medium` 80 / `large` 96, labeled
 * `small` 56 / `medium` 80 / `large` 96. The former API `medium` was the
 * 56dp regular FAB; every in-repo unlabeled `medium` call site was swept to
 * `regular`, and labeled ones to `small`. `extended` remains a deprecated
 * 56dp labeled alias; `regular` with a label aliases the 56dp extended small
 * form (fab-menu's collapsed anchor). Tone variants are additive
 * (`primaryTone` / `secondaryTone` / `tertiaryTone`); the legacy
 * `primary`/`secondary`/`tertiary` names keep their tonal-container meaning.
 *
 * Single press-feedback strategy: nsh applies `activeStyle` on every platform
 * and also draws `android.ripple` on Android, so the pressed indication is the
 * ripple alone (content color at the pressed state-layer alpha, the ported ink
 * elsewhere, clipped by the root's rounded frame); hover/focus are flat
 * state-layer blends on the element. On top of that the container keeps the
 * Expressive press squash (0.97, fast-spatial spring) — the FAB sets define no
 * pressed shape, so there is no corner morph. Deltas: the hover L3→L4 elevation
 * bump is a CSS box-shadow transition approximating the fast-effects spring,
 * and `AnimatedFab` draws on a Canvas, so it has no elevation shadow and no
 * state layers (a Canvas has no shadow offset, and the state layers need a
 * rounded frame).
 */

import type { JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { SpringPreset } from '../../foundation/motion'
import type { Shape, Vertex } from '../../foundation/shape'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type {
  ExtendedFabTokenContract,
  FabSizeToken,
  FabSpecTokenContract,
  FabVariantToken,
} from './tokens'
import { Canvas, computed, createAnimatedValue, createMotion, effect, LayoutAnimation, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed, noTransitionWhenReduced, springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { toVertices, VERTEX_COUNT } from '../../foundation/shape'
import { blend, hitSlopForTarget, shadowWithColor, springLayout, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { LOADING_INDICATOR_SHAPES } from '../loading-indicator'

import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabFocusIndicator,
  fabMetrics,
} from './tokens'

export * from './tokens'

export type FabVariant = FabVariantToken
export type FabSize = FabSizeToken
/**
 * An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color).
 */
export type FabIcon = IconSource | JSX.Element

export interface FabProps {
  /**
   * Container emphasis. The legacy names keep their tonal-container meaning:
   * "primary" (default), "secondary", "tertiary" are the hub's
   * -container color sets, and "surface" is the baseline surface style.
   * The additive "primaryTone" / "secondaryTone" / "tertiaryTone" values
   * select the Expressive plain primary/secondary/tertiary tone sets.
   */
  variant?: FabVariant
  /**
   * The hub size: icon-only "small" (40), "regular" (56, default),
   * "medium" (80) or "large" (96); with a label, "small" (56), "medium"
   * (80) or "large" (96). "extended" is the deprecated 56dp labeled alias;
   * "regular" with a label also renders the 56dp labeled small form.
   */
  size?: FabSize
  /**
   * The icon: a name (recommended — sized + colored per the form and
   * colorway) or an element (caller owns size and color). OPTIONAL on a
   * labeled (extended) form — the hub extended-fab guidelines: extended
   * FABs don't require an icon (and can't show one without a label).
   * Icon-only forms need one or there is nothing to press into.
   */
  icon?: FabIcon
  /** Label text; its presence renders the extended (labeled) form. */
  label?: string
  /**
   * CONTROLLED, androidx's ExtendedFloatingActionButton boolean: true
   * shows icon + label, false collapses to the tier's icon-only FAB
   * (width/padding spring via one LayoutAnimation, the label fades —
   * see the header §animated forms). Leave undefined for the static
   * form (labeled iff `label` is set). Meaningless without a `label`.
   */
  expanded?: boolean
  /**
   * What screen readers read. Icon-only FABs draw no text, so callers
   * should always label them (hub a11y: "Always provide aria-label since
   * FABs are icon-only").
   */
  accessibilityLabel?: string
  /**
   * Ignores presses and applies the disabled treatment (no disabled
   * tokens exist in the hub FAB sets — md.sys.state defaults; the hub
   * a11y guidance is not to disable FABs at all).
   */
  disabled?: boolean
  onPress?: () => void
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
 * The Expressive press squash — not a hub token (no FAB set defines a pressed
 * shape, so unlike Button there is no corner morph); kept from the previous
 * build.
 */
const PRESS_SCALE = 0.97

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * An elevation row's nsh style channel (`boxShadow`), re-tinted with the
 * color set's `container.shadowColor` row (`shadowWithColor` — the same channel
 * the menu family uses); a `null` row paints nothing.
 */
function rowShadow(row: ElevationRow, shadowColor: string): { boxShadow?: string } {
  const shadow = shadowWithColor(row.boxShadow, shadowColor)
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/**
 * The animated expand/collapse morph (header §animated forms): ONE
 * LayoutAnimation config for both directions — the frames spring carries
 * the width/padding collapse on the theme's FastSpatial, the create/delete
 * opacity phases fade the label on its FastEffects (androidx
 * ExtendedFloatingActionButton: sizeAnimationSpec / opacityAnimationSpec).
 * AnimatedValue cannot bind width.
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
  const fade = springLayout(springFrom(md, 'fastEffects'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
    create: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
    delete: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
  }
}

/**
 * The flat composite of the state layer over the container color (all
 * four FAB colorways have opaque containers), per ./theme
 * stateLayerBackground.
 */
function layerBackground(container: string, stateLayer: string, alpha: number): string {
  return blend(container, stateLayer, alpha)
}

/**
 * Renders the icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched; absent → nothing — the text-only extended
 * form).
 */
function renderIconSlot(spec: FabIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}

/**
 * The screen's most important action, floating above the content — the hub's
 * small/regular/medium/large icon-only forms plus the three labeled
 * extended sizes, in the tone, tonal and surface colorways; the extended form
 * may omit the icon, and a controlled `expanded` animates the icon-only ↔
 * labeled states.
 */
/**
 * The FAB's motion specs in the reading theme scope: the press squash
 * (fast spatial) and the AnimatedFab silhouette morph (default spatial).
 * Read at each animation setup, so sys.motion.spring overrides reach the
 * real springs; exported so the scope contract is testable.
 */
export function fabMotion(md: BaseTheme): { press: SpringPreset, morph: SpringPreset } {
  return {
    press: springPresetFrom(md, 'fastSpatial'),
    morph: springPresetFrom(md, 'defaultSpatial'),
  }
}

export function Fab(props: FabProps) {
  const ripple = createRipple()
  const press = createMotion()
  /**
   * The FAB's own component tokens (md.comp.fab.*, md.comp.extended-fab.*),
   * bound to the nearest theme. Bound here, in the body, because a context
   * lookup happens once; this is also why an UNREGISTERED FAB still renders:
   * the defaults live in the component's definitions, not in the app's theme
   * type.
   */
  const tokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  // The reading scope for the press spring (sys.motion.spring overrides).
  const md = useMaterialTheme()
  const extended = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )

  // The visible label: static (labeled iff `label`) unless the caller
  // controls `expanded` — then only while expanded (header §animated).
  const labeled = () =>
    props.expanded === undefined
      ? props.label != null
      : props.expanded && props.label != null

  // Announce the frame change BEFORE the caller's commit lands (the
  // floating-toolbar §expanded pattern): the effect re-runs on the
  // controlled prop flip; a layout-animation command LEADS the batch it
  // lands in, so the commit the signal write produces animates.
  let prevExpanded = props.expanded
  effect(() => {
    const expanded = props.expanded
    if (expanded === undefined || expanded === prevExpanded)
      return
    prevExpanded = expanded
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(expandLayoutSpring(md))
  })

  // Reactive resolution: fab-menu switches size (and label) dynamically,
  // so the resolved form metrics and the color set must track the props. The
  // geometry comes from the token trees (comp.fab.* sizes, comp.extendedFab.*
  // labeled forms) through the `fabMetrics` resolver; the COLOR rows come from
  // `fabColorSources`, which switches an icon-only form to comp.fab.<set> and a
  // labeled form to the separate comp.extendedFab.<set> color rows (surface +
  // label keeps comp.fab.surface — no hub extended surface set exists).
  const m = computed(() =>
    fabMetrics(tokens, extended, props.size ?? 'regular', labeled()),
  )
  const set = () => fabColorSources(tokens, extended, props.variant ?? 'primary', labeled())
  // The interaction state the per-state content rows (icon.color, and the
  // extended label-text.color) are painted from. nsh host state styles cannot
  // restyle a child Icon/Text, so the handlers fold hover/focus/press into
  // signals the content-color expression reads.
  const hovered = signal(false)
  const focused = signal(false)
  const down = signal(false)
  const state = (): 'rest' | 'hovered' | 'focused' | 'pressed' =>
    down()
      ? 'pressed'
      : hovered()
        ? 'hovered'
        : focused()
          ? 'focused'
          : 'rest'
  /** One content slot's color in the CURRENT interaction state. */
  const contentColor = (slot: 'icon' | 'label'): string => {
    const colors = set()
    if (props.disabled)
      return colors.disabledContent()
    const current = state()
    if (current === 'rest') {
      return slot === 'icon'
        ? colors.icon.color()
        : colors.label.color()
    }
    return slot === 'icon'
      ? colors[current].icon.color()
      : colors[current].label.color()
  }
  const iconColor = computed(() => contentColor('icon'))
  const labelColor = computed(() => contentColor('label'))
  /** The interaction row's flat state-layer composite. */
  const layer = (row: {
    stateLayer: { color: () => string, opacity: () => number }
  }): string =>
    layerBackground(
      set().container.color(),
      row.stateLayer.color(),
      row.stateLayer.opacity(),
    )

  return (
    <View
      accessible
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={props.disabled
        ? { disabled: true }
        : undefined}
      hitSlop={hitSlopForTarget(m().height, m().height)}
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
        if (hovered())
          hovered.set(false)
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={(e) => {
        if (!props.disabled) {
          down.set(true)
          ripple.touchProps.onPressDown(e)
          void springTo(press.scale, PRESS_SCALE, fabMotion(md).press)
        }
      }}
      onPressUp={() => {
        down.set(false)
        ripple.touchProps.onPressUp()
        if (!props.disabled) {
          void springTo(press.scale, 1, fabMotion(md).press)
        }
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(
            set().pressed.stateLayer.color(),
            set().pressed.stateLayer.opacity(),
          ),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          height: m().height,
          width: m().width ?? undefined,
          paddingLeft: m().leadingSpace ?? undefined,
          paddingRight: m().trailingSpace ?? undefined,
          borderRadius: cornerRadiusFrom(md, m().shape, m().height),
          backgroundColor: set().container.color(),
          // comp.fab.<set>.container.elevation (md.sys.elevation.level3),
          // re-tinted with container.shadowColor.
          ...rowShadow(set().container.elevation(), set().container.shadowColor()),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: m().iconLabelSpace ?? undefined,
          alignSelf: 'flex-start',
          transitionProperty: 'backgroundColor, boxShadow, borderRadius',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
          // The silhouette's corner radius is a shape morph.
          ...noTransitionWhenReduced(),
          overflow: 'hidden',
        },
        press.style,
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layer(set().hovered),
        // The hub FAB sets KEEP hover elevation (L3 → L4), unlike buttons.
        ...rowShadow(set().hovered.container.elevation(), set().container.shadowColor()),
      }}
      focusStyle={{
        backgroundColor: layer(set().focused),
        ...rowShadow(set().focused.container.elevation(), set().container.shadowColor()),
        // md.comp.fab.surface.focus.indicator.* — no ring while the sys
        // thickness/offset rows are null; a theme assignment is consumed.
        ...fabFocusIndicator(set().focus.indicator),
      }}
      activeStyle={{
        ...rowShadow(set().pressed.container.elevation(), set().container.shadowColor()),
      }}
      disabledStyle={{
        backgroundColor: set().disabledContainer(),
        // No disabled tokens in the hub sets: shadow dropped per the Button
        // elevated precedent.
        boxShadow: 'none',
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded
       * frame (overflow:hidden above); color = the pressed state-layer row. */}
      {IS_ANDROID
        ? null
        : ripple.ink(set().pressed.stateLayer.color())}
      {renderIconSlot(props.icon, m().iconSize, iconColor())}
      {labeled()
        ? (
            <Text style={[
              m().type ?? undefined,
              {
                color: labelColor(),
              },
            ]}
            >{props.label}
            </Text>
          )
        : null}
    </View>
  )
}

/** Alias of [[Fab]] (the plan's name for the component). */

// ── The Animated FAB (the hub FABs page's Expressive shape morph) ──────

/**
 * The two container silhouettes [[AnimatedFab]] morphs between, as
 * radius tables on the shared 72-vertex grid (./shape): the circle is
 * the trivial r(θ) = 1 table; the cookie is the official 9-sided cookie —
 * LOADING_INDICATOR_SHAPES[1] (../loading-indicator's official sequence;
 * construction src/foundation/shape-data.ts `cookie9Sided`,
 * verbatim androidx MaterialShapes.kt). Exported so the headless tests can pin
 * the geometry (they cannot read canvas pixels).
 */
export const ANIMATED_FAB_SHAPES: { circle: Shape, cookie: Shape } = {
  circle: Array.from<number>({ length: VERTEX_COUNT }).fill(1),
  cookie: LOADING_INDICATOR_SHAPES[1],
}

/**
 * The canvas points of one [[AnimatedFab]] endpoint: the endpoint's
 * radius table scaled to the canvas (half-point inset keeps the
 * anti-aliased edge inside) and CENTERED on the canvas middle. The pure
 * transform the draw paths — its bounds are pinned headlessly (the
 * centering is a draw-origin regression this export exists to catch; see
 * fab.test.tsx). Pure data-in/data-out: call it inside the draw when the
 * measured canvas size is known.
 */
export function animatedFabPoints(shape: AnimatedFabShape, canvasSize: number): readonly Vertex[] {
  const radii = shape === 'cookie'
    ? ANIMATED_FAB_SHAPES.cookie
    : ANIMATED_FAB_SHAPES.circle
  const radius = Math.max(0, canvasSize / 2 - 0.5)
  return toVertices(radii).map(([x, y]) => [
    canvasSize / 2 + x * radius,
    canvasSize / 2 + y * radius,
  ] as const)
}

export type AnimatedFabShape = 'circle' | 'cookie'

export interface AnimatedFabProps {
  /** Container emphasis — the same four colorways as [[Fab]]. */
  variant?: FabVariant
  /**
   * CONTROLLED silhouette: "circle" (default) or "cookie". Flips ride
   * the default spatial spring (motion.ts: "container morphs") — the
   * hub FABs page's "Animated" example, the Expressive FAB whose shape
   * morphs on interaction (guidelines §Behaviors/Expanding: "the FAB
   * can expand and adapt to any shape").
   */
  shape?: AnimatedFabShape
  /**
   * The icon: a name (sized + colored per the regular form's tokens) or
   * an element (caller owns size and color).
   */
  icon: FabIcon
  /** What screen readers read (the canvas draws no text). */
  accessibilityLabel?: string
  /**
   * Ignores presses and draws the md.sys.state disabled treatment
   * (container 12% / content 38% — the Fab precedent).
   */
  disabled?: boolean
  onPress?: () => void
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
 * The Expressive "Animated" FAB: the container draws as a Canvas path
 * (a cookie silhouette has no borderRadius form) and springs between
 * the circle and the official 9-sided cookie behind the icon. Press
 * feedback is the morph plus the shared 0.97 squash — no elevation
 * shadow, no state layers, no ink/ripple on the morphing silhouette
 * (header §animated forms records the framework limits).
 */
export function AnimatedFab(props: AnimatedFabProps) {
  const press = createMotion()
  /**
   * The FAB's own component tokens (md.comp.fab.*) — the animated form
   * draws the same colorway rows and the regular size rows (see [[Fab]]).
   */
  const tokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  // The reading scope for the morph spring (sys.motion.spring overrides).
  const md = useMaterialTheme()
  // The morph progress: 0 = circle, 1 = cookie — ONE spring retargeted
  // per silhouette flip (critically damped: it never overshoots past an
  // endpoint, so no clamping).
  const morph = createAnimatedValue(0)
  effect(() => {
    void springTo(
      morph,
      props.shape === 'cookie'
        ? 1
        : 0,
      fabMotion(md).morph,
    )
  })

  const set = () =>
    fabColorSources(tokens, null, props.variant ?? 'primary', false)
  const containerColor = () =>
    props.disabled
      ? set().disabledContainer()
      : set().container.color()
  const contentColor = () =>
    props.disabled
      ? set().disabledContent()
      : set().icon.color()

  // The Expressive recommended tier (comp.fab.container / comp.fab.icon —
  // the 56dp regular FAB) pins the footprint and the icon size.
  const size = computed(() => ({
    height: tokens.container.height(),
    width: tokens.container.width(),
    iconSize: tokens.icon.size(),
  }))

  return (
    <View
      accessible
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={props.disabled
        ? { disabled: true }
        : undefined}
      testID={props.testID}
      onPressDown={() => {
        if (!props.disabled) {
          void springTo(press.scale, PRESS_SCALE, fabMotion(md).press)
        }
      }}
      onPressUp={() => {
        if (!props.disabled) {
          void springTo(press.scale, 1, fabMotion(md).press)
        }
      }}
      class={props.class}
      style={[
        {
          height: size().height,
          width: size().width,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'flex-start',
        },
        press.style,
        props.style,
      ]}
    >
      {/* The morphing silhouette: per-vertex radius interpolation on the
       * shared grid (the loading-indicator draw pattern — animated
       * values replay natively, no JS per frame). The points come from
       * [[animatedFabPoints]] — already CENTERED in canvas space (the
       * bounds pin in fab.test.tsx guards the origin). The draw re-runs
       * when the colorway/disabled signals change; the morph animates
       * without re-running it. */}
      <Canvas
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: size().width,
          height: size().height,
        }}
        draw={(cx, { width }) => {
          const circle = animatedFabPoints('circle', width)
          const cookie = animatedFabPoints('cookie', width)
          cx.fillStyle = containerColor()
          cx.beginPath()
          for (let i = 0; i < VERTEX_COUNT; i++) {
            const x = morph.interpolate({
              inputRange: [0, 1],
              outputRange: [circle[i][0], cookie[i][0]],
            })
            const y = morph.interpolate({
              inputRange: [0, 1],
              outputRange: [circle[i][1], cookie[i][1]],
            })
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.closePath()
          cx.fill()
        }}
      />
      {renderIconSlot(props.icon, size().iconSize, contentColor())}
    </View>
  )
}
