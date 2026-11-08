/**
 * MD3 Expressive connected button group: related ACTIONS laid out as separate
 * rounded segments (each its own press host — the outer silhouette corners on
 * the end segments, the inner-corner morph on the facing edges) with an
 * optional `expandOnPress` width interaction.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {specs,accessibility}.md
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { JSX, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ButtonGroupTokenContract } from './tokens'
import { computed, LayoutAnimation, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed, noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, stateLayerOpacityFrom, typeStyleFrom } from '../../foundation/token/read'
import {
  BUTTON_GROUP_SIZE_TOKENS,
  BUTTON_GROUP_TOKEN_NAME,
  BUTTON_GROUP_TOKENS,
} from './tokens'

export * from './tokens'

export type ButtonGroupSize = 'sm' | 'md'
// UNIMPLEMENTED(variant): sizes XS, L, XL — .agents/skills/material-design/references/components/button-groups/specs.md "Size | XS, S, M, L, XL" (only the small and medium rows resolve here).
// UNIMPLEMENTED(variant): the square default shape — .agents/skills/material-design/references/components/button-groups/specs.md "Default shape | Round, square"; the connected silhouette is container.shape (full) plus the inner-corner rows only.
/**
 * An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color).
 */
export type ButtonGroupIcon = IconSource | JSX.Element

export interface ButtonGroupOption {
  id: string
  label?: string
  /**
   * What screen readers read instead of the texts inside — the name of an
   * icon-only or `content` segment, which carries no text of its own
   * (icon-buttons/accessibility.md: it "describes the action the button is
   * executing", such as "Add to favorites").
   */
  accessibilityLabel?: string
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
 * The segment content metrics, from the button sets the button-groups page
 * defers to (`md.comp.button.small` / `md.comp.button.medium`) — cross-set
 * values, not button-group token rows, so they are renderer constants.
 */
const CONTENT = {
  sm: {
    leadingSpace: 16,
    trailingSpace: 16,
    iconLabelSpace: 8,
    iconSize: 20,
    typeRole: 'labelLarge',
    minSegmentWidth: 48,
  },
  md: {
    leadingSpace: 24,
    trailingSpace: 24,
    iconLabelSpace: 8,
    iconSize: 24,
    typeRole: 'titleMedium',
    // The hub names a 48dp minimum for XS/S only; md takes androidx's
    // ButtonDefaults.MinWidth (58dp).
    minSegmentWidth: 58,
  },
} as const

/**
 * The press-expand LayoutAnimation duration: nsh expresses a spring as a
 * damping fraction + duration, and the fraction is the standard set's live
 * `…motion.spring.damping` row; only the duration is an engineering projection
 * (≈ medium1).
 */
const PRESS_SPRING_DURATION = 250

/**
 * Single press feedback: Android's native ripple draws the pressed state
 * (the state-layer color at the pressed alpha); other platforms render the
 * ported ./ripple ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The flex weight of segment `index` of `count` while `pressedIndex` is
 * held down (expand mode) — the spec weight model: resting 1, the pressed
 * segment 1+ratio, each neighbor 1−ratio/(count−1). The weights ride a
 * padding-free shell per segment (the engine floors a flex item's basis at
 * padding+border, so the padded segment itself would dilute the shares — see
 * the shell comment in ConnectedButtonGroup); over the shell's flexBasis-0
 * share the pressed segment therefore gains exactly the standard set's
 * multiplier of its resting width, funded proportionally by the neighbors.
 * `ratio` is the `standard.<size>.pressed.item.width.multiplier` token read by
 * the caller, so the model and its spec row cannot disagree. Exported because
 * the headless test API cannot read layout; pure, so it is safe in JSX.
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
    = isIconSource(spec)
      ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      : spec
  return disabled
    ? <View style={{ opacity: disabledOpacity }}>{icon}</View>
    : icon
}

// UNIMPLEMENTED(variant): the standard button group — .agents/skills/material-design/references/components/button-groups/overview.md "Two variants: standard and connected"; only the connected group exists (expandOnPress borrows the standard sets' press-width rows, not the variant).
/**
 * A connected group of related actions or options — the Expressive replacement
 * for the baseline segmented button (button-groups/guidelines.md: "Connected
 * groups should replace the baseline segmented button"), whose single- and
 * multi-select each segment reports as a pressed (toggle) state.
 */
export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  /**
   * The group's own component tokens (md.comp.buttonGroup.*), bound to the
   * nearest theme (a context lookup happens once per mount).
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
   * commit: the damping fraction is the standard set's live spring token, the
   * duration PRESS_SPRING_DURATION.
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
    if (layoutAnimationAllowed())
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

  // UNIMPLEMENTED(behavior, platform limitation): arrow-key movement inside
  // the group — .agents/skills/material-design/references/components/button-groups/accessibility.md
  // "Arrow keys | Navigate inside the component"; nsh hands key events to
  // inputs (`onKeyPress`) and to a global `keymap` only, so a View cannot hear
  // the arrows (Tab/Space/Enter stay the platform's).
  // UNIMPLEMENTED(behavior): trailing segments collapsing into an overflow
  // menu — .agents/skills/material-design/references/components/button-groups/guidelines.md
  // "Buttons at the trailing edge of the button group can be customized to
  // collapse into an overflow menu at smaller breakpoints".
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
          // UNIMPLEMENTED(behavior): the connected group spanning the surface
          // width — .agents/skills/material-design/references/components/button-groups/guidelines.md
          // "The connected button group should span the width of the page or
          // surface it’s placed on"; it stretches only in expandOnPress mode
          // and otherwise hugs its content.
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
          const morph = () => ({
            ...springTransition(s().pressSpring, bezierFrom(md, 'standard')),
            // The held segment's corner radius/width morph is spatial.
            ...noTransitionWhenReduced(),
          })

          // The press host (visual segment). In expand mode it is wrapped
          // in the weight shell below; the testID stays here so probes and
          // tests target the same node either way (its frame equals the
          // shell's — it fills the shell at width 100%). It reports `pressed`
          // — ARIA's aria-pressed on the button role (nsh's toggle-button
          // mapping, and what the web platform encodes); `selected` would
          // encode to aria-selected, which the button role does not take.
          // `disabled` is implied by the prop.
          const segment = (
            <View
              role="button"
              disabled={segDisabled()}
              accessibilityLabel={o().accessibilityLabel}
              accessibilityState={{
                pressed: segSelected(),
              }}
              testID={props.testID
                ? `${props.testID}-${o().id}`
                : o().id}
              hitSlop={axisSlop(s().height)}
              onPressDown={(e) => {
                // Disabled segments never take the expanded share.
                setPressed(segDisabled()
                  ? null
                  : o().id)
                if (!segDisabled())
                  ripple.touchProps.onPressDown(e)
              }}
              onTouchStart={(e) => {
                if (!segDisabled())
                  ripple.touchProps.onTouchStart(e)
              }}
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
