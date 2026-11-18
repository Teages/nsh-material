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
 * bump is a CSS box-shadow transition approximating the fast-effects spring.
 * Web hit-tests the border box, so a 40dp small FAB grows its press host to
 * the 48dp target and keeps the drawn container at 40. `AnimatedFab` still
 * fills its silhouette on a Canvas (a cookie has no borderRadius); the view
 * carries the elevation box-shadow, and the canvas fill carries the state
 * layer so the cookie's bites stay transparent.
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
   * shows icon + label, false collapses to a square of the same extended
   * height (small 56 / medium 80 / large 96 — not the 40dp small FAB).
   * One container springs its width; the label fades on fast effects.
   * Leave undefined for the static form (labeled iff `label` is set).
   * Meaningless without a `label`.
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
/** Web hit-tests the border box (`elementFromPoint`), so `hitSlop` never grows it. */
const IS_WEB = platform.os === 'web'

/**
 * The press host's frame when the visual container is under the 48dp target.
 * Equal negative margins keep the margin box on the visual container. Undefined
 * when the visual already meets the target. The caller gates it to web; native
 * keeps `hitSlop`.
 */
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
 * The width morph of a controlled extended FAB. Only the frame updates:
 * the label fades on its own fast-effects spring and stays mounted until
 * that fade ends, so a delete-phase ghost cannot sit on top of the
 * shrinking container (guidelines §Transforming: one shape, the icon
 * shifts, the label fades). AnimatedValue cannot bind width.
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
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
  // controls `expanded` — then only while expanded. A controlled form keeps
  // the extended tier for both ends (see extendedMorphMetrics).
  const labeled = () =>
    props.expanded === undefined
      ? props.label != null
      : props.expanded && props.label != null
  const morphing = () => props.expanded !== undefined && props.label != null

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

  // The label stays mounted through the fade, then unmounts. Removing it in
  // the same commit as the width change leaves a dying text on top of the
  // new square (the web delete animation). `labelMounted` is not a signal:
  // the effect must not re-run when the fade finishes.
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

  // Reactive resolution: fab-menu switches size (and label) dynamically,
  // so the resolved form metrics and the color set must track the props. The
  // geometry comes from the token trees (comp.fab.* sizes, comp.extendedFab.*
  // labeled forms) through the `fabMetrics` resolver; a controlled morph uses
  // `extendedMorphMetrics` so collapse keeps the extended height. The COLOR
  // rows come from `fabColorSources`, which switches an icon-only form to
  // comp.fab.<set> and a labeled form to the separate comp.extendedFab.<set>
  // color rows (surface + label keeps comp.fab.surface — no hub extended
  // surface set exists). A morphing form keeps the extended rows at both ends.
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
  /**
   * Icon-only forms name themselves with a tooltip (guidelines: web hover
   * shows the icon's text label; accessibility: show it again on focus).
   * A visible label already is that text, so the labeled form skips it.
   */
  const tooltipLabel = (): string | undefined => {
    // Wrapping only the collapsed end would unmount the one container
    // mid-morph and leave the old extended FAB fading behind the square.
    if (props.expanded !== undefined || labeled())
      return undefined
    const name = props.accessibilityLabel ?? props.label
    return name != null && name !== ''
      ? name
      : undefined
  }
  /**
   * Web paints hover/focus/press from these signals. The hit host is the
   * 48dp target and stays transparent, so a host hoverStyle would fill that
   * box instead of the visual container.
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
      // The ring follows the visual face, not the transparent hit host, so it
      // is painted here from the control's `focused` signal (a projected
      // frame cannot carry `focusVisibleStyle`; on the web `onFocus` IS the
      // keyboard's focus).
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
    // comp.fab.<set>.container.elevation (md.sys.elevation.level3),
    // re-tinted with container.shadowColor.
    ...rowShadow(set().container.elevation(), set().container.shadowColor()),
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    // While the label is still in the row, start-aligned padding keeps the
    // icon where the expanded form put it. Centering the overflowing label
    // would slide the icon. Once the label unmounts, center the icon in the
    // square (the extended padding already does, for small and medium).
    justifyContent: (morphing() && labelShown()
      ? 'flex-start'
      : 'center') as 'flex-start' | 'center',
    columnGap: m().iconLabelSpace ?? undefined,
    transitionProperty: 'backgroundColor, boxShadow, borderRadius',
    ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
    // The silhouette's corner radius is a shape morph.
    ...noTransitionWhenReduced(),
    overflow: 'hidden' as const,
  })
  const contents = (
    <>
      {/* The pressed ink (non-Android): clipped by the visual container's
       * rounded frame; color = the pressed state-layer row. */}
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
          // md.comp.fab.surface.focus.indicator.* — the KEYBOARD cue
          // (`focus-visible:`), so the resting/hover faces never ring; no ring
          // while the sys thickness/offset rows are null.
          focusVisibleStyle={fabFocusIndicator(set().focus.indicator)}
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
 * the circle and the official 9-sided cookie behind the icon. The view
 * keeps the colorway's elevation box-shadow (circular, so the resting
 * circle matches the other FABs). The canvas fill carries the hover /
 * focus / pressed state layer — a view background would fill the
 * cookie's bites. Press feedback adds the shared 0.97 squash.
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
   * Circle rests on an opaque circular background so the elevation reads
   * like the other FABs. Cookie keeps the view transparent: the canvas
   * path is the only fill, and a circular background would paint the bites.
   */
  const shapeBackground = (color: string) =>
    props.shape === 'cookie'
      ? 'transparent'
      : color

  // The Expressive recommended tier (comp.fab.container / comp.fab.icon —
  // the 56dp regular FAB) pins the footprint and the icon size.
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
          // The resting silhouette is a circle; the shadow follows that
          // border box (the elevation row is a box-shadow).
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
      {/* The morphing silhouette: per-vertex radius interpolation on the
       * shared grid (the loading-indicator draw pattern — animated
       * values replay natively, no JS per frame). The points come from
       * [[animatedFabPoints]] — already CENTERED in canvas space (the
       * bounds pin in fab.test.tsx guards the origin). The draw re-runs
       * when the colorway/disabled/interaction signals change; the morph
       * animates without re-running it. */}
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
