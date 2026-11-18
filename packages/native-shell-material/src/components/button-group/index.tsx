/**
 * MD3 Expressive button groups — the two published variants over the ten
 * size sets:
 *
 * - CONNECTED: related actions laid out as one silhouette (the end segments
 *   carry the outer corners, the facing edges the inner-corner morph), the
 *   group spans the surface width and its segments share it (the hub's
 *   connected width rule). `expandOnPress` adds the Expressive press-width
 *   interaction; without it a press only changes shape (the connected rule).
 * - STANDARD: independent buttons separated by the standard sets' between
 *   space, the group hugs its content (the hub's standard width rule), a press
 *   grows the held button by the published 15% multiplier while the neighbors
 *   compress (the measured-width model), and a SELECTED button flips its
 *   shape (round↔square — the hub's selected-shape rule).
 *
 * A trailing `overflow` descriptor moves the options from its index into a
 * trailing Menu (the caller decides the breakpoint; the group never observes
 * the window). The group is ONE Tab stop: arrows (the group's axis) move the
 * focus, disabled segments are skipped, Home/End are the shared roving
 * helper's contract, and wrap is off (the hub publishes no wrap row).
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/ButtonGroup.kt
 *   (the standard ButtonGroup + the overflow indicator + the connected shape
 *   defaults)
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

import type { Bounds, JSX, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ButtonGroupTokenContract } from './tokens'
import { cleanup, computed, effect, LayoutAnimation, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed, noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { hitSlopForTarget, springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, stateLayerOpacityFrom, typeStyleFrom } from '../../foundation/token/read'
import { Menu, MenuItem } from '../menu'
import {
  BUTTON_GROUP_SIZE_TOKENS,
  BUTTON_GROUP_TOKEN_NAME,
  BUTTON_GROUP_TOKENS,
} from './tokens'

export * from './tokens'

export type ButtonGroupSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
/** The two published shapes (button-groups/specs.md "Default shape | Round, square"). */
export type ButtonGroupShape = 'round' | 'square'
/** The two published variants (overview/guidelines "Two variants: standard and connected"). */
export type ButtonGroupVariant = 'connected' | 'standard'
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

/**
 * The trailing overflow descriptor (guidelines §Behavior: "Buttons at the
 * trailing edge of the button group can be customized to collapse into an
 * overflow menu at smaller breakpoints"; the androidx `overflowIndicator`).
 * The CALLER decides when (a breakpoint observation is not invented); the
 * group only moves the options and keeps their behavior.
 */
export interface ButtonGroupOverflow {
  /** The index of the first option that collapses into the trailing menu. */
  from: number
  /** The trigger's spoken name (default "More options"). */
  label?: string
}

export interface ConnectedButtonGroupProps {
  /** The group's root view (measure it, focus it). */
  ref?: ViewRef | ((node: ViewRef) => void)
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
  /**
   * The variant: "connected" (default — the one silhouette, spanning the
   * surface) or "standard" (independent buttons, hugging the content; the
   * press-width interaction and the selected-shape flip).
   */
  variant?: ButtonGroupVariant
  /** "xs" 32 / "sm" 40 / "md" 56 (default) / "lg" 96 / "xl" 136 high. */
  size?: ButtonGroupSize
  /**
   * The resting silhouette. Default: "round" for connected (the connected
   * set's container.shape = corner.full row) and "square" for standard (the
   * page's standard figures). A SELECTED standard button flips round↔square
   * (guidelines §Behavior: "A selected button should change shape from round
   * to square, or square to round").
   */
  shape?: ButtonGroupShape
  /**
   * Connected only: span the surface width (default true — the hub's
   * "connected button group should span the width of the page or surface";
   * its segments share that width equally). `false` restores the old
   * content-hugging group. The STANDARD variant always hugs (the hub's
   * "standard button group hugs the width of the buttons inside").
   */
  stretch?: boolean
  /**
   * Collapse the options from `from` onward into a trailing overflow menu
   * (the caller decides the breakpoint; the group observes no window). The
   * trailing trigger is a segment-shaped button (the page leaves its look to
   * the caller; this family uses the group's own trailing segment + the
   * more-vert glyph), labelled "More options" by default. Those options keep
   * their disabled state and selection behavior in the menu.
   */
  overflow?: ButtonGroupOverflow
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

/** The public alias kept alongside the historical prop name. */
export type ButtonGroupProps = ConnectedButtonGroupProps

/**
 * The segment content metrics, from the button sets the button-groups page
 * defers to (`md.comp.button.<size>`) — cross-set values, not button-group
 * token rows, so they are renderer constants. `squareCorner` is the button
 * set's `container.shape` for the square form (md.comp.button.<size>:
 * xs/sm corner.medium, md corner.large, lg/xl corner.extraLarge).
 *
 * The XS/S rows keep the BUTTON sets' larger inner padding (12/16 — the
 * accessibility page's "Extra small and small button groups have larger
 * inner padding to ensure accessible targets") and the 48dp minimum width;
 * the 32/40 heights reach 48 through the axis hitSlop below.
 */
const CONTENT = {
  xs: {
    leadingSpace: 12,
    trailingSpace: 12,
    iconLabelSpace: 8,
    iconSize: 20,
    typeRole: 'labelLarge',
    minSegmentWidth: 48,
    squareCorner: 'medium',
  },
  sm: {
    leadingSpace: 16,
    trailingSpace: 16,
    iconLabelSpace: 8,
    iconSize: 20,
    typeRole: 'labelLarge',
    minSegmentWidth: 48,
    squareCorner: 'medium',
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
    squareCorner: 'large',
  },
  lg: {
    leadingSpace: 48,
    trailingSpace: 48,
    iconLabelSpace: 12,
    iconSize: 32,
    typeRole: 'headlineSmall',
    minSegmentWidth: 58,
    squareCorner: 'extraLarge',
  },
  xl: {
    leadingSpace: 64,
    trailingSpace: 64,
    iconLabelSpace: 16,
    iconSize: 40,
    typeRole: 'headlineLarge',
    minSegmentWidth: 58,
    squareCorner: 'extraLarge',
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
 * Outlined container stroke (OutlinedSegmentedButtonTokens.OutlineWidth,
 * 1dp). The hub publishes no button-group color rows; the stroke is what
 * makes an unselected button a container instead of a text button.
 */
const OUTLINE_WIDTH = 1

/** No stroke when `outline` is null (the selected fill is the container). */
function containerOutline(outline: string | null): ViewStyle {
  if (outline == null)
    return { borderWidth: 0 }
  return { borderWidth: OUTLINE_WIDTH, borderColor: outline }
}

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
 * The STANDARD variant's press-width model: the held button grows by the
 * published `pressed.item.width.multiplier` (15%) of its own measured width,
 * and the neighbors together give up exactly that gain in proportion to
 * their widths — the hub's "pressing a button also affects the width of
 * adjacent buttons" (guidelines §Behavior). Pure so the model is pinned
 * independently of layout (the headless API cannot read frames); the
 * renderer applies the returned widths only while the press is held.
 */
export function standardPressWidths(
  widths: readonly number[],
  pressedIndex: number,
  ratio: number,
): number[] {
  const rest = [...widths]
  if (pressedIndex < 0 || pressedIndex >= rest.length)
    return rest
  const total = rest.reduce((sum, width) => sum + width, 0)
  const pressedWidth = rest[pressedIndex] * (1 + ratio)
  const gain = pressedWidth - rest[pressedIndex]
  const neighborTotal = total - rest[pressedIndex]
  const neighborScale = neighborTotal > 0
    ? Math.max(0, 1 - gain / neighborTotal)
    : 1
  return rest.map((width, index) =>
    index === pressedIndex
      ? pressedWidth
      : width * neighborScale,
  )
}

/**
 * The CONNECTED silhouette's corner radii through the published rows: the
 * outer corners are `container.shape` (corner.full → half the height) in the
 * ROUND form; the SQUARE form derives them from the set's published
 * `inner-corner.corner-size` row (the only non-full connected corner row —
 * no invented square token). Facing edges use the rest/pressed/selected
 * inner-corner rows; `position` decides which edges are outer.
 */
export function buttonGroupSegmentRadii(
  position: 'start' | 'middle' | 'end' | 'single',
  shape: ButtonGroupShape,
  selected: boolean,
  pressed: boolean,
  rows: {
    readonly outer: number
    readonly inner: number
    readonly pressedInner: number
    readonly selectedInner: number
  },
  vertical: boolean,
): ViewStyle {
  const outer = shape === 'square'
    ? rows.inner
    : rows.outer
  const inner = pressed
    ? rows.pressedInner
    : selected
      ? rows.selectedInner
      : rows.inner
  return segmentRadii(position, outer, inner, vertical)
}

/**
 * The STANDARD segment's single corner value: the resting shape is the
 * caller's (`round` = corner.full / half the height, `square` = the button
 * set's per-size square row), and a SELECTED button FLIPS it
 * (guidelines §Behavior: "A selected button should change shape from round
 * to square, or square to round"). Exported pure for the fixture/tests.
 */
export function buttonGroupStandardRadius(
  shape: ButtonGroupShape,
  selected: boolean,
  squareRadius: number,
  fullRadius: number,
): number {
  // A selected button flips the resting shape, so a square segment becomes
  // round and a round one square.
  const useSquare = selected
    ? shape !== 'square'
    : shape === 'square'
  return useSquare
    ? squareRadius
    : fullRadius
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
  outline: string | null
  labelText: string
  icon: string
  stateLayer: string
} {
  const enabled = state.selected ? tokens.selected : tokens.unselected
  if (state.disabled) {
    return {
      container: enabled.disabled.container(),
      outline: enabled.disabled.outline(),
      labelText: enabled.disabled.labelText.color(),
      icon: enabled.disabled.icon.color(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: enabled.stateLayer(),
    }
  }
  return {
    container: enabled.container(),
    outline: enabled.outline(),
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

/**
 * A group of related actions or options in the hub's two variants
 * (button-groups/overview.md "Two variants: standard and connected"):
 * CONNECTED — the Expressive segmented-button replacement, one silhouette
 * whose segments report single- or multi-select pressed (toggle) states;
 * STANDARD — independently spaced buttons that hug their content,
 * redistribute width on press and flip the selected button's shape
 * (button-groups/guidelines.md §Behavior).
 */
export function ButtonGroup(props: ButtonGroupProps) {
  /**
   * The group's own component tokens (md.comp.buttonGroup.*), bound to the
   * nearest theme (a context lookup happens once per mount).
   */
  const md = useMaterialTheme()
  const tokens = useCompTokens<ButtonGroupTokenContract>(
    BUTTON_GROUP_TOKEN_NAME,
    BUTTON_GROUP_TOKENS,
  )

  const variant = (): ButtonGroupVariant => props.variant ?? 'connected'
  const isStandard = () => variant() === 'standard'
  /** Round is the connected token row (corner.full); the standard figures are square. */
  const shape = (): ButtonGroupShape =>
    props.shape ?? (isStandard()
      ? 'square'
      : 'round')

  // The segment currently held down (the press width/shape interaction).
  const pressed = signal<string | null>(null)
  const overflowOpen = signal(false)
  /** The measured natural widths, keyed by visible-segment index (standard press). */
  const measured = signal<Record<number, number>>({})

  // Reactive: read per use so a later `expandOnPress` change applies (a
  // captured const would keep the mode the component first ran with).
  const expand = () => props.expandOnPress === true

  // Reactive: the segment arrangement axis (default horizontal).
  const vertical = () => props.orientation === 'vertical'

  // The trailing overflow split: visible [0, from), collapsed [from, …).
  const visibleCount = () => props.overflow
    ? Math.max(0, Math.min(props.overflow.from, props.options.length))
    : props.options.length
  const visibleOptions = () => props.options.slice(0, visibleCount())
  const collapsedOptions = () => props.options.slice(visibleCount())
  const hasOverflow = () => collapsedOptions().length > 0
  const groupItems = () => visibleCount() + (hasOverflow()
    ? 1
    : 0)

  /**
   * ONE Tab stop for the group (accessibility.md §Initial focus: "The button
   * group container is not a focusable element. Initial focus should land on
   * the first button"; §Keyboard navigation: "Arrow keys | Navigate inside
   * the component", "Space or Enter | Activate a focused button"). The helper
   * gives the group its single stop (the first enabled button), arrows along
   * the group's axis, skipping disabled, and (its own shared contract, as
   * adopted by the rail/list/chip group) Home/End. Wrap is OFF: the page's
   * keyboard table publishes no wrap row and the pinned AndroidX group is a
   * plain focus traversal that does not wrap.
   */
  const roving = rovingFocus({
    count: groupItems,
    orientation: vertical()
      ? 'vertical'
      : 'horizontal',
    wrap: false,
    disabled: index => index < visibleCount()
      && visibleOptions()[index]?.disabled === true,
  })

  /**
   * Web drops the keyboard focus onto the body when a stop loses
   * `focusable` (the host blurs it, and `focus()` no-ops until the next
   * stop's tabIndex is 0). The group's session stays up across that
   * handoff, and the new stop is focused after the commit.
   */
  const segmentNodes: (ViewRef | undefined)[] = []
  let keyboardInside = false
  const onItemFocus = (notify: () => void) => {
    keyboardInside = true
    notify()
  }
  const onItemBlur = (index: number, notify: () => void) => {
    if (roving.active() !== index)
      return
    keyboardInside = false
    notify()
  }
  effect(() => {
    const index = roving.active()
    if (platform.os !== 'web' || !keyboardInside || index < 0)
      return
    const node = segmentNodes[index]
    if (node === undefined)
      return
    const timer = setTimeout(() => {
      if (!keyboardInside || roving.active() !== index)
        return
      node.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })

  // The pressed segment's visible index (−1 when none). The connected's
  // expand weights and the standard's measured-width model both key off it.
  const pressedIndex = computed(() => {
    const id = pressed()
    return id === null
      ? -1
      : visibleOptions().findIndex(o => o.id === id)
  })

  /**
   * The connected width rule (guidelines §Behavior: "The connected button
   * group should span the width of the page or surface it's placed on,
   * increasing the button widths inside"): the group spans by default and its
   * segments share the width equally (the weight shells). `stretch={false}`
   * is the explicit old hug; `expandOnPress` implies the span (the existing
   * expressive behavior). The STANDARD variant always hugs (the same page:
   * "The standard button group hugs the width of the buttons inside").
   */
  const stretched = () => !isStandard() && !vertical() && (props.stretch !== false || expand())
  /** The weight shells: the stretched connected row, or the vertical expand pool. */
  const shells = () => !isStandard() && (stretched() || (vertical() && expand()))

  /**
   * The standard press-width model over the MEASURED segment widths (the
   * page: "pressing a button also affects the width of adjacent buttons"): a
   * hug group has no definite width to share, so the natural widths come from
   * each row's own onLayout frame; until measured, a press reports without a
   * width animation. The pure model is exported and pinned independently.
   */
  const standardWidths = computed(() => {
    if (!isStandard() || pressedIndex() < 0)
      return undefined
    const widths = visibleOptions().map((_, index) => measured()[index] ?? 0)
    if (widths.some(width => width <= 0))
      return undefined
    // eslint-disable-next-line ts/no-use-before-define -- `s` is a body-scoped computed read lazily
    return standardPressWidths(widths, pressedIndex(), s().widthMultiplier)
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

  /** Announces the frame change, then grows/compresses (the connected expand). */
  const setPressed = (id: string | null) => {
    if (isStandard()) {
      // The standard's widths transition natively; the pressed id drives them.
      pressed.set(id)
      return
    }
    if (!expand())
      return
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(pressLayoutSpring())
    pressed.set(id)
  }

  /** The shared press action (the segments AND the overflow menu rows). */
  const pressOption = (option: ButtonGroupOption) => {
    if (option.disabled)
      return
    const id = option.id
    if (props.multiple) {
      const current = props.value
      props.onChange?.(
        current.includes(id)
          ? current.filter(value => value !== id)
          : [...current, id],
      )
    }
    else {
      props.onChange?.([id])
    }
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
      height: isStandard()
        ? standard.container.height()
        : connected.container.height(),
      betweenSpace: isStandard()
        ? standard.betweenSpace()
        : connected.betweenSpace(),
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
      squareCorner: content.squareCorner,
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

  /** The segment transition (the standard set's spring; reduced motion lands). */
  const morph = () => ({
    ...springTransition(s().pressSpring, bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })

  /**
   * The connected silhouette's radius rows (the square form derives its outer
   * corners from the published inner-corner row — see
   * buttonGroupSegmentRadii). The standard variant uses one radius per
   * segment and flips it on selection.
   */
  const connectedRows = () => ({
    outer: s().outerCorner,
    inner: s().innerCorner,
    pressedInner: s().pressedInnerCorner,
    selectedInner: s().selectedInnerCorner,
  })
  const squareRadius = () => cornerRadiusFrom(md, s().squareCorner, s().height)

  // The trailing overflow trigger's node (the Menu anchor) and its ripple.
  let triggerNode: ViewRef | undefined
  const triggerRipple = createRipple()
  const triggerColors = () => buttonGroupColors({ selected: false }, tokens)

  /** The trailing overflow trigger: the group's trailing segment + more-vert. */
  const overflowTrigger = () => {
    const at = groupItems() - 1
    const ri = roving.itemProps(at)
    const segment = (
      <View
        ref={(node) => {
          ri.ref(node)
          triggerNode = node
          segmentNodes[at] = node
        }}
        role="button"
        focusable={roving.isStop(at)}
        accessibilityLabel={props.overflow?.label ?? 'More options'}
        accessibilityState={{
          expanded: overflowOpen(),
        }}
        testID={props.testID
          ? `${props.testID}-overflow`
          : undefined}
        hitSlop={axisSlop(s().height)}
        onFocus={() => onItemFocus(() => ri.onFocus())}
        onBlur={() => onItemBlur(at, () => ri.onBlur())}
        onTouchStart={e => triggerRipple.touchProps.onTouchStart(e)}
        onPressDown={e => triggerRipple.touchProps.onPressDown(e)}
        onPressUp={() => triggerRipple.touchProps.onPressUp()}
        onLayout={triggerRipple.touchProps.onLayout}
        onPress={() => overflowOpen.update(open => !open)}
        android={{
          ripple: {
            color: withAlpha(triggerColors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
            foreground: true,
          },
        }}
        style={[
          {
            height: shells() && vertical()
              ? '100%'
              : s().height,
            paddingLeft: s().leadingSpace,
            paddingRight: s().trailingSpace,
            minWidth: s().minSegmentWidth,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: triggerColors().container ?? undefined,
            ...containerOutline(triggerColors().outline),
            transitionProperty: 'backgroundColor, borderRadius',
            ...morph(),
            overflow: 'hidden',
            width: shells() && !vertical()
              ? '100%'
              : undefined,
          },
          isStandard()
            ? {
                borderRadius: buttonGroupStandardRadius(shape(), false, squareRadius(), s().height / 2),
              }
            : buttonGroupSegmentRadii(
                groupItems() === 1
                  ? 'single'
                  : 'end',
                shape(),
                false,
                false,
                connectedRows(),
                vertical(),
              ),
        ]}
        hoverStyle={{
          backgroundColor: stateLayerBackground(
            triggerColors().container,
            triggerColors().stateLayer,
            stateLayerOpacityFrom(md, 'hover'),
          ),
        }}
        focusStyle={{
          backgroundColor: stateLayerBackground(
            triggerColors().container,
            triggerColors().stateLayer,
            stateLayerOpacityFrom(md, 'focus'),
          ),
        }}
      >
        {IS_ANDROID
          ? null
          : triggerRipple.ink(triggerColors().stateLayer)}
        <Icon name="more-vert" size={s().iconSize} color={triggerColors().icon} />
      </View>
    )
    // The trigger shares the connected width like any segment.
    return shells()
      ? (
          <View style={{ flexBasis: 0, flexGrow: 1, alignItems: 'stretch' }}>
            {segment}
          </View>
        )
      : segment
  }

  /** The trailing overflow Menu (the collapsed options keep their behavior). */
  const overflowMenu = () => (
    <Menu
      open={overflowOpen()}
      onDismiss={() => overflowOpen.set(false)}
      anchor={triggerNode}
      testID={props.testID
        ? `${props.testID}-overflow-menu`
        : undefined}
    >
      <Each of={collapsedOptions()} key={option => option.id}>
        {option => (
          <MenuItem
            label={option().label ?? option().accessibilityLabel ?? option().id}
            icon={option().icon}
            disabled={option().disabled}
            selected={props.value.includes(option().id)}
            selectMode={props.multiple
              ? 'multiple'
              : 'single'}
            onPress={() => {
              overflowOpen.set(false)
              pressOption(option())
            }}
            testID={props.testID
              ? `${props.testID}-overflow-${option().id}`
              : undefined}
          />
        )}
      </Each>
    </Menu>
  )

  return (
    <>
      <View
        // Spread, never `ref={props.ref}`: the compiler writes a ref value
        // that is neither a signal nor a function back into `props`, and a
        // props object (a spread/merge proxy here) is read-only — the write
        // throws. Absent from the spread when the caller passed none.
        {...(props.ref
          ? { ref: props.ref }
          : {})}
        testID={props.testID}
        class={props.class}
        style={[
          {
            // The segment arrangement axis. The gap is the variant's
            // between-space row (connected 2dp; standard 18/12/8/8/8dp — the
            // larger XS/S paddings the a11y target rule asks for).
            flexDirection: vertical()
              ? 'column'
              : 'row',
            alignItems: 'stretch',
            columnGap: vertical()
              ? 0
              : s().betweenSpace,
            rowGap: vertical()
              ? s().betweenSpace
              : 0,
            // The connected variant spans the surface width (the hub's width
            // rule); the standard hugs its buttons; `stretch={false}` is the
            // explicit connected opt-out.
            alignSelf: stretched()
              ? 'stretch'
              : 'flex-start',
          },
          props.style,
        ]}
      >
        <Each of={visibleOptions()} key={o => o.id}>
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
            /** This row's position in the group (the overflow trigger is the end). */
            const position = (): 'start' | 'middle' | 'end' | 'single' =>
              index() === 0
                ? groupItems() === 1
                  ? 'single'
                  : 'start'
                : index() === groupItems() - 1
                  ? 'end'
                  : 'middle'
            const standardRadius = () => buttonGroupStandardRadius(
              shape(),
              segSelected(),
              squareRadius(),
              s().height / 2,
            )
            /**
             * The segment's corner mask: the connected silhouette (or its
             * square derivation) or the standard's single radius; `held` is
             * the pressed inner-corner row (the connected activeStyle).
             */
            const mask = (held: boolean): ViewStyle => isStandard()
              ? {
                  borderRadius: standardRadius(),
                }
              : buttonGroupSegmentRadii(
                  position(),
                  shape(),
                  segSelected(),
                  held,
                  connectedRows(),
                  vertical(),
                )
            const rovingItem = roving.itemProps(index())
            /** The standard's pressed width target (undefined outside a press). */
            const pressedWidth = () => isStandard()
              ? standardWidths()?.[index()]
              : undefined
            const width = () => shells() && !vertical()
              ? '100%'
              : pressedWidth()
            // The press host (visual segment). In the shell modes it is
            // wrapped in the weight shell below; the testID stays here so
            // tests target the same node either way. It reports `pressed` —
            // ARIA's aria-pressed on the button role (nsh's toggle-button
            // mapping, and what the web platform encodes).
            const segment = (
              <View
                ref={(node) => {
                  rovingItem.ref(node)
                  segmentNodes[index()] = node
                }}
                role="button"
                disabled={segDisabled()}
                focusable={roving.isStop(index())}
                accessibilityLabel={o().accessibilityLabel}
                accessibilityState={{
                  pressed: segSelected(),
                }}
                testID={props.testID
                  ? `${props.testID}-${o().id}`
                  : o().id}
                hitSlop={axisSlop(s().height)}
                onFocus={() => onItemFocus(() => rovingItem.onFocus())}
                onBlur={() => onItemBlur(index(), () => rovingItem.onBlur())}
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
                onLayout={(e: { bounds: Bounds }) => {
                  ripple.touchProps.onLayout(e)
                  // The standard press model needs the natural widths; the
                  // connected's weights do not read frames.
                  if (isStandard() && pressed() === null) {
                    // Resting widths only. A press frame is the 15% model's
                    // output; recording it multiplies the held button again
                    // on every layout (the width runs away to the engine max).
                    const width = e.bounds.size.width
                    measured.update(m => m[index()] === width
                      ? m
                      : { ...m, [index()]: width })
                  }
                }}
                onPress={() => {
                  if (segDisabled())
                    return
                  setPressed(null)
                  pressOption(o())
                }}
                android={{
                  ripple: {
                    color: withAlpha(colors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
                    foreground: true,
                  },
                }}
                style={[
                  {
                    // Shell modes fill their weight shell along the shared
                    // axis; outside them the size token applies. The standard
                    // press replaces the width with the measured target.
                    height: shells() && vertical()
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
                    ...containerOutline(colors().outline),
                    transitionProperty: isStandard()
                      ? 'backgroundColor, borderRadius, width'
                      : 'backgroundColor, borderRadius',
                    ...morph(),
                    // Clips this segment's ink to its own rounded frame.
                    overflow: 'hidden',
                    width: width(),
                  },
                  mask(false),
                ]}
                hoverStyle={{
                  backgroundColor: layered(stateLayerOpacityFrom(md, 'hover')),
                }}
                focusStyle={{
                  backgroundColor: layered(stateLayerOpacityFrom(md, 'focus')),
                }}
                activeStyle={mask(true)}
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
            // The weight shell: carries the spec weights over a flexBasis-0
            // share of the group's width (connected stretch) or of the
            // caller's definite height (vertical expand) — it MUST stay free
            // of padding and border (the layout engine floors a flex item's
            // basis at padding+border). Outside the shell modes the segment
            // sizes itself (the standard hug).
            return shells()
              ? (
                  <View
                    style={{
                      flexBasis: 0,
                      flexGrow: expand()
                        ? segmentGrow(visibleCount(), pressedIndex(), index(), s().widthMultiplier)
                        : 1,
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
        {hasOverflow()
          ? overflowTrigger()
          : null}
      </View>
      {hasOverflow()
        ? overflowMenu()
        : null}
    </>
  )
}

/**
 * The historical export: the connected variant kept as an alias of the new
 * `ButtonGroup` (the default variant; the wrapper pins it so existing call
 * sites do not depend on the default).
 */
export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  return <ButtonGroup {...props} variant="connected" />
}
