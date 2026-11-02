/**
 * MD3 Expressive connected button group for nsh, rebuilt on the token-data
 * architecture (L1 component tokens ./tokens.ts — colors, hub geometry,
 * shape, state and press-width rows — plus ./tokens.json's cross-set content
 * metrics/provenance + sys.json → L2
 * ../../foundation/theme.ts → this renderer; ../button/index.tsx is the reference implementation,
 * ../segmented-button/index.tsx / ../split-button/index.tsx the closest siblings —
 * per-segment press hosts with per-corner radii).
 *
 * ── What this component IS (public contract unchanged) ────────────────
 * `ConnectedButtonGroup` groups related ACTIONS with the connected visual
 * treatment (the local catalog's `md-button-group`, component-catalog.md
 * §Button Group). It is deliberately DISTINCT from SegmentedButton (a
 * persistent selection control): pressing a segment FIRES the action and
 * reports it through `value` / `onChange` (single groups report `[id]`,
 * `multiple` groups toggle ids) — selected segments keep their own icon
 * recolored, no check mark replaces it. The hub guidelines frame connected
 * groups as select/toggle patterns; the action-reporting contract is the
 * legacy API's and is kept verbatim.
 *
 * ── Where every value comes from (button-group.json cites sources) ────
 * - Geometry: the hub's connected layout — SEPARATE rounded segments laid
 *   with the 2dp between-space (root columnGap); every segment takes the
 *   inner-corner tokens on its facing edges (rest corner-small 8 →
 *   corner-extra-small 4 while pressed, per the pressed.inner-corner row,
 *   → full when selected, per the selected.inner-corner 50-percent row)
 *   and the full radius on the group's outer silhouette (first segment's
 *   start corners, last segment's end corners — the androidx
 *   connected{Leading,Middle,Trailing}Button shapes). The pre-rebuild
 *   joined pill (1pt outline border, hairline dividers, surface
 *   group fill) was a pre-spec approximation and is REMOVED (the removed
 *   rows are recorded in ./button-group/tokens.ts's header; none of those
 *   tokens exist in the connected sets).
 * - Sizes: sm = connected.small (40dp; content metrics from the button
 *   small set — label-large, 20dp icons, 16dp side padding), md =
 *   connected.medium (56dp, the API default; title-medium, 24dp icons,
 *   24dp side padding) — the button-group page defers content metrics to
 *   the button specs, which is the applied evidence (the legacy
 *   label-large/18dp/16dp md row is recorded as superseded).
 * - Colors: COMPONENT TOKENS (md.comp.buttonGroup.*) in
 *   ./button-group/tokens.ts — the hub defines none for groups ("use the
 *   default button or toggle button color styles"), so the applied rows
 *   project the replaced segmented set: selected container
 *   secondary-container with on-secondary-container content; unselected
 *   content on-surface over a TRANSPARENT container (composites over the
 *   app surface; hover/focus state layers render as the semi-transparent
 *   layer color); disabled content on-surface @0.38 with the container per
 *   androidx (a selected segment keeps its fill). The source deltas live in
 *   the token file's header.
 * - Motion: the press-expand is the spec's 15% width multiplier (the hub
 *   standard sets' pressed.item.width.rows; androidx ExpandedRatio 0.15):
 *   the pressed segment gains exactly 15% of its resting width, funded
 *   proportionally by the neighbors, over ONE LayoutAnimation spring
 *   (0.9 damping / 250ms — the fast-spatial projection, read from the
 *   JSON). The pre-spec legacy grow ratios (1.5/0.75) are recorded there
 *   as legacyGrow, notApplied. The inner-corner morph rides the
 *   borderRadius transition group (fastSpatial projection; the
 *   split-button engine note applies).
 *
 * ── Single press-feedback strategy (same as Button/SegmentedButton) ───
 * EACH SEGMENT is its own press host: Android draws the native
 * `android.ripple` (the segment's state-layer color at the pressed
 * alpha), every other platform renders the ported ./ripple ink, clipped
 * by the segment's own rounded frame (overflow hidden). Hover/focus are
 * flat state-layer blends on the segment itself (theme
 * stateLayerBackground); activeStyle carries only the corner morph.
 * State-layer OVERLAY CHILDREN for interaction states stay banned: the
 * accepted 2026-10-29 fix replaced the former overlay child (it lagged
 * the LayoutAnimation press-expand on native) with these element-own
 * layers — the semantics are preserved, now fed from the token data.
 *
 * ── Press-expand machinery ────────────────────────────────────────────
 * expandOnPress shares the parent's width over flexBasis-0 weights
 * (segmentGrow): resting weight 1 per segment, the pressed segment
 * 1+ratio, each neighbor 1−ratio/(count−1) — the pressed segment's gain
 * funds itself exactly out of the neighbors, proportionally. The weights
 * ride a PADDING-FREE shell per segment (the visual segment fills it at
 * width 100%): the layout engine floors every flex item's basis at its
 * padding+border sum, so weights on the padded segment itself would
 * redistribute only the leftover pool (the packaged web build measured
 * ≈3.7% instead of 15% — the Taffy basis floor) instead of the full width; the shell's
 * basis 0 survives the floor and the shares are exact. Releasing
 * commits back with the same LayoutAnimation config; presses overwrite
 * the pressed id (last touch wins) and disabled segments never take it.
 * Without expandOnPress the group hugs its content and presses are
 * static (the hub's resting connected look).
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * A segment's `icon` accepts an icon NAME (rendered at the size token,
 * colored on-surface unselected / on-secondary-container selected / the
 * disabled content color) or a JSX element (escape hatch: caller owns
 * size and color; a disabled element icon fades at the disabled content
 * opacity on its slot).
 *
 * ── Custom item slot (androidx ButtonGroupScope.customItem) ───────────
 * Connected groups are not limited to icon+label buttons — the hub's
 * common layouts "mix and match buttons and icon buttons", and androidx
 * exposes `customItem(buttonGroupContent)` for arbitrary composables.
 * The data-driven adaptation is `ButtonGroupOption.content`: a
 * caller-built element rendered AS THE SEGMENT'S ENTIRE CONTENT (it
 * replaces the icon and label slots, so multi-node content — a row of
 * icon + count, a caller-styled toggle — is expressible). The segment
 * chrome stays managed so the connected geometry is intact: the custom
 * item keeps the press host, the position's corner silhouette, the
 * selection container fill, a weight shell in expand mode, and the
 * disabled fade at the disabled content opacity (the `contentOpacity`
 * token leaf; the caller owns size and color of the element itself).
 *
 * ── Vertical orientation ──────────────────────────────────────────────
 * `orientation: "vertical"` stacks the segments in a column: the androidx
 * kdoc ships a `VerticalButtonGroupSample` against the connected group
 * (its body is outside this snapshot), and the hub guidelines' stacked
 * groups ("button groups don't interact vertically") confirm the
 * arrangement never wires one segment's press into another — our
 * per-segment press hosts already guarantee that. Every pinned token is
 * reused unchanged (segment heights, the 2dp between-space — now the
 * rowGap, colors, the corner tokens, the press spring); only the axis
 * transposes: the silhouette radii (first segment top corners outer,
 * last bottom corners outer, facing TOP/BOTTOM edges take the inner
 * tokens), the 48dp hitSlop lift (horizontal left/right instead of
 * vertical top/bottom), and expandOnPress shares the group's HEIGHT —
 * the weight shells ride the column's main axis, so a vertical expand
 * group needs a DEFINITE height from the caller (style.height, or
 * stretch inside a sized parent): resting shares are height/count and
 * the pressed segment gains the same 15% of its resting share, funded
 * proportionally by the neighbors. Segment CONTENT stays a row (icon
 * beside label) — the connected token sets define no stacked content
 * metrics (platform adaptation; the snapshot has no vertical anatomy).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (bodies run once per mount) — every token/props read sits inside a
 * JSX expression or a computed; the per-segment state lives in accessor
 * closures inside the Each row (rows persist across selection changes,
 * so each row's ripple instance persists with it).
 */

import type { JSX, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/component-tokens'

import type { IconName } from '../../foundation/icon'
import type { ButtonGroupTokenContract } from './tokens'
import { computed, LayoutAnimation, platform, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import {
  hitSlopForTarget,
  springTransition,
  stateLayerBackground,
  stateLayerOpacityFrom,
  typeStyleFrom,
  withAlpha,
} from '../../foundation/theme'
import {
  BUTTON_GROUP_SIZE_TOKENS,
  BUTTON_GROUP_TOKEN_NAME,
  BUTTON_GROUP_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

export type ButtonGroupSize = 'sm' | 'md'
/**
 * An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color).
 */
export type ButtonGroupIcon = IconName | JSX.Element

export interface ButtonGroupOption {
  id: string
  label?: string
  /**
   * The action's icon: a name (recommended — colored per the selection
   * and disabled states) or an element (caller owns its color).
   */
  icon?: ButtonGroupIcon
  /**
   * Custom item (androidx `ButtonGroupScope.customItem`): a caller-built
   * element rendered as the segment's ENTIRE content — it replaces the
   * icon and label slots. The group keeps the connected geometry around
   * it (press host, corner silhouette, selection fill, expand weight,
   * disabled fade); the element's size and color stay the caller's.
   */
  content?: JSX.Element
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean
}

export interface ConnectedButtonGroupProps {
  /** The action segments, in order. */
  options: ButtonGroupOption[]
  /**
   * Selected (last-fired) ids: one of them for single-select, any set with
   * `multiple`. Pressing re-fires the action and reports it either way.
   */
  value: string[]
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void
  /**
   * Expressive press-expand: while pressed, a segment grows by the hub's
   * 15% width multiplier and its neighbors compress proportionally (one
   * native layout spring). The group then stretches to the parent's width
   * and segments share it; without it the group hugs its content.
   */
  expandOnPress?: boolean
  /** "sm" (40 high) or "md" (56 high, default). */
  size?: ButtonGroupSize
  /**
   * Segment arrangement: "horizontal" (default, the pinned connected
   * look) or "vertical" — segments stacked in a column with the same
   * tokens (2dp between-space as the rowGap, transposed silhouette
   * corners and hitSlop). With `expandOnPress`, a vertical group shares
   * the group's HEIGHT instead of the parent's width, so it needs a
   * definite height from the caller (`style.height` or a sized parent).
   */
  orientation?: 'horizontal' | 'vertical'
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string
}

/**
 * The cross-set CONTENT metrics from the button sets the button-group page
 * defers to (`md.comp.button.small` / `md.comp.button.medium`) plus the hub
 * Measurements' minimum width. These are not button-group token rows, so they
 * stay in ./tokens.json as sourced cross-set data; every button-group geometry
 * / shape / press-width row is a component token in ./tokens.ts.
 */
interface ContentData {
  leadingSpace: number
  trailingSpace: number
  iconLabelSpace: number
  iconSize: number
  typeRole: import('../../foundation/theme').TypeRole
  minSegmentWidth: number
}
const CONTENT = data.contentMetrics as unknown as Record<ButtonGroupSize, ContentData>

/**
 * The LayoutAnimation DURATION projection (the JSON's motion.pressExpand):
 * AnimatedValue cannot bind width/flex, and LayoutAnimation expresses springs
 * as a damping fraction + duration. The damping FRACTION is the standard set's
 * token row (`standard.<size>.pressed.item.width.motion.spring.damping`), read
 * live from the tree; only the duration is the documented engineering
 * projection.
 */
const PRESS_SPRING_DURATION = data.motion.pressExpand.springProjection.durationMs as number

/**
 * Single press feedback: Android's native ripple draws the pressed state
 * (the state-layer color at the pressed alpha); other platforms render
 * the ported ./ripple ink (see the header).
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The flex weight of segment `index` of `count` while `pressedIndex` is
 * held down (expand mode) — the spec weight model: resting 1, the pressed
 * segment 1+ratio, each neighbor 1−ratio/(count−1). The weights ride a
 * padding-free shell per segment (the engine floors flex item basis at
 * padding+border, so the padded segment itself would dilute the shares —
 * see the shell comment in ConnectedButtonGroup and the JSON's
 * pressExpand.springProjection note); over the shell's flexBasis-0 share the
 * pressed segment therefore gains exactly the standard set's multiplier of
 * its resting width, funded proportionally by the neighbors. `ratio` is the
 * `standard.<size>.pressed.item.width.multiplier` token read by the caller,
 * so the model and its spec row cannot disagree. Exported because the
 * headless test API cannot read layout. Pure function of the data — safe to
 * call inside JSX.
 */
export function segmentGrow(
  count: number,
  pressedIndex: number | null,
  index: number,
  ratio: number,
): number {
  if (pressedIndex === null)
    return 1
  if (pressedIndex === index)
    return 1 + ratio
  return count > 1
    ? 1 - ratio / (count - 1)
    : 1
}

/**
 * The colors of one segment for a selection/disabled state, read from the
 * component token tree (md.comp.buttonGroup.*) — null = transparent.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.buttonGroup.*` reads, so a caller cannot observe a
 * different value than the one painted. `tokens` is REQUIRED (a context read
 * belongs in a component body, not a parameter default) — the component
 * passes the tree it bound in its body. Exported because the headless tests
 * can only read TEXT spans (spanStyle): the fixture binds probe Texts to this
 * same resolver — the CDP probe is the visual cross-check.
 * Pure data: call it inside JSX/computed when it must be reactive (each token
 * read is tracked).
 */
export function buttonGroupColors(
  state: {
    selected?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<ButtonGroupTokenContract>,
): {
  container: string | null
  labelText: string
  icon: string
  stateLayer: string
} {
  const enabled = state.selected ? tokens.selected : tokens.unselected
  if (state.disabled) {
    return {
      container: enabled.disabled.container(),
      labelText: enabled.disabled.labelText.color(),
      icon: enabled.disabled.icon.color(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: enabled.stateLayer(),
    }
  }
  return {
    container: enabled.container(),
    labelText: enabled.labelText.color(),
    icon: enabled.icon.color(),
    stateLayer: enabled.stateLayer(),
  }
}

/**
 * The four-corner radii of one segment at its row position (the
 * split-button segmentRadii pattern): the group's outer silhouette
 * (first segment's start corners, last segment's end corners — a single
 * segment is all outer) stays at the full radius; every facing edge takes
 * the inner-corner token (`inner`: rest small, pressed extra-small,
 * selected full). `vertical` transposes the axis: the facing edges are
 * the BOTTOM edge of the first segment and the TOP edge of the last.
 */
function segmentRadii(
  position: 'start' | 'middle' | 'end' | 'single',
  outer: number,
  inner: number,
  vertical: boolean,
): ViewStyle {
  if (position === 'single')
    return { borderRadius: outer }
  if (vertical) {
    if (position === 'start') {
      return {
        borderTopLeftRadius: outer,
        borderTopRightRadius: outer,
        borderBottomLeftRadius: inner,
        borderBottomRightRadius: inner,
      }
    }
    if (position === 'end') {
      return {
        borderBottomLeftRadius: outer,
        borderBottomRightRadius: outer,
        borderTopLeftRadius: inner,
        borderTopRightRadius: inner,
      }
    }
    return { borderRadius: inner }
  }
  if (position === 'start') {
    return {
      borderTopLeftRadius: outer,
      borderBottomLeftRadius: outer,
      borderTopRightRadius: inner,
      borderBottomRightRadius: inner,
    }
  }
  if (position === 'end') {
    return {
      borderTopRightRadius: outer,
      borderBottomRightRadius: outer,
      borderTopLeftRadius: inner,
      borderBottomLeftRadius: inner,
    }
  }
  return { borderRadius: inner }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). A disabled element icon fades at the disabled
 * content opacity on its slot (it owns its color); named icons arrive
 * pre-colored.
 */
function renderIconSlot(
  spec: ButtonGroupIcon | undefined,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  const icon
    = typeof spec === 'string'
      ? <Icon name={spec as IconName} size={size} color={color} />
      : spec
  return disabled
    ? <View style={{ opacity: disabledOpacity }}>{icon}</View>
    : icon
}

/**
 * A connected group of related actions (NOT a selection control — see the
 * header for the distinction from SegmentedButton).
 */
export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  /**
   * The group's own component tokens (md.comp.buttonGroup.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; this is also why an UNREGISTERED group still renders: the defaults
   * live in the component's definition, not in the app's theme.
   */
  const md = useMaterialTheme()
  const tokens = useCompTokens<ButtonGroupTokenContract>(
    BUTTON_GROUP_TOKEN_NAME,
    BUTTON_GROUP_TOKENS,
  )

  // The segment currently held down (expandOnPress mode only).
  const pressed = signal<string | null>(null)

  // Reactive: read per use so a later `expandOnPress` change applies (a
  // captured const would keep the mode the component first ran with).
  const expand = () => props.expandOnPress === true

  // Reactive: the segment arrangement axis (default horizontal).
  const vertical = () => props.orientation === 'vertical'

  // The pressed segment's index (−1 when no segment is held). EVERY row
  // reads this same accessor — passing each row the pressed row's index
  // (not a self-comparison, which could only ever activate the pressed
  // branch and left the neighbors at rest weight 1) is what makes
  // segmentGrow compress the neighbors per the spec model.
  const pressedIndex = computed(() => {
    const id = pressed()
    return id === null
      ? -1
      : props.options.findIndex(o => o.id === id)
  })

  /**
   * The one LayoutAnimation config used for both the expand and the release
   * commit. The damping FRACTION is the standard set's live spring token; the
   * duration is the documented projection in ./tokens.json.
   */
  const pressLayoutSpring = (): import('nsh').LayoutAnimationConfig => ({
    duration: PRESS_SPRING_DURATION,
    // eslint-disable-next-line ts/no-use-before-define -- `s` is a body-scoped computed read lazily
    update: { type: 'spring', springDamping: s().pressSpring.damping },
  })

  /** Announces the frame change, then grows/compresses the segments. */
  const setPressed = (id: string | null) => {
    if (!expand())
      return
    LayoutAnimation.configureNext(pressLayoutSpring())
    pressed.set(id)
  }

  // Body runs once: the size row resolves through a computed so a dynamic
  // `size` prop still re-resolves BOTH the hub geometry tokens and the
  // cross-set content metrics. Geometry values are already numbers (the
  // contract resolves container-relative corners).
  const s = computed(() => {
    const key = BUTTON_GROUP_SIZE_TOKENS[props.size ?? 'md']
    const connected = tokens.connected[key]
    const standard = tokens.standard[key]
    const content = CONTENT[props.size ?? 'md']
    return {
      height: connected.container.height(),
      betweenSpace: connected.betweenSpace(),
      outerCorner: connected.container.shape(),
      innerCorner: connected.innerCorner.cornerSize(),
      pressedInnerCorner: connected.pressed.innerCorner.cornerSize(),
      selectedInnerCorner: connected.selected.innerCorner.cornerSize(),
      widthMultiplier: standard.pressed.item.width.multiplier(),
      pressSpring: {
        stiffness: standard.pressed.item.width.motion.spring.stiffness(),
        damping: standard.pressed.item.width.motion.spring.damping(),
      },
      leadingSpace: content.leadingSpace,
      trailingSpace: content.trailingSpace,
      iconLabelSpace: content.iconLabelSpace,
      iconSize: content.iconSize,
      typeRole: content.typeRole,
      minSegmentWidth: content.minSegmentWidth,
    }
  })

  /**
   * The 48dp target lift stays OFF the between-segment axis so it never
   * pushes a touch target into a neighbor: horizontally the lift is
   * VERTICAL only (the 40dp sm size gains 4pt top/bottom); vertically
   * arranged, it lifts LEFT/RIGHT only (the neighbors are above/below).
   */
  const axisSlop = (height: number): Record<string, number> | undefined => {
    const v = hitSlopForTarget(height, height)
    if (v === undefined)
      return undefined
    return vertical()
      ? { left: v, right: v }
      : { top: v, bottom: v }
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          // The segment arrangement: the pinned horizontal connected look,
          // or the vertical stack (the between-space token serves both
          // axes — 2dp rowGap/columnGap per the connected sets).
          flexDirection: vertical()
            ? 'column'
            : 'row',
          alignItems: 'stretch',
          // The hub's connected between-space: 2dp at every size.
          columnGap: vertical()
            ? 0
            : s().betweenSpace,
          rowGap: vertical()
            ? s().betweenSpace
            : 0,
          // Expand mode shares the parent's width (Compose's weighted
          // children do the same); vertically it shares the caller's
          // definite height and stretches width instead; otherwise the
          // group hugs its content.
          alignSelf: expand()
            ? 'stretch'
            : 'flex-start',
        },
        props.style,
      ]}
    >
      <Each of={props.options} key={o => o.id}>
        {(o, index) => {
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the ripple instance and the segment's
          // accessor closures live for the row's lifetime.
          const ripple = createRipple()
          const segDisabled = () => o().disabled === true
          const segSelected = () => props.value.includes(o().id)
          const colors = () =>
            buttonGroupColors({
              selected: segSelected(),
              disabled: segDisabled(),
            }, tokens)
          /**
           * The flat state-layer for hover/focus (theme helper: the
           * unselected container is transparent, so the layer renders
           * semi-transparent over the app surface; the selected segment
           * gets the layer pre-blended into its fill).
           */
          const layered = (alpha: number): string =>
            stateLayerBackground(colors().container, colors().stateLayer, alpha)
          /**
           * This row's position in the silhouette: the end segments
           * carry the outer (full) corners, every facing edge the inner
           * tokens. `index` is stable per row; the count is read
           * reactively in case the option list changes length.
           */
          const position = (): 'start' | 'middle' | 'end' | 'single' =>
            index() === 0
              ? props.options.length === 1
                ? 'single'
                : 'start'
              : index() === props.options.length - 1
                ? 'end'
                : 'middle'
          /**
           * The full radius (the outer silhouette + the selected inner
           * corners — the 50-percent row) — the connected container.shape row
           * already resolved `full` to half this size row's height.
           */
          const outer = () => s().outerCorner
          const morph = () => springTransition(s().pressSpring)

          // The press host (visual segment). In expand mode it is wrapped
          // in the weight shell below; the testID stays here so probes and
          // tests target the same node either way (its frame equals the
          // shell's — it fills the shell at width 100%).
          const segment = (
            <View
              role="button"
              disabled={segDisabled()}
              accessibilityState={segSelected()
                ? { selected: true }
                : undefined}
              testID={props.testID
                ? `${props.testID}-${o().id}`
                : o().id}
              hitSlop={axisSlop(s().height)}
              onPressDown={() => {
                // Disabled segments never take the expanded share.
                setPressed(segDisabled()
                  ? null
                  : o().id)
                if (!segDisabled())
                  ripple.touchProps.onPressDown()
              }}
              onTouchStart={(e) => {
                if (!segDisabled())
                  ripple.touchProps.onTouchStart(e)
              }}
              onHoverMove={ripple.touchProps.onHoverMove}
              onHoverOut={ripple.touchProps.onHoverOut}
              onPressUp={() => {
                setPressed(null)
                if (!segDisabled())
                  ripple.touchProps.onPressUp()
              }}
              onLayout={ripple.touchProps.onLayout}
              onPress={() => {
                if (segDisabled())
                  return
                setPressed(null)
                const id = o().id
                if (props.multiple) {
                  const current = props.value
                  props.onChange?.(
                    current.includes(id)
                      ? current.filter(v => v !== id)
                      : [...current, id],
                  )
                }
                else {
                  props.onChange?.([id])
                }
              }}
              android={{
                ripple: {
                  color: withAlpha(colors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
                  foreground: true,
                },
              }}
              style={[
                {
                  // Expand mode fills its weight shell along the shared
                  // axis (horizontal: the shell's width; vertical: the
                  // shell's height share); outside expand mode the fixed
                  // size token applies on the segment axis.
                  height: expand() && vertical()
                    ? '100%'
                    : s().height,
                  paddingLeft: s().leadingSpace,
                  paddingRight: s().trailingSpace,
                  columnGap: s().iconLabelSpace,
                  minWidth: s().minSegmentWidth,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors().container ?? undefined,
                  transitionProperty: 'backgroundColor, borderRadius',
                  ...morph(),
                  // Clips this segment's ink to its own rounded frame.
                  overflow: 'hidden',
                  // Press-expand (undefined outside expand mode): the
                  // segment fills its weight shell exactly; the weights
                  // live on the shell (see below).
                  width: expand() && !vertical()
                    ? '100%'
                    : undefined,
                },
                segmentRadii(
                  position(),
                  outer(),
                  segSelected()
                    ? s().selectedInnerCorner
                    : s().innerCorner,
                  vertical(),
                ),
              ]}
              hoverStyle={{
                backgroundColor: layered(stateLayerOpacityFrom(md, 'hover')),
              }}
              focusStyle={{
                backgroundColor: layered(stateLayerOpacityFrom(md, 'focus')),
              }}
              activeStyle={segmentRadii(
                position(),
                outer(),
                s().pressedInnerCorner,
                vertical(),
              )}
            >
              {/* The pressed ink (non-Android): clipped by this segment's
                  own rounded frame; color = the segment's state-layer
                  color, selection-aware. */}
              {IS_ANDROID
                ? null
                : ripple.ink(colors().stateLayer)}
              {/* Custom item: the caller's element IS the content (the
                  icon/label slots yield). It rides the managed chrome —
                  press host, silhouette, selection fill, expand weight —
                  and fades at the disabled content opacity when disabled
                  (the element-icon contract: the caller owns its color). */}
              {o().content != null
                ? (
                    segDisabled()
                      ? (
                          <View style={{
                            opacity: tokens.unselected.disabled.contentOpacity(),
                          }}
                          >
                            {o().content}
                          </View>
                        )
                      : (
                          o().content
                        )
                  )
                : (
                    <>
                      {renderIconSlot(
                        o().icon,
                        s().iconSize,
                        colors().icon,
                        segDisabled(),
                        tokens.unselected.disabled.contentOpacity(),
                      )}
                      {o().label != null
                        ? (
                            <Text style={[
                              typeStyleFrom(md, s().typeRole),
                              { color: colors().labelText },
                            ]}
                            >
                              {o().label}
                            </Text>
                          )
                        : null}
                    </>
                  )}
            </View>
          )
          // The press-expand shell: carries the spec weights over a
          // flexBasis-0 share of the group's width. It MUST stay free of
          // padding and border — the layout engine floors every flex
          // item's basis at its padding+border sum, so weights on the
          // padded segment itself would redistribute only the pool left
          // over after the three 48dp paddings (the packaged web build
          // measured ≈3.7% instead of the contracted 15% — the Taffy basis floor) instead
          // of the full width. On the shell, basis 0 survives the floor
          // and the weights share the whole (inner − gaps) width: the
          // pressed segment gains exactly the 15% multiplier of its
          // resting share. The engine's RN-default min-size 0 (no
          // automatic content minimum) keeps the shares unclamped.
          return expand()
            ? (
                <View
                  style={{
                    flexBasis: 0,
                    flexGrow: segmentGrow(
                      props.options.length,
                      pressedIndex(),
                      index(),
                      s().widthMultiplier,
                    ),
                    alignItems: 'stretch',
                  }}
                >
                  {segment}
                </View>
              )
            : (
                segment
              )
        }}
      </Each>
    </View>
  )
}
