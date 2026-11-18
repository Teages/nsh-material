/**
 * MD3 Expressive button groups: CONNECTED (one silhouette whose segments share
 * the surface width) and STANDARD (independent buttons that hug their content,
 * grow the held button by the published 15% and flip the selected shape), over
 * the five published size sets each, plus a trailing overflow menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/ButtonGroup.kt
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
/** The two published shapes (specs.md "Default shape | Round, square"). */
export type ButtonGroupShape = 'round' | 'square'
/** The two published variants (overview: "Two variants: standard and connected"). */
export type ButtonGroupVariant = 'connected' | 'standard'
/** An icon slot: a name (sized + colored here) or a caller element (caller owns both). */
export type ButtonGroupIcon = IconSource | JSX.Element

export interface ButtonGroupOption {
  id: string
  label?: string
  /** The name an icon-only or `content` segment carries instead of visible text (icon-buttons/accessibility.md). */
  accessibilityLabel?: string
  /** The action's icon: a name (colored per the selection and disabled states) or an element (caller owns its color). */
  icon?: ButtonGroupIcon
  /** Custom item (androidx `ButtonGroupScope.customItem`): a caller element as the segment's ENTIRE content. */
  content?: JSX.Element
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean
}

/**
 * The trailing overflow descriptor (guidelines §Behavior); the CALLER decides
 * the breakpoint.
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
  /** Selected (last-fired) ids: one for single-select, any set with `multiple`. */
  value: string[]
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void
  /** Expressive press-expand: the held segment grows by the hub's 15% width multiplier, neighbors compress. */
  expandOnPress?: boolean
  /** "connected" (default — one silhouette spanning the surface) or "standard". */
  variant?: ButtonGroupVariant
  /** "xs" 32 / "sm" 40 / "md" 56 (default) / "lg" 96 / "xl" 136 high. */
  size?: ButtonGroupSize
  /** The resting silhouette (default round for connected, square for standard); a selected standard button flips it. */
  shape?: ButtonGroupShape
  /** Connected only: span the surface width (default true — the hub's connected width rule). */
  stretch?: boolean
  /** Collapse the options from `from` onward into a trailing more-vert menu, keeping their state. */
  overflow?: ButtonGroupOverflow
  /**
   * "horizontal" (default) or "vertical" — the same tokens transposed. A vertical
   * `expandOnPress` group shares the caller's definite HEIGHT.
   */
  orientation?: 'horizontal' | 'vertical'
  /** Layout-only classes, merged after the component's own. */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string
}

export type ButtonGroupProps = ConnectedButtonGroupProps

/**
 * The segment content metrics, from the button sets the page defers to
 * (`md.comp.button.<size>` — cross-set values, so renderer constants). The XS/S
 * rows keep the button sets' larger inner padding and 48dp minimum.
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

/** The press-expand LayoutAnimation duration (≈ medium1; the damping fraction is the live spring row). */
const PRESS_SPRING_DURATION = 250

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/** `OutlinedSegmentedButtonTokens.OutlineWidth` (1dp): the hub publishes no button-group color rows. */
const OUTLINE_WIDTH = 1

/** No stroke when `outline` is null (the selected fill is the container). */
function containerOutline(outline: string | null): ViewStyle {
  if (outline == null)
    return { borderWidth: 0 }
  return { borderWidth: OUTLINE_WIDTH, borderColor: outline }
}

/**
 * The expand-mode flex weight of segment `index` while `pressedIndex` is held:
 * resting 1, pressed 1+ratio, each neighbor 1−ratio/(count−1).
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
 * The STANDARD press-width model: the held button grows by `ratio` of its own
 * measured width, the neighbors give up that gain proportionally.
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
 * The CONNECTED silhouette's radii through the published rows: outer corners
 * are `container.shape` (round) or the `inner-corner` row (square).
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

/** The STANDARD segment's single corner, FLIPPED when selected (guidelines §Behavior). */
export function buttonGroupStandardRadius(
  shape: ButtonGroupShape,
  selected: boolean,
  squareRadius: number,
  fullRadius: number,
): number {
  const useSquare = selected
    ? shape !== 'square'
    : shape === 'square'
  return useSquare
    ? squareRadius
    : fullRadius
}

/**
 * The colors of one segment for a selection/disabled state, read from
 * `md.comp.buttonGroup.*` — null = transparent.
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
      // Unused while disabled; reported for completeness.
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

/** The four-corner radii of one segment at its row position (`vertical` transposes it). */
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

/** An icon slot: a name (sized + colored here) or the caller's element (untouched, but faded when disabled). */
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
 * A group of related actions or options: connected (one silhouette) or
 * standard, over the five published sizes.
 */
export function ButtonGroup(props: ButtonGroupProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<ButtonGroupTokenContract>(
    BUTTON_GROUP_TOKEN_NAME,
    BUTTON_GROUP_TOKENS,
  )

  const variant = (): ButtonGroupVariant => props.variant ?? 'connected'
  const isStandard = () => variant() === 'standard'
  /** The shape default: round for connected, square for standard. */
  const shape = (): ButtonGroupShape =>
    props.shape ?? (isStandard()
      ? 'square'
      : 'round')

  const pressed = signal<string | null>(null)
  const overflowOpen = signal(false)
  const measured = signal<Record<number, number>>({})

  const expand = () => props.expandOnPress === true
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
   * ONE Tab stop for the group (accessibility.md §Initial focus, §Keyboard
   * navigation). Wrap is OFF: the page publishes no wrap row.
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
   * Web drops the focus onto the body when a stop loses `focusable` (the host
   * blurs it, `focus()` no-ops until the next tabIndex is set).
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

  // The pressed segment's visible index (−1 when none).
  const pressedIndex = computed(() => {
    const id = pressed()
    return id === null
      ? -1
      : visibleOptions().findIndex(o => o.id === id)
  })

  /**
   * The connected width rule (guidelines §Behavior: it "should span the width of
   * the page or surface"): stretched by default; STANDARD always hugs.
   */
  const stretched = () => !isStandard() && !vertical() && (props.stretch !== false || expand())
  const shells = () => !isStandard() && (stretched() || (vertical() && expand()))

  /**
   * The standard press-width model over the MEASURED widths: a hug group has no
   * definite width to share, and until every row reports one a press animates
   * no width.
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

  /** The one LayoutAnimation config for the expand and the release commit. */
  const pressLayoutSpring = (): import('nsh').LayoutAnimationConfig => ({
    duration: PRESS_SPRING_DURATION,
    // eslint-disable-next-line ts/no-use-before-define -- `s` is a body-scoped computed read lazily
    update: { type: 'spring', springDamping: s().pressSpring.damping },
  })

  const setPressed = (id: string | null) => {
    if (isStandard()) {
      pressed.set(id)
      return
    }
    if (!expand())
      return
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(pressLayoutSpring())
    pressed.set(id)
  }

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

  // A computed so a dynamic `size` re-resolves the hub geometry and content metrics.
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

  /** The 48dp target lift stays off the between-segment axis: top/bottom on a row, left/right in a column. */
  const axisSlop = (height: number): Record<string, number> | undefined => {
    const v = hitSlopForTarget(height, height)
    if (v === undefined)
      return undefined
    return vertical()
      ? { left: v, right: v }
      : { top: v, bottom: v }
  }

  const morph = () => ({
    ...springTransition(s().pressSpring, bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })

  /** The radius rows of the connected silhouette (the square form takes theirs from `inner-corner`). */
  const connectedRows = () => ({
    outer: s().outerCorner,
    inner: s().innerCorner,
    pressedInner: s().pressedInnerCorner,
    selectedInner: s().selectedInnerCorner,
  })
  const squareRadius = () => cornerRadiusFrom(md, s().squareCorner, s().height)

  let triggerNode: ViewRef | undefined
  const triggerRipple = createRipple()
  const triggerColors = () => buttonGroupColors({ selected: false }, tokens)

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
    // The trigger shares the connected width.
    return shells()
      ? (
          <View style={{ flexBasis: 0, flexGrow: 1, alignItems: 'stretch' }}>
            {segment}
          </View>
        )
      : segment
  }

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
        // NOTE: spread, never `ref={props.ref}` — the compiler writes a ref
        // value neither signal nor function back into the read-only props
        // proxy and the write throws.
        {...(props.ref
          ? { ref: props.ref }
          : {})}
        testID={props.testID}
        class={props.class}
        style={[
          {
            // The gap is the variant's between-space row (standard XS/S carry the a11y padding).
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
            alignSelf: stretched()
              ? 'stretch'
              : 'flex-start',
          },
          props.style,
        ]}
      >
        <Each of={visibleOptions()} key={o => o.id}>
          {(o, index) => {
            const ripple = createRipple()
            const segDisabled = () => o().disabled === true
            const segSelected = () => props.value.includes(o().id)
            const colors = () =>
              buttonGroupColors({
                selected: segSelected(),
                disabled: segDisabled(),
              }, tokens)
            /** The flat state layer: transparent over an unselected container, pre-blended into a selected fill. */
            const layered = (alpha: number): string =>
              stateLayerBackground(colors().container, colors().stateLayer, alpha)
            /** This row's position (the overflow trigger is the end). */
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
            /** The segment's corner mask; `held` takes the pressed inner-corner row. */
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
            const pressedWidth = () => isStandard()
              ? standardWidths()?.[index()]
              : undefined
            const width = () => shells() && !vertical()
              ? '100%'
              : pressedWidth()
            // The press host (visual segment), wrapped in the weight shell in
            // shell modes; the testID stays here either way. NOTE: it reports
            // `pressed` — aria-pressed on the button role (nsh's toggle-button
            // mapping); `checked` is not a button-role state.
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
                  if (isStandard() && pressed() === null) {
                    // Resting widths only: recording a press frame feeds the 15%
                    // model its own output and the width runs away on every layout.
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
                    // Shell modes fill the weight shell; the standard press replaces the width.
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
                {/* The pressed ink (non-Android), clipped by this segment's own frame. */}
                {IS_ANDROID
                  ? null
                  : ripple.ink(colors().stateLayer)}
                {/* Custom item: the caller's element IS the content, riding the
                    managed chrome and fading at the disabled content opacity. */}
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
            // The weight shell: the spec weights ride a flexBasis-0 share, so it
            // MUST stay free of padding and border (the engine floors a flex item's
            // basis at padding+border).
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

/** The historical export: `ButtonGroup` with the variant pinned to connected. */
export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  return <ButtonGroup {...props} variant="connected" />
}
