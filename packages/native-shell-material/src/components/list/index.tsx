/**
 * MD3 lists: `List` / `ListItem` (the grouping surface and its row — the
 * expressive shape ladder, the hub's selection/disabled/interaction rows and
 * optional swipe-to-dismiss) and `ListExpandGroup` (the folder-like expand
 * interaction).
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ListTokens.kt
 */

import type { JSX, LayoutAnimationConfig, PressEvent, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { RovingFocus } from '../../foundation/roving-focus'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SpringToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ListTokenContract } from './tokens'
import { cleanup, computed, context, createAnimatedValue, effect, LayoutAnimation, PanResponder, platform, reduceMotion, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed, noTransitionWhenReduced, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { blend, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springConfigFrom, springFrom } from '../../foundation/token/read'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

export * from './tokens'

/** An icon slot: a name from ./icon (drawn at 20dp in the state's icon color) or a caller element. */
export type ListItemSlot = IconSource | JSX.Element

/** The selection model a list declares. */
export type ListSelectionMode = 'single' | 'multiple'

/** One supplementary trailing action of a multi-action row: its own press host and accessible name. */
export interface ListItemAction {
  /** The action's spoken name ("Archive", "Delete") — its icon is decorative. */
  accessibilityLabel: string
  /** The visible slot: an icon name from ./icon, or a caller element. */
  content: ListItemSlot
  onPress?: () => void
  disabled?: boolean
  testID?: string
}

export interface ListProps {
  /** The rows (usually `ListItem`s, dividers between them). */
  children?: JSX.Element
  /** Visual style: `"standard"` (default), `"segmented"` (2dp row gaps) or `"baseline"` (square rows). */
  variant?: 'standard' | 'segmented' | 'baseline'
  /** `"single"` makes each row a radio in a `radiogroup`, `"multiple"` a checkbox in a named group. */
  selectionMode?: ListSelectionMode
  /**
   * The container's accessible name (e.g. "Choose a bread"). PLATFORM LIMIT(iOS):
   * `radiogroup` and `list` are not container roles there, so a labelled one
   * would swallow the rows.
   */
  accessibilityLabel?: string
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export interface ListItemProps {
  /** The primary text (label-text: body-large). */
  headline: string
  /** The secondary text (body-medium, one line ellipsized); makes the row two-line (72dp). */
  supporting?: string
  /** Small text above the headline (label-small); with `supporting` the row is three-line (88dp). */
  overline?: string
  /** Leading element or icon name (drawn at the expressive 20dp). */
  leading?: ListItemSlot
  /** Trailing element or icon name (drawn at 20dp). */
  trailing?: ListItemSlot
  /** Trailing meta text (label-small, e.g. a timestamp), left of `trailing`. */
  trailingText?: string
  /** Makes the row pressable (an implied button — the only rows that ripple). */
  onPress?: (e?: PressEvent) => void
  /** A press held for the long-press delay; the selection-mode semantics it serves are the caller's. */
  onLongPress?: (e?: PressEvent) => void
  /** Reports accessibilityState.expanded (expandable rows; visual state stays the caller's). */
  expanded?: boolean
  /** Blocks presses and dims the content (0.38). */
  disabled?: boolean
  /** Fills the container secondary-container and recolors all content on-secondary-container. */
  selected?: boolean
  /**
   * The row is being dragged (baseline set only). VISUAL ONLY — the caller
   * tracks its own drag and reorders its data; the expressive set publishes no
   * dragged rows, so the prop is ignored outside `variant="baseline"`.
   */
  dragged?: boolean
  /** Each action renders as its own labelled button, so the row stops being one accessibility element. */
  actions?: ListItemAction[]
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** androidx ListItem.kt:1504 — the shape/color morph spring (no hub motion row). */
const PRESS_SPRING: SpringToken = 'fastSpatial'
/**
 * Hub `md.comp.list.focus.indicator.thickness` / `outline.offset` resolve to
 * 3dp / -3dp. The sys snapshot leaves both null, so `listFocusIndicator` stays
 * empty until a theme assigns them and the row paints this ring instead.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3
/** accessibility.md minimum touch target. */
const MIN_TOUCH_TARGET = 48
/** The selection mark drawn beside a `selectionMode` row (20dp, the row's icon size). */
const SELECTION_MARK = 20
/** androidx SwipeToDismissBoxDefaults.positionalThreshold. */
const DISMISS_POSITIONAL_THRESHOLD = 56

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** iOS: the one platform where a labelled `list`/`radiogroup` swallows its rows. */
const IS_IOS = platform.os === 'ios'

/** The row's color/shape transition, projected from the reading scope's spring row. */
function shapeTransition(md: BaseTheme, reduced: boolean = reduceMotion()): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  return {
    transitionProperty: 'backgroundColor, borderRadius',
    ...springTransition(springFrom(md, PRESS_SPRING), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(reduced),
  }
}
/** The expand/reveal layout spring (fastSpatial over medium2: damping 0.9 / 250ms). */
const EXPAND_LAYOUT_SPRING: LayoutAnimationConfig = {
  duration: 250,
  update: { type: 'spring', springDamping: 0.9 },
  create: { type: 'spring', springDamping: 0.9, property: 'opacity' },
  delete: { type: 'spring', springDamping: 0.9, property: 'opacity' },
}
/** The resolved colors of a row for a state, read from the component token tree (md.comp.list.*). */
export function listItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The interaction row to resolve (`rest` when omitted). */
    interaction?: 'rest' | 'hover' | 'focus' | 'pressed'
    /** The caller's drag state (baseline set only); disabled rows still win first. */
    dragged?: boolean
  },
  tokens: ComponentTokenTree<ListTokenContract>,
): {
  container: string
  headline: AnimatedColor
  supporting: AnimatedColor
  overline: AnimatedColor
  leadingIcon: string
  trailingIcon: string
  trailingText: AnimatedColor
  /** The hub state-layer color (the ripple/ink base, full alpha). */
  stateLayer: string
  /** The native ripple / ported ink color: stateLayer at the pressed alpha. */
  ripple: string
  hoverBackground: string
  focusBackground: string
} {
  const selected = state.selected ?? false
  const item = tokens.listItem
  if (state.disabled) {
    const selectedDisabled = item.selected.disabled
    const content = (pair: { color: () => string, opacity: () => number }) =>
      withAlpha(pair.color(), pair.opacity())
    const container = selected
      ? content(selectedDisabled.container)
      : item.container.color()
    // The unselected disabled set has no trailing-supporting row; its content channel is the
    // same disabled pair the other text rows use.
    const trailingText = selected
      ? content(selectedDisabled.trailingSupportingText)
      : content(item.disabled.supportingText)
    const disabledRow = selected ? selectedDisabled : item.disabled
    const disabledLayer = disabledRow.stateLayer.color()
    const disabledRipple = withAlpha(disabledLayer, disabledRow.stateLayer.opacity())
    // Interaction styles are unreachable while disabled (the engine skips hover/focus/active),
    // so these composites are reported for completeness only.
    return {
      container,
      headline: content(disabledRow.labelText),
      supporting: content(disabledRow.supportingText),
      overline: content(disabledRow.overline),
      leadingIcon: content(disabledRow.leadingIcon),
      trailingIcon: content(disabledRow.trailingIcon),
      trailingText,
      stateLayer: disabledLayer,
      ripple: disabledRipple,
      hoverBackground: blend(container, item.hover.stateLayer.color(), item.hover.stateLayer.opacity()),
      focusBackground: blend(container, item.focus.stateLayer.color(), item.focus.stateLayer.opacity()),
    }
  }
  const interaction = state.interaction ?? 'rest'
  const selectedRow = item.selected
  const dragged = state.dragged === true
  // The dragged row replaces the container fill with the rest fill + the dragged state layer;
  // the supporting/overline/trailing-text rows have no dragged counterpart, so they stay at rest.
  const draggedRow = selected ? selectedRow.dragged : item.dragged
  const restContainer = selected
    ? selectedRow.container.color()
    : item.container.color()
  const container = dragged
    ? blend(restContainer, draggedRow.stateLayer.color(), draggedRow.stateLayer.opacity())
    : restContainer
  const supporting = selected
    ? selectedRow.supportingText.color()
    : item.supportingText.color()
  const overline = selected
    ? selectedRow.overline.color()
    : item.overline.color()
  const trailingText = selected
    ? selectedRow.trailingSupportingText.color()
    : item.trailingSupportingText.color()
  // The hub's selected groups spell `leading-icon.color`, the unselected ones `leading-icon.icon.color`.
  let headline: AnimatedColor
  let leadingIcon: string
  let trailingIcon: string
  if (dragged) {
    // The dragged group wins over the selection/interaction rows (androidx checks `dragged`
    // before `selected`). Token nodes are proxies with no `has` trap, so `'icon' in node` is
    // always false — the hub's two spellings are known from `selected` instead.
    headline = draggedRow.labelText.color()
    if (selected) {
      leadingIcon = selectedRow.dragged.leadingIcon.color()
      trailingIcon = selectedRow.dragged.trailingIcon.color()
    }
    else {
      leadingIcon = item.dragged.leadingIcon.icon.color()
      trailingIcon = item.dragged.trailingIcon.icon.color()
    }
  }
  else if (selected) {
    const row = interaction === 'hover'
      ? selectedRow.hover
      : interaction === 'focus'
        ? selectedRow.focus
        : interaction === 'pressed'
          ? selectedRow.pressed
          : null
    headline = row
      ? row.labelText.color()
      : selectedRow.labelText.color()
    leadingIcon = row
      ? row.leadingIcon.color()
      : selectedRow.leadingIcon.color()
    trailingIcon = row
      ? row.trailingIcon.color()
      : selectedRow.trailingIcon.color()
  }
  else {
    const row = interaction === 'hover'
      ? item.hover
      : interaction === 'focus'
        ? item.focus
        : interaction === 'pressed'
          ? item.pressed
          : null
    headline = row
      ? row.labelText.color()
      : item.labelText.color()
    leadingIcon = row
      ? row.leadingIcon.icon.color()
      : item.leadingIcon.color()
    trailingIcon = row
      ? row.trailingIcon.icon.color()
      : item.trailingIcon.color()
  }
  const layerRow = selected
    ? interaction === 'hover'
      ? selectedRow.hover.stateLayer
      : interaction === 'focus'
        ? selectedRow.focus.stateLayer
        : selectedRow.pressed.stateLayer
    : interaction === 'hover'
      ? item.hover.stateLayer
      : interaction === 'focus'
        ? item.focus.stateLayer
        : item.pressed.stateLayer
  const hoverRow = selected ? selectedRow.hover.stateLayer : item.hover.stateLayer
  const focusRow = selected ? selectedRow.focus.stateLayer : item.focus.stateLayer
  const pressedRow = selected ? selectedRow.pressed.stateLayer : item.pressed.stateLayer
  const layer = layerRow.color()
  return {
    container,
    headline,
    supporting,
    overline,
    leadingIcon,
    trailingIcon,
    trailingText,
    stateLayer: layer,
    ripple: withAlpha(pressedRow.color(), pressedRow.opacity()),
    hoverBackground: blend(container, hoverRow.color(), hoverRow.opacity()),
    focusBackground: blend(container, focusRow.color(), focusRow.opacity()),
  }
}

/** The resolved colors of the expand group (md.comp.list.expand.*). Pure data. */
export function listExpandColors(
  state: { expanded?: boolean },
  tokens: ComponentTokenTree<ListTokenContract>,
): {
  chipContainer: AnimatedColor
  chipIcon: string
  itemContainer: AnimatedColor
} {
  const expanded = state.expanded ?? false
  const collapsed = tokens.expand.collapsed.listItem.trailingIcon
  const expandedRow = tokens.expand.expanded.listItem
  return {
    chipContainer: expanded
      ? expandedRow.trailingIcon.container.color()
      : collapsed.container.color(),
    chipIcon: expanded
      ? expandedRow.trailingIcon.icon.color()
      : collapsed.icon.color(),
    // The set publishes only the EXPANDED item container row; a collapsed group paints the
    // standard list-item container.
    itemContainer: expandedRow.container.color(),
  }
}

/** The line count of a row configuration (androidx's ListItemType derivation). */
export function listItemLines(props: { supporting?: string, overline?: string }): 1 | 2 | 3 {
  if (props.overline != null && props.supporting != null)
    return 3
  if (props.overline != null || props.supporting != null)
    return 2
  return 1
}

/** The min container height for a line count (56/72/88), from the caller's tree. */
export function listItemHeight(
  lines: 1 | 2 | 3,
  tokens: ComponentTokenTree<ListTokenContract>,
): number {
  return lines === 3
    ? tokens.listItem.threeLine.container.height()
    : lines === 2
      ? tokens.listItem.twoLine.container.height()
      : tokens.listItem.oneLine.container.height()
}

/**
 * `md.comp.list.focus.indicator.*` as an nsh OUTLINE — the native channel for a
 * line OUTSIDE the row's frame (a `borderWidth` would replace the row's own
 * frame). The pinned snapshots publish no numeric thickness/offset, so the sys
 * rows read `null` and no ring is drawn.
 */
export function listFocusIndicator(tokens: ComponentTokenTree<ListTokenContract>): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The ring a row paints while it shows the keyboard focus (a theme's indicator rows win). */
function focusCue(tokens: ComponentTokenTree<ListTokenContract>): ViewStyle {
  const published = listFocusIndicator(tokens)
  if (published.outlineWidth != null)
    return published
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/** Renders a slot per the icon contract (name → sized + colored Icon; element → untouched). */
function renderSlot(
  spec: ListItemSlot | undefined,
  color: string,
  size: number,
): JSX.Element | null {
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

/** The list's shared contract for its rows: the selection model, the visual set and the roving focus. */
interface ListContextValue {
  /** `single` → rows are radios, `multiple` → rows are checkboxes. */
  selectionMode: () => ListSelectionMode | undefined
  /** The baseline visual set (square rows, no expressive shape ladder). */
  baseline: () => boolean
  roving: RovingFocus
  /** Joins the roving registry (returns the row's index). */
  register: (disabled: () => boolean) => number
  unregister: (index: number) => void
  /** The element nodes the arrows move (web focuses them after the tab stop updates). */
  remember: (index: number, node: ViewRef | undefined) => void
  enter: () => void
  /** The keyboard focus left element `index`; leaving the stop itself drops the keymap. */
  leave: (index: number) => void
}

const listContext = context<ListContextValue | undefined>(undefined)

/**
 * The surface that groups list items: the hub's container rows (surface fill,
 * corner-large rounding — the caller's `style` wins over both) plus the
 * segmented variant's 2dp row gaps.
 */
export function List(props: ListProps) {
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()

  // The rows' roving focus: every interactive row joins once on mount, so the list is ONE Tab
  // stop and Up/Down move between rows, wrapping and skipping disabled ones.
  const entries: { disabled: () => boolean }[] = []
  const registered = signal(0)
  const rowNodes: (ViewRef | undefined)[] = []
  // True while the keyboard focus is inside the list; cleared only when the focused element is
  // still the group's tab stop.
  const keying = signal(false)
  const roving = rovingFocus({
    count: () => registered(),
    // The hub's list keyboard table: Down/Right move to the next element, Up/Left to the previous.
    orientation: 'grid',
    disabled: index => entries[index]?.disabled() ?? true,
  })
  // Web's `focus()` only moves a view that is already a tab stop, and the roving helper focuses
  // before the new row's tabIndex is 0; focusing again after the commit lands the arrow.
  effect(() => {
    const index = roving.active()
    if (platform.os !== 'web' || !keying() || index < 0)
      return
    const timer = setTimeout(() => {
      rowNodes[index]?.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })
  const sharing: ListContextValue = {
    selectionMode: () => props.selectionMode,
    baseline: () => props.variant === 'baseline',
    roving,
    register: (disabled) => {
      const index = entries.push({ disabled }) - 1
      registered.set(entries.length)
      return index
    },
    unregister: (index) => {
      entries[index] = {
        disabled: () => true,
      }
      rowNodes[index] = undefined
      registered.set(entries.length)
    },
    remember: (index, node) => {
      rowNodes[index] = node
    },
    enter: () => keying.set(true),
    leave: (index) => {
      if (roving.isStop(index))
        keying.set(false)
    },
  }

  const containerRole = () => props.selectionMode === 'single'
    ? 'radiogroup'
    : props.selectionMode === 'multiple'
      ? 'group'
      : 'list'
  // A `group` is a container role on every platform; `radiogroup`/`list` are not (IS_IOS).
  const containerLabel = () => props.accessibilityLabel === undefined
    ? undefined
    : props.selectionMode === 'multiple'
      ? props.accessibilityLabel
      : IS_IOS
        ? undefined
        : props.accessibilityLabel

  return (
    <listContext.Provider value={sharing}>
      <View
        role={containerRole()}
        accessibilityLabel={containerLabel()}
        testID={props.testID}
        class={props.class}
        style={[
          {
            width: '100%',
            flexDirection: 'column',
            // The set publishes no separate List fill, so the grouping surface uses the item row.
            backgroundColor: tokens.listItem.container.color(),
            borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 0),
            rowGap: props.variant === 'segmented'
              ? tokens.segmented.gap()
              : undefined,
          },
          props.style,
        ]}
      >
        {props.children}
      </View>
    </listContext.Provider>
  )
}

/**
 * One row of a list: leading slot, overline/headline/supporting column and
 * trailing slots. A row with `onPress` is a button.
 */
export function ListItem(props: ListItemProps) {
  const ripple = createRipple()
  const md = useMaterialTheme()
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  // The list's shared contract; a standalone row gets `undefined` and keeps its own behavior.
  const list = listContext()
  /** The selection model the container declares: rows become radios or checkboxes. */
  const selectionMode = () => list?.selectionMode()
  // The baseline visual set: square rows, corner.large only while selected.
  const baseline = () => list?.baseline() === true
  // Supplementary trailing actions: the row stops being one element so each action stays reachable.
  const multiAction = () => (props.actions?.length ?? 0) > 0
  // The interaction rows are per-state leaves; track the row's own state so those rows reach
  // the real Text/Icon consumers.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = () =>
    props.disabled
      ? 'rest'
      : pressed()
        ? 'pressed'
        : focused()
          ? 'focus'
          : hovered()
            ? 'hover'
            : 'rest'
  const interactive = () => props.onPress != null && !props.disabled
  /** The dragged state: caller-driven and BASELINE-ONLY; a disabled row is never dragged. */
  const dragged = () => baseline() && props.dragged === true && props.disabled !== true
  const colors = computed(() =>
    listItemColors(
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: interaction(),
        dragged: dragged(),
      },
      tokens,
    ),
  )
  // Reactive accessor: the reads must stay inside JSX expressions.
  const lines = () => listItemLines(props)
  // The baseline set has ONE rest row and ONE selected row and no state ladder.
  const baselineRadius = () =>
    cornerRadiusFrom(
      md,
      props.selected
        ? tokens.listItem.selected.container.shape()
        : tokens.listItem.container.shape(),
      0,
    )
  const radiusRest = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(
            md,
            props.disabled
              ? tokens.listItem.selected.disabled.container.expressive.shape()
              : tokens.listItem.selected.container.expressive.shape(),
            0,
          )
        : cornerRadiusFrom(
            md,
            props.disabled
              ? tokens.listItem.disabled.container.expressive.shape()
              : tokens.listItem.container.expressive.shape(),
            0,
          )
  const radiusHover = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(md, tokens.listItem.selected.hovered.container.expressive.shape(), 0)
        : cornerRadiusFrom(md, tokens.listItem.hovered.container.expressive.shape(), 0)
  const radiusFocus = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(md, tokens.listItem.selected.focused.container.expressive.shape(), 0)
        : cornerRadiusFrom(md, tokens.listItem.focused.container.expressive.shape(), 0)
  const radiusPressed = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(md, tokens.listItem.selected.pressed.container.expressive.shape(), 0)
        : cornerRadiusFrom(md, tokens.listItem.pressed.container.expressive.shape(), 0)

  /** The row's own accessible name (the visible text in reading order); in the multi-action form, the primary action's. */
  const accessibilityName = () =>
    [
      props.overline,
      props.headline,
      props.supporting,
      props.trailingText,
    ]
      .filter((part): part is string => part != null && part !== '')
      .join(', ')

  // The row's roving-focus membership — a FLAT run over the list's ELEMENTS: a single-action
  // interactive row registers itself; a multi-action row registers its primary action (when it
  // has a press) then each action.
  const rowIndex = signal(-1)
  const multiIndices = signal<number[]>([])
  let rowNode: ViewRef | undefined
  effect(() => {
    if (list === undefined)
      return
    if (!multiAction()) {
      // A single-action row is only an element when it takes presses.
      if (!interactive())
        return
      const index = list.register(() => props.disabled === true)
      rowIndex.set(index)
      if (rowNode !== undefined) {
        list.remember(index, rowNode)
        list.roving.itemProps(index).ref(rowNode)
      }
      cleanup(() => list.unregister(index))
      return
    }
    // A multi-action row's ELEMENTS are its actions: an actions-only row still joins the flat
    // run; a disabled row registers nothing.
    if (props.disabled === true)
      return
    const indices: number[] = []
    if (props.onPress !== undefined)
      indices.push(list.register(() => props.disabled === true))
    for (const action of props.actions ?? [])
      indices.push(list.register(() => props.disabled === true || action.disabled === true))
    multiIndices.set(indices)
    cleanup(() => {
      for (const index of indices)
        list.unregister(index)
      multiIndices.set([])
    })
  })
  const rovingItem = () => (list !== undefined && rowIndex() >= 0
    ? list.roving.itemProps(rowIndex())
    : undefined)
  const focusStop = () => (list !== undefined && rowIndex() >= 0
    ? list.roving.isStop(rowIndex())
    : undefined)

  /** The PRIMARY action's flat-run index (multi-action form, when it presses). */
  const primaryIndex = () => (props.onPress !== undefined
    ? multiIndices()[0]
    : undefined)
  /** A supplementary action's flat-run index (primary shifts the actions by one). */
  const actionIndex = (offset: number) =>
    multiIndices()[(props.onPress !== undefined
      ? 1
      : 0) + offset]
  const multiItem = (index: number | undefined) =>
    (list !== undefined && index !== undefined
      ? list.roving.itemProps(index)
      : undefined)
  /** Remembers the element for the web arrow-focus pass, then the roving ref. */
  const bindRef = (index: number | undefined) => (node: ViewRef) => {
    if (list !== undefined && index !== undefined)
      list.remember(index, node)
    if (list !== undefined && index !== undefined)
      list.roving.itemProps(index).ref(node)
  }
  const multiStop = (index: number | undefined) =>
    (list !== undefined && index !== undefined
      ? list.roving.isStop(index)
      : undefined)

  /**
   * The row's own role: the selection model's radio/checkbox, else a button. A
   * row with no press is `none` so a host that treats every press-listener as a
   * button does not put it in the tab order.
   */
  const rowRole = () => {
    if (selectionMode() === 'single')
      return 'radio'
    if (selectionMode() === 'multiple')
      return 'checkbox'
    return props.onPress != null || props.onLongPress != null
      ? 'button'
      : 'none'
  }
  /** A row the keyboard should be able to land on (press, long-press, or selection). */
  const keyRow = () =>
    props.onPress != null || props.onLongPress != null || selectionMode() !== undefined
  /** Focus visuals: the state layer, the focused corner, and the indicator ring. */
  const showFocus = () => focused() && !multiAction() && keyRow() && props.disabled !== true
  /** The row's state: CHECKED in a selection model, else the plain button states. */
  const rowState = () => (selectionMode() === undefined
    ? {
        selected: props.selected ?? false,
        disabled: props.disabled,
        expanded: props.expanded,
      }
    : {
        checked: props.selected ?? false,
        disabled: props.disabled,
      })

  /** The leading slot plus the overline/headline/supporting column. */
  const contentRegion = () => (
    <>
      {renderSlot(
        props.leading,
        colors().leadingIcon,
        tokens.listItem.leadingIcon.expressive.size(),
      )}
      <View style={{ flex: 1 }}>
        <If when={props.overline != null}>
          <Text style={[
            tokens.listItem.overline.type(),
            { color: colors().overline },
          ]}
          >
            {props.overline}
          </Text>
        </If>
        <Text style={[
          tokens.listItem.labelText.type(),
          { color: colors().headline },
        ]}
        >
          {props.headline}
        </Text>
        <If when={props.supporting != null}>
          <Text
            style={[
              tokens.listItem.supportingText.type(),
              { color: colors().supporting, numberOfLines: 1 },
            ]}
          >
            {props.supporting}
          </Text>
        </If>
      </View>
    </>
  )

  /** The multi-action form's primary action: the leading + content region is ONE element. */
  const primaryHost = () => {
    const roving = multiItem(primaryIndex())
    return (
      <View
        role="button"
        disabled={props.disabled}
        focusable={multiStop(primaryIndex())}
        {...(roving === undefined
          ? {}
          : {
              ref: bindRef(primaryIndex()),
            })}
        accessibilityLabel={accessibilityName()}
        accessibilityState={{
          selected: props.selected ?? false,
          disabled: props.disabled,
          expanded: props.expanded,
        }}
        testID={props.testID
          ? `${props.testID}-primary`
          : undefined}
        onPress={props.onPress}
        onLongPress={props.onLongPress}
        onFocus={() => {
          focused.set(true)
          list?.enter()
          roving?.onFocus()
        }}
        onBlur={() => {
          focused.set(false)
          const index = primaryIndex()
          roving?.onBlur()
          if (index !== undefined)
            list?.leave(index)
        }}
        onTouchStart={(e) => {
          if (!props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onPressDown={(e) => {
          if (!props.disabled) {
            pressed.set(true)
            ripple.touchProps.onPressDown(e)
          }
        }}
        onPressUp={() => {
          pressed.set(false)
          ripple.touchProps.onPressUp()
        }}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: { color: colors().ripple, foreground: true },
        }}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: lines() === 3
            ? 'flex-start'
            : 'center',
          columnGap: tokens.listItem.betweenSpace(),
          overflow: 'hidden',
          borderRadius: focused()
            ? radiusFocus()
            : radiusRest(),
          backgroundColor: focused()
            ? colors().focusBackground
            : undefined,
        }}
        // The primary action carries its own interaction rows (the container has no press here).
        hoverStyle={{
          backgroundColor: colors().hoverBackground,
        }}
        focusStyle={{
          backgroundColor: colors().focusBackground,
          borderRadius: radiusFocus(),
        }}
        focusVisibleStyle={focusCue(tokens)}
      >
        {IS_ANDROID
          ? null
          : ripple.ink(colors().stateLayer)}
        {contentRegion()}
        <If when={props.trailingText != null}>
          <Text
            style={[
              tokens.listItem.trailingSupportingText.type(),
              { color: colors().trailingText },
            ]}
          >
            {props.trailingText}
          </Text>
        </If>
      </View>
    )
  }

  /** A decorative radio (single) or checkbox (multiple) so selection is not color alone. */
  const selectionMark = () => {
    const mode = selectionMode()
    if (mode === undefined)
      return null
    const color = colors().trailingIcon
    const on = props.selected === true
    if (mode === 'single') {
      return (
        <View style={{
          width: SELECTION_MARK,
          height: SELECTION_MARK,
          borderRadius: SELECTION_MARK / 2,
          borderWidth: 2,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        >
          <If when={on}>
            <View style={{
              width: SELECTION_MARK / 2,
              height: SELECTION_MARK / 2,
              borderRadius: SELECTION_MARK / 4,
              backgroundColor: color,
            }}
            />
          </If>
        </View>
      )
    }
    return (
      <View style={{
        width: SELECTION_MARK,
        height: SELECTION_MARK,
        borderRadius: 2,
        borderWidth: on
          ? 0
          : 2,
        borderColor: color,
        backgroundColor: on
          ? color
          : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      >
        <If when={on}>
          <Icon name="check" size={14} color={colors().container} />
        </If>
      </View>
    )
  }

  return (
    <View
      testID={props.testID}
      // In the multi-action form the CONTAINER is not an element: it takes no press and carries
      // no name (a labelled or pressable container would swallow the actions inside it).
      role={multiAction()
        ? undefined
        : rowRole()}
      disabled={props.disabled}
      onPress={multiAction()
        ? undefined
        : props.onPress}
      onLongPress={multiAction()
        ? undefined
        : props.onLongPress}
      accessibilityLabel={multiAction()
        ? undefined
        : accessibilityName()}
      accessibilityState={multiAction()
        ? undefined
        : rowState()}
      focusable={multiAction()
        ? undefined
        : keyRow()
          ? focusStop()
          : false}
      ref={(node) => {
        rowNode = node
        const index = rowIndex()
        if (index >= 0)
          list?.remember(index, node)
        rovingItem()?.ref(node)
      }}
      onTouchStart={keyRow() && !multiAction()
        ? (e) => {
            if (!props.disabled)
              ripple.touchProps.onTouchStart(e)
          }
        : undefined}
      onMouseEnter={() => {
        if (interactive())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (keyRow() && props.disabled !== true)
          focused.set(true)
        if (rowIndex() >= 0) {
          list?.enter()
          rovingItem()?.onFocus()
        }
      }}
      onBlur={() => {
        focused.set(false)
        const index = rowIndex()
        if (index >= 0) {
          rovingItem()?.onBlur()
          list?.leave(index)
        }
      }}
      onPressDown={keyRow() && !multiAction()
        ? (e) => {
            if (!props.disabled) {
              pressed.set(true)
              ripple.touchProps.onPressDown(e)
            }
          }
        : undefined}
      onPressUp={keyRow() && !multiAction()
        ? () => {
            pressed.set(false)
            ripple.touchProps.onPressUp()
          }
        : undefined}
      onLayout={multiAction()
        ? undefined
        : ripple.touchProps.onLayout}
      android={
        props.onPress !== undefined && !multiAction()
          ? {
              ripple: { color: colors().ripple, foreground: true },
            }
          : undefined
      }
      class={props.class}
      style={[
        {
          flexDirection: 'row',
          // The hub measurements: everything centers vertically except at the three-line height.
          alignItems: lines() === 3
            ? 'flex-start'
            : 'center',
          minHeight: listItemHeight(lines(), tokens),
          // md.comp.list.list-item.{leading,trailing,top,bottom,between}-space
          paddingLeft: tokens.listItem.leadingSpace(),
          paddingRight: tokens.listItem.trailingSpace(),
          paddingTop: tokens.listItem.topSpace(),
          paddingBottom: tokens.listItem.bottomSpace(),
          columnGap: tokens.listItem.betweenSpace(),
          borderRadius: showFocus()
            ? radiusFocus()
            : radiusRest(),
          backgroundColor: showFocus()
            ? colors().focusBackground
            : colors().container,
          // A dragged row reads its own elevation row (md.sys.elevation.level4).
          boxShadow: (dragged()
            ? tokens.listItem.dragged.container.elevation()
            : tokens.listItem.container.elevation()).boxShadow ?? undefined,
          // A lifted row paints above its neighbours so the level-4 shadow is not covered.
          zIndex: dragged()
            ? 1
            : 0,
          ...shapeTransition(md),
          // The row's own frame clips its pressed ink; a dragged row leaves it open for the shadow.
          overflow: dragged()
            ? 'visible'
            : 'hidden',
        },
        props.style,
      ]}
      // The shape ladder rides the interaction styles; pressed has NO background — the ink IS
      // the pressed feedback.
      hoverStyle={
        props.onPress && !multiAction()
          ? {
              backgroundColor: colors().hoverBackground,
              borderRadius: radiusHover(),
            }
          : undefined
      }
      focusStyle={
        props.onPress && !multiAction()
          ? {
              backgroundColor: colors().focusBackground,
              borderRadius: radiusFocus(),
            }
          : undefined
      }
      focusVisibleStyle={focusCue(tokens)}
      activeStyle={props.onPress && !multiAction()
        ? {
            borderRadius: radiusPressed(),
          }
        : undefined}
    >
      {multiAction()
        ? (
            <>
              {props.onPress !== undefined
                ? primaryHost()
                : (
                    <View
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: lines() === 3
                          ? 'flex-start'
                          : 'center',
                        columnGap: tokens.listItem.betweenSpace(),
                      }}
                    >
                      {contentRegion()}
                    </View>
                  )}
              {props.trailing !== undefined
                ? (
                    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                      {renderSlot(
                        props.trailing,
                        colors().trailingIcon,
                        tokens.listItem.trailingIcon.expressive.size(),
                      )}
                    </View>
                  )
                : null}
              {selectionMark()}
              {(props.actions ?? []).map((action, index) => {
                const flat = actionIndex(index)
                const roving = multiItem(flat)
                return (
                  <ListItemActionButton
                    action={action}
                    color={colors().trailingIcon}
                    size={tokens.listItem.trailingIcon.expressive.size()}
                    rowHeight={listItemHeight(lines(), tokens)}
                    padY={tokens.listItem.topSpace()}
                    rowDisabled={props.disabled}
                    tabStop={multiStop(flat)}
                    itemRef={bindRef(flat)}
                    itemOnFocus={() => {
                      list?.enter()
                      roving?.onFocus()
                    }}
                    itemOnBlur={() => {
                      roving?.onBlur()
                      if (flat !== undefined)
                        list?.leave(flat)
                    }}
                    testID={action.testID ?? (props.testID
                      ? `${props.testID}-action-${index}`
                      : undefined)}
                  />
                )
              })}
            </>
          )
        : (
            <>
              {/* The pressed ink (non-Android), clipped by this row's own rounded,
                  morphing frame. */}
              {!IS_ANDROID && props.onPress
                ? ripple.ink(colors().stateLayer)
                : null}
              {contentRegion()}
              <If when={props.trailingText != null}>
                <Text
                  style={[
                    tokens.listItem.trailingSupportingText.type(),
                    { color: colors().trailingText },
                  ]}
                >
                  {props.trailingText}
                </Text>
              </If>
              <If when={props.trailing != null}>
                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                  {renderSlot(
                    props.trailing,
                    colors().trailingIcon,
                    tokens.listItem.trailingIcon.expressive.size(),
                  )}
                </View>
              </If>
              {selectionMark()}
            </>
          )}
    </View>
  )
}

/** One supplementary trailing action of a multi-action row: its own press host, ripple and name. */
function ListItemActionButton(props: {
  action: ListItemAction
  color: string
  size: number
  /** The row's container height; the target fills it (specs.md Measurements). */
  rowHeight: number
  /** The row's vertical padding the target cancels so it reaches the row edges. */
  padY: number
  rowDisabled?: boolean
  /** The element's flat-run Tab stop (a disabled action is never one). */
  tabStop?: boolean
  itemRef?: (node: ViewRef) => void
  itemOnFocus?: () => void
  itemOnBlur?: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const focused = signal(false)
  const disabled = () => props.rowDisabled === true || props.action.disabled === true
  const target = () => Math.max(MIN_TOUCH_TARGET, props.rowHeight)
  return (
    <View
      // An undefined `ref`/handler is not a no-op in the engine ("no setter for property").
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      disabled={disabled()}
      focusable={props.tabStop}
      accessibilityLabel={props.action.accessibilityLabel}
      testID={props.testID}
      onFocus={() => {
        focused.set(true)
        props.itemOnFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.itemOnBlur?.()
      }}
      onPress={disabled()
        ? undefined
        : () => props.action.onPress?.()}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!disabled())
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: props.color, foreground: true },
      }}
      style={{
        width: MIN_TOUCH_TARGET,
        height: target(),
        marginTop: -props.padY,
        marginBottom: -props.padY,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: target() / 2,
      }}
      focusVisibleStyle={focusCue(tokens)}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(props.color)}
      {renderSlot(props.action.content, props.color, props.size)}
    </View>
  )
}

/** A folder-like expandable group (md.comp.list.expand): the `children` rows reveal/collapse. */
export interface ListExpandGroupProps {
  /** The header row's primary text. */
  headline: string
  /** The header row's secondary text. */
  supporting?: string
  /** The header row's leading slot. */
  leading?: ListItemSlot
  /** The rows revealed when expanded. */
  children?: JSX.Element
  /** Controlled expanded state; leave off for internal state. */
  expanded?: boolean
  /** Reported on every toggle (after the internal state flips). */
  onExpandedChange?: (expanded: boolean) => void
  /** Layout-only classes for the caller. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export function ListExpandGroup(props: ListExpandGroupProps) {
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()
  const internal = signal(props.expanded ?? false)
  // internal() is read in BOTH modes on purpose: an unread signal node is collected by the graph.
  const expanded = () => {
    const mine = internal()
    return props.expanded === undefined
      ? mine
      : props.expanded
  }
  const colors = computed(() => listExpandColors({
    expanded: expanded(),
  }, tokens))
  // The layout spring is announced from an effect, not the press handler: the commit it animates
  // is the state flip itself.
  let announced = props.expanded ?? false
  effect(() => {
    const value = expanded()
    if (value === announced)
      return
    announced = value
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING)
  })
  // The chip's box is the header row's height and at least the 48dp target; the negative margin
  // cancels the row's vertical padding.
  const chipSize = () => {
    const lines = props.supporting != null
      ? 2
      : 1
    return Math.max(MIN_TOUCH_TARGET, listItemHeight(lines, tokens))
  }
  const toggle = () => {
    const next = !expanded()
    // Controlled: the prop is the truth; the internal value only drives the uncontrolled mode.
    if (props.expanded === undefined)
      internal.set(next)
    props.onExpandedChange?.(next)
  }
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: '100%',
          flexDirection: 'column',
          backgroundColor: colors().itemContainer,
          borderRadius: cornerRadiusFrom(md, tokens.expand.container.shape(), 0),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      <ListItem
        headline={props.headline}
        supporting={props.supporting}
        leading={props.leading}
        onPress={toggle}
        expanded={expanded()}
        testID={props.testID != null
          ? `${props.testID}-head`
          : undefined}
        trailing={(
          <View
            testID={props.testID != null
              ? `${props.testID}-chip`
              : undefined}
            style={{
              width: chipSize(),
              height: chipSize(),
              marginTop: -tokens.listItem.topSpace(),
              marginBottom: -tokens.listItem.bottomSpace(),
              borderRadius: cornerRadiusFrom(md, tokens.expand.trailingIcon.shape(), chipSize()),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors().chipContainer,
            }}
          >
            <Icon
              name={expanded()
                ? 'expand-less'
                : 'expand-more'}
              size={tokens.listItem.trailingIcon.expressive.size()}
              color={colors().chipIcon}
            />
          </View>
        )}
      />
      <If when={expanded()}>{props.children}</If>
    </View>
  )
}

/** The directions of a swipe dismissal (androidx SwipeToDismissBoxValue). */
export type SwipeDismissDirection = 'startToEnd' | 'endToStart'

/**
 * Swipe-to-dismiss around a row (androidx SwipeToDismissBox — no md.comp.list set): the caller's
 * `background` slot sits behind the row and a horizontal drag slides the row over it. The gesture
 * claims only on a horizontally dominant move (≥6pt, |dx|>|dy|), so a row inside a vertical scroll
 * view still scrolls; a release past the 56dp threshold springs the row off and reports `onDismiss`.
 */
export interface SwipeToDismissProps {
  /** The row (a `ListItem`). */
  children: JSX.Element
  /** The element revealed behind the row while it slides (androidx's backgroundContent slot). */
  background?: JSX.Element
  /** Reported when the fly-off spring lands; remove the row. */
  onDismiss?: (direction: SwipeDismissDirection) => void
  /** Which swipes dismiss (androidx enableDismissFromStartToEnd / EndToStart; default both). */
  direction?: SwipeDismissDirection | 'either'
  /** Blocks the gesture entirely (androidx gesturesEnabled); anything in flight lands at rest. */
  disabled?: boolean
  /** Diagnostic: called once at mount with a reader of the row's live pan offset in points. */
  offsetRef?: (read: () => Promise<number>) => void
  testID?: string
}

export function SwipeToDismiss(props: SwipeToDismissProps) {
  const md = useMaterialTheme()
  /** The row frame's rest shape + the list's side spaces (the background slot inherits them). */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const x = createAnimatedValue(0)
  props.offsetRef?.(() => x.getValue())
  const width = signal(0)
  // One settle at a time: a newer settle supersedes the previous spring's callback.
  let settling: SwipeDismissDirection | 'back' | null = null
  const settle = (to: number, velocity: number) => {
    const target: SwipeDismissDirection | 'back'
      = to === 0
        ? 'back'
        : to > 0
          ? 'startToEnd'
          : 'endToStart'
    settling = target
    // defaultSpatial, not fastSpatial: the settle is a NAVIGATION-grade motion, not a press
    // shape-morph — an approximation of androidx's anchoredDraggable fling spring, whose
    // parameters are not in the pinned snapshot.
    void springTo(x, to, {
      velocity,
      ...springConfigFrom(md, 'defaultSpatial'),
    }).then((finished) => {
      if (settling !== target)
        return
      settling = null
      if (finished && target !== 'back')
        props.onDismiss?.(target)
    })
  }
  /** Lands the row at rest at once, retiring any pending settle. */
  const reset = () => {
    settling = null
    x.set(0)
  }
  // Disabling mid-gesture: a granted drag keeps receiving moves, so every later move restores.
  effect(() => {
    if (!props.disabled)
      return
    reset()
  })
  // The last move's dx: a release on web can report dx 0, which left the row half-open.
  let dragX = 0
  let ended = false
  const finishDrag = (reportedDx: number, velocity: number) => {
    if (ended)
      return
    ended = true
    if (props.disabled) {
      reset()
      dragX = 0
      return
    }
    const dx = reportedDx !== 0
      ? reportedDx
      : dragX
    dragX = 0
    // vx is points/s; the projection and the spring velocity share the unit.
    const projected = dx + velocity * 0.2
    const projectedDirection: SwipeDismissDirection | null
      = projected > 0
        ? 'startToEnd'
        : projected < 0
          ? 'endToStart'
          : null
    const direction = props.direction ?? 'either'
    const allowed
      = projectedDirection != null
        && (direction === 'either' || direction === projectedDirection)
    if (allowed && Math.abs(projected) >= DISMISS_POSITIONAL_THRESHOLD) {
      const span
        = width() > 0
          ? width() + DISMISS_POSITIONAL_THRESHOLD
          : 1200
      settle(projectedDirection === 'startToEnd'
        ? span
        : -span, velocity)
    }
    else {
      settle(0, velocity)
    }
  }
  // The responder claims only on a horizontally dominant MOVE — reads props at call time, so a
  // disable or a direction change applies to the very next gesture. panActivation lets the scroll
  // view around wait until the drag is clearly horizontal.
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled || settling)
        return false
      return Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy)
    },
    onPanResponderGrant: () => {
      ended = false
      dragX = 0
      if (settling)
        reset()
    },
    onPanResponderMove: (_, g) => {
      // A disable mid-drag lands the row home on every later move.
      if (props.disabled) {
        dragX = 0
        x.set(0)
        return
      }
      dragX = g.dx
      x.set(g.dx)
    },
    onPanResponderRelease: (_, g) => {
      finishDrag(g.dx, g.vx)
    },
    onPanResponderEnd: (_, g) => {
      finishDrag(g.dx, g.vx)
    },
    // The system took the touch (a scroll claimed it): spring home. A release that already
    // settled must not be pulled back by a later end.
    onPanResponderTerminate: () => {
      if (ended)
        return
      ended = true
      dragX = 0
      if (!props.disabled)
        settle(0, 0)
    },
  })
  return (
    <View
      testID={props.testID}
      // The panHandlers ride the component ROOT — the view a drag NAMES.
      panActivation={{ activeOffsetX: 10, failOffsetY: 16 }}
      {...responder.panHandlers}
      // The background shares the row's rest frame (the row's own shape still morphs on press).
      style={{
        width: '100%',
        borderRadius: cornerRadiusFrom(md, tokens.listItem.container.expressive.shape(), 0),
        overflow: 'hidden',
      }}
      onLayout={({ bounds: b }) => width.set(b.size.width)}
    >
      <If when={props.background != null}>
        <View
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            // The reveal side follows the dismissal: swiping toward the end (positive x)
            // exposes the leading side, and vice versa.
            justifyContent:
              (props.direction ?? 'either') === 'startToEnd'
                ? 'flex-start'
                : 'flex-end',
            paddingLeft: tokens.listItem.leadingSpace(),
            paddingRight: tokens.listItem.trailingSpace(),
          }}
        >
          {props.background}
        </View>
      </If>
      <View style={{
        transform: [
          { translateX: x },
        ],
      }}
      >
        {props.children}
      </View>
    </View>
  )
}
