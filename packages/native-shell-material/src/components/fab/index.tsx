/**
 * MD3 Expressive FAB: `Fab` (icon-only or labeled, plus the controlled
 * expand/collapse form) and `AnimatedFab` (the shape-morphing Canvas example).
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
 * NOTE: the FAB sets define no pressed shape, so the Expressive press squash
 * rides no corner morph. Web hit-tests the border box, so a 40dp small FAB
 * grows its press host to the 48dp target and keeps the drawn container at 40.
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
import { SYS_A11Y } from '../../foundation/theme/tokens/sys'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { LOADING_INDICATOR_SHAPES } from '../loading-indicator'
import { Tooltip } from '../tooltip'

import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  extendedMorphMetrics,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabFocusIndicator,
  fabMetrics,
} from './tokens'

export * from './tokens'

export type FabVariant = FabVariantToken
export type FabSize = FabSizeToken
/** An icon slot: a name from ./icon (sized and colored here) or a caller element. */
export type FabIcon = IconSource | JSX.Element

export interface FabProps {
  /**
   * Container emphasis. The legacy names keep their tonal-container meaning —
   * "primary" (default), "secondary", "tertiary" are the `-container` sets,
   * "surface" the baseline style; the additive "primaryTone" / "secondaryTone" /
   * "tertiaryTone" select the plain tone sets.
   */
  variant?: FabVariant
  /**
   * The hub size: icon-only "small" (40), "regular" (56, default), "medium" (80)
   * or "large" (96); with a label, "small" (56), "medium" (80) or "large" (96).
   * "extended" is the deprecated 56dp labeled alias.
   */
  size?: FabSize
  /** The icon: a name (sized and colored here) or an element. Optional on a labeled form. */
  icon?: FabIcon
  /** Label text; its presence renders the extended (labeled) form. */
  label?: string
  /**
   * CONTROLLED (androidx's ExtendedFloatingActionButton boolean): true shows
   * icon + label, false collapses to a square of the same extended height (not
   * the 40dp small FAB). Undefined = static, labeled iff `label` is set.
   */
  expanded?: boolean
  /** What screen readers read. Icon-only FABs draw no text, so callers should always label them. */
  accessibilityLabel?: string
  /** Ignores presses and applies the disabled treatment (md.sys.state defaults). */
  disabled?: boolean
  onPress?: () => void
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** The Expressive press squash: not a hub token (no FAB set defines a pressed shape). */
const PRESS_SCALE = 0.97

/** Android gets its pressed feedback from the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box (`elementFromPoint`), so `hitSlop` never grows it. */
const IS_WEB = platform.os === 'web'

/** The press host's frame when the visual container is under the 48dp target (web only). */
export function fabTouchFrame(
  width: number,
  height: number,
  minTarget: number = SYS_A11Y.minTouchTarget,
): {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
} | undefined {
  if (width >= minTarget && height >= minTarget)
    return undefined
  const targetWidth = Math.max(width, minTarget)
  const targetHeight = Math.max(height, minTarget)
  return {
    width: targetWidth,
    height: targetHeight,
    marginTop: (height - targetHeight) / 2,
    marginRight: (width - targetWidth) / 2,
    marginBottom: (height - targetHeight) / 2,
    marginLeft: (width - targetWidth) / 2,
  }
}

/** An elevation row's `boxShadow` channel, re-tinted with the set's `shadowColor`. */
function rowShadow(row: ElevationRow, shadowColor: string): { boxShadow?: string } {
  const shadow = shadowWithColor(row.boxShadow, shadowColor)
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/**
 * The width morph of a controlled extended FAB. Only the frame updates: the
 * label stays mounted until its own fade ends, so a delete-phase ghost cannot
 * sit on the shrinking container.
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
  }
}

/** The flat composite of the state layer over the container color (all FAB colorways are opaque). */
function layerBackground(container: string, stateLayer: string, alpha: number): string {
  return blend(container, stateLayer, alpha)
}

/** A name becomes a sized, colored Icon; an element passes through; absent renders nothing. */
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

/** The FAB's two motion springs: the press squash and the silhouette morph. */
export function fabMotion(md: BaseTheme): { press: SpringPreset, morph: SpringPreset } {
  return {
    press: springPresetFrom(md, 'fastSpatial'),
    morph: springPresetFrom(md, 'defaultSpatial'),
  }
}

/** The screen's most important action, floating above the content. */
export function Fab(props: FabProps) {
  const ripple = createRipple()
  const press = createMotion()
  /** Bound in the body: a context lookup happens once, so this must not be inline JSX. */
  const tokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const md = useMaterialTheme()
  const extended = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )

  // Static (labeled iff `label`) unless the caller controls `expanded`.
  const labeled = () =>
    props.expanded === undefined
      ? props.label != null
      : props.expanded && props.label != null
  const morphing = () => props.expanded !== undefined && props.label != null

  // Announce the frame change BEFORE the caller's commit lands: a
  // layout-animation command LEADS the batch it lands in.
  let prevExpanded = props.expanded
  effect(() => {
    const expanded = props.expanded
    if (expanded === undefined || expanded === prevExpanded)
      return
    prevExpanded = expanded
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(expandLayoutSpring(md))
  })

  // The label unmounts only after its fade: removing it in the same commit as the
  // width change leaves a dying text on the new square.
  let labelMounted = labeled()
  const labelShown = signal(labelMounted)
  const labelOpacity = createAnimatedValue(labelMounted ? 1 : 0)
  effect(() => {
    let alive = true
    const want = labeled()
    const fade = springPresetFrom(md, 'fastEffects')
    if (want) {
      labelMounted = true
      labelShown.set(true)
      void springTo(labelOpacity, 1, fade)
    }
    else if (labelMounted) {
      void springTo(labelOpacity, 0, fade).then(({ finished }) => {
        if (!alive || !finished || labeled())
          return
        labelMounted = false
        labelShown.set(false)
      })
    }
    return () => {
      alive = false
    }
  })

  // fab-menu switches size and label dynamically, so the metrics and the color
  // set track the props; a controlled morph keeps the extended height.
  const m = computed(() =>
    morphing()
      ? extendedMorphMetrics(extended, props.size ?? 'regular', props.expanded === true)
      : fabMetrics(tokens, extended, props.size ?? 'regular', labeled()),
  )
  const set = () => fabColorSources(
    tokens,
    extended,
    props.variant ?? 'primary',
    morphing() || labeled(),
  )
  // nsh host state styles cannot restyle a child Icon/Text, so the handlers fold
  // hover/focus/press into signals.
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
  /** Icon-only forms name themselves with a tooltip (guidelines: on hover, and again on focus). */
  const tooltipLabel = (): string | undefined => {
    // Wrapping only the collapsed end would unmount the container mid-morph.
    if (props.expanded !== undefined || labeled())
      return undefined
    const name = props.accessibilityLabel ?? props.label
    return name != null && name !== ''
      ? name
      : undefined
  }
  /**
   * Web paints hover/focus/press from these signals: the hit host is the 48dp
   * target and stays transparent, so a host style would fill the wrong box.
   */
  const webPaint = () => {
    const colors = set()
    if (props.disabled) {
      return {
        backgroundColor: colors.disabledContainer(),
        boxShadow: 'none' as const,
      }
    }
    const shadowOf = (row: ElevationRow) =>
      rowShadow(row, colors.container.shadowColor())
    const background = hovered()
      ? layer(colors.hovered)
      : focused()
        ? layer(colors.focused)
        : undefined
    const elevation = down()
      ? colors.pressed.container.elevation()
      : hovered()
        ? colors.hovered.container.elevation()
        : focused()
          ? colors.focused.container.elevation()
          : colors.container.elevation()
    return {
      ...(background != null
        ? { backgroundColor: background }
        : {}),
      ...shadowOf(elevation),
      // The ring follows the visual face, not the transparent hit host: a
      // projected frame cannot carry `focusVisibleStyle`.
      ...(focused()
        ? fabFocusIndicator(colors.focus.indicator)
        : {}),
    }
  }
  /** Web host box: the 48dp target when the visual is smaller, otherwise the visual. */
  const webHost = () => {
    const height = m().height
    const width = m().width
    if (width == null) {
      return {
        width: undefined as number | undefined,
        height,
        marginTop: 0,
        marginRight: 0,
        marginBottom: 0,
        marginLeft: 0,
      }
    }
    const frame = fabTouchFrame(width, height)
    if (frame == null) {
      return {
        width,
        height,
        marginTop: 0,
        marginRight: 0,
        marginBottom: 0,
        marginLeft: 0,
      }
    }
    return frame
  }
  /** Host-relative pointer → visual-container coordinates (0 when they match). */
  const touchInset = () => {
    const host = webHost()
    const visualW = m().width ?? host.width ?? 0
    const hostW = host.width ?? visualW
    return {
      x: (hostW - visualW) / 2,
      y: (host.height - m().height) / 2,
    }
  }
  const faceStyle = () => ({
    height: m().height,
    width: m().width ?? undefined,
    paddingLeft: m().leadingSpace ?? undefined,
    paddingRight: m().trailingSpace ?? undefined,
    borderRadius: cornerRadiusFrom(md, m().shape, m().height),
    backgroundColor: set().container.color(),
    ...rowShadow(set().container.elevation(), set().container.shadowColor()),
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    // While the label is in the row, start-aligned padding keeps the icon put.
    justifyContent: (morphing() && labelShown()
      ? 'flex-start'
      : 'center') as 'flex-start' | 'center',
    columnGap: m().iconLabelSpace ?? undefined,
    transitionProperty: 'backgroundColor, boxShadow, borderRadius',
    ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
    overflow: 'hidden' as const,
  })
  const contents = (
    <>
      {/* The pressed ink (non-Android), clipped by the visual container. */}
      {IS_ANDROID
        ? null
        : ripple.ink(set().pressed.stateLayer.color())}
      {renderIconSlot(props.icon, m().iconSize, iconColor())}
      {labelShown()
        ? (
            <Text style={[
              m().type ?? undefined,
              {
                color: labelColor(),
                opacity: labelOpacity,
              },
            ]}
            >{props.label}
            </Text>
          )
        : null}
    </>
  )
  const control = IS_WEB
    ? (
        <View
          accessible
          role="button"
          disabled={props.disabled}
          onPress={props.disabled ? undefined : props.onPress}
          accessibilityLabel={props.accessibilityLabel ?? props.label}
          accessibilityState={props.disabled
            ? { disabled: true }
            : undefined}
          testID={props.testID}
          onTouchStart={(e) => {
            if (props.disabled)
              return
            const inset = touchInset()
            ripple.touchProps.onTouchStart({
              ...e,
              locationX: e.locationX - inset.x,
              locationY: e.locationY - inset.y,
            })
          }}
          onMouseEnter={() => {
            if (!hovered())
              hovered.set(true)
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
            if (props.disabled)
              return
            down.set(true)
            const inset = touchInset()
            ripple.touchProps.onPressDown({
              ...e,
              position: e.position
                ? { x: e.position.x - inset.x, y: e.position.y - inset.y }
                : e.position,
            })
            void springTo(press.scale, PRESS_SCALE, fabMotion(md).press)
          }}
          onPressUp={() => {
            down.set(false)
            ripple.touchProps.onPressUp()
            if (!props.disabled)
              void springTo(press.scale, 1, fabMotion(md).press)
          }}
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
              width: webHost().width,
              height: webHost().height,
              marginTop: webHost().marginTop,
              marginRight: webHost().marginRight,
              marginBottom: webHost().marginBottom,
              marginLeft: webHost().marginLeft,
              alignItems: 'center' as const,
              justifyContent: 'center' as const,
              alignSelf: 'flex-start' as const,
            },
            press.style,
          ]}
        >
          <View
            onLayout={ripple.touchProps.onLayout}
            style={[
              faceStyle(),
              webPaint(),
              { pointerEvents: 'none' as const },
              props.style,
            ]}
          >
            {contents}
          </View>
        </View>
      )
    : (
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
            faceStyle(),
            { alignSelf: 'flex-start' as const },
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
          }}
          // The KEYBOARD cue (`focus-visible:`), so the resting/hover faces never
          // ring; no ring while the sys thickness/offset rows are null.
          focusVisibleStyle={fabFocusIndicator(set().focus.indicator)}
          activeStyle={{
            ...rowShadow(set().pressed.container.elevation(), set().container.shadowColor()),
          }}
          disabledStyle={{
            backgroundColor: set().disabledContainer(),
            // No disabled tokens in the hub sets: shadow dropped per the Button precedent.
            boxShadow: 'none',
          }}
        >
          {contents}
        </View>
      )

  return (
    <If when={tooltipLabel() != null} else={control}>
      <Tooltip
        label={tooltipLabel() ?? ''}
        wrapper="neutral"
        reveal={focused()}
        style={{ alignSelf: 'flex-start' }}
        testID={props.testID != null
          ? `${props.testID}-tooltip`
          : undefined}
      >
        {control}
      </Tooltip>
    </If>
  )
}

/** Alias of [[Fab]]. */

/**
 * The two silhouettes [[AnimatedFab]] morphs between, as radius tables on the
 * shared 72-vertex grid: the circle is r(θ) = 1, the cookie the official
 * 9-sided construction (shape-data.ts `cookie9Sided`, from MaterialShapes.kt).
 */
export const ANIMATED_FAB_SHAPES: { circle: Shape, cookie: Shape } = {
  circle: Array.from<number>({ length: VERTEX_COUNT }).fill(1),
  cookie: LOADING_INDICATOR_SHAPES[1],
}

/** One endpoint's canvas points: its radius table scaled to the canvas and centered. */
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
  /** Container emphasis — the same colorways as [[Fab]]. */
  variant?: FabVariant
  /**
   * CONTROLLED silhouette: "circle" (default) or "cookie", flipped on the
   * default spatial spring.
   */
  shape?: AnimatedFabShape
  /** The icon: a name (sized and colored per the regular form's tokens) or an element. */
  icon: FabIcon
  /** What screen readers read (the canvas draws no text). */
  accessibilityLabel?: string
  /** Ignores presses and draws the md.sys.state disabled treatment (12% / 38%). */
  disabled?: boolean
  onPress?: () => void
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/**
 * The Expressive "Animated" FAB: the container draws as a Canvas path and springs
 * between the circle and the 9-sided cookie. The canvas carries the state layer —
 * a view background would fill the cookie's bites.
 */
export function AnimatedFab(props: AnimatedFabProps) {
  const press = createMotion()
  /** The same colorway rows and regular size rows as [[Fab]]. */
  const tokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const md = useMaterialTheme()
  // The morph progress: 0 = circle, 1 = cookie. One spring per flip, critically
  // damped, so it never overshoots an endpoint.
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
  /** Canvas fill: the container, or the flat state layer while interacting. */
  const fillColor = () => {
    if (props.disabled)
      return set().disabledContainer()
    const current = state()
    if (current === 'rest')
      return set().container.color()
    return layerBackground(
      set().container.color(),
      set()[current].stateLayer.color(),
      set()[current].stateLayer.opacity(),
    )
  }
  const contentColor = () => {
    if (props.disabled)
      return set().disabledContent()
    const current = state()
    return current === 'rest'
      ? set().icon.color()
      : set()[current].icon.color()
  }
  /**
   * Circle rests on an opaque circular background so the elevation reads like the
   * other FABs; the cookie keeps the view transparent, or the bites get painted.
   */
  const shapeBackground = (color: string) =>
    props.shape === 'cookie'
      ? 'transparent'
      : color

  // The Expressive recommended tier (the 56dp regular FAB) pins the footprint.
  const size = computed(() => ({
    height: tokens.container.height(),
    width: tokens.container.width(),
    iconSize: tokens.icon.size(),
  }))
  const tooltipLabel = () => {
    const name = props.accessibilityLabel
    return name != null && name !== ''
      ? name
      : undefined
  }

  const control = (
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
      onMouseEnter={() => {
        if (!props.disabled && !hovered())
          hovered.set(true)
      }}
      onMouseMove={() => {
        if (!props.disabled && !hovered())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        if (hovered())
          hovered.set(false)
      }}
      onFocus={() => {
        if (!props.disabled)
          focused.set(true)
      }}
      onBlur={() => focused.set(false)}
      onPressDown={() => {
        if (!props.disabled) {
          down.set(true)
          void springTo(press.scale, PRESS_SCALE, fabMotion(md).press)
        }
      }}
      onPressUp={() => {
        down.set(false)
        if (!props.disabled)
          void springTo(press.scale, 1, fabMotion(md).press)
      }}
      class={props.class}
      style={[
        {
          height: size().height,
          width: size().width,
          // The resting silhouette is a circle, and the shadow follows that box.
          borderRadius: cornerRadiusFrom(md, 'full', size().height),
          backgroundColor: shapeBackground(set().container.color()),
          ...rowShadow(set().container.elevation(), set().container.shadowColor()),
          alignItems: 'center' as const,
          justifyContent: 'center' as const,
          alignSelf: 'flex-start' as const,
          transitionProperty: 'backgroundColor, boxShadow',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
          ...noTransitionWhenReduced(),
        },
        press.style,
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: shapeBackground(layerBackground(
          set().container.color(),
          set().hovered.stateLayer.color(),
          set().hovered.stateLayer.opacity(),
        )),
        ...rowShadow(set().hovered.container.elevation(), set().container.shadowColor()),
      }}
      focusStyle={{
        backgroundColor: shapeBackground(layerBackground(
          set().container.color(),
          set().focused.stateLayer.color(),
          set().focused.stateLayer.opacity(),
        )),
        ...rowShadow(set().focused.container.elevation(), set().container.shadowColor()),
      }}
      activeStyle={{
        backgroundColor: shapeBackground(layerBackground(
          set().container.color(),
          set().pressed.stateLayer.color(),
          set().pressed.stateLayer.opacity(),
        )),
        ...rowShadow(set().pressed.container.elevation(), set().container.shadowColor()),
      }}
      disabledStyle={{
        backgroundColor: shapeBackground(set().disabledContainer()),
        boxShadow: 'none',
      }}
    >
      {/* Per-vertex radius interpolation on the shared grid: animated values
       * replay natively, so the draw re-runs on the colorway / interaction
       * signals but not per morph frame. */}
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
          cx.fillStyle = fillColor()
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

  return (
    <If when={tooltipLabel() != null} else={control}>
      <Tooltip
        label={tooltipLabel() ?? ''}
        wrapper="neutral"
        reveal={focused()}
        style={{ alignSelf: 'flex-start' }}
        testID={props.testID != null
          ? `${props.testID}-tooltip`
          : undefined}
      >
        {control}
      </Tooltip>
    </If>
  )
}
