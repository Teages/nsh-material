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
 *
 * Selection (hub lists/accessibility.md §Platform-specific labels): `List`
 * declares the selection model — `single` makes each row a radio in a
 * radiogroup, `multiple` a checkbox in a named group — and the container
 * carries the label that "describes the type of selection that can be made".
 * Rows report the selection they receive through their own `selected` prop
 * (the family's controlled convention).
 *
 * Multi-action rows (accessibility.md §Multi-action lists "Multi-action list
 * items contain a primary action and at least one supplementary action. The
 * list item as a whole isn't selectable; only the individual actions are"):
 * `ListItem.actions` renders each supplementary action as its own labelled
 * button beside the primary action's own element — the visible alternative
 * `accessibility.md §Swipe` asks for ("List items that can be swiped should
 * include alternative ways to access hidden actions, such as a more icon");
 * the caller mirrors its swipe action set into `actions`.
 *
 * Keyboard: the list is ONE Tab stop — every interactive row joins
 * `foundation/roving-focus`, so Up/Down move between rows, wrap, and skip
 * disabled rows (accessibility.md §Keyboard navigation "Down and right arrow
 * keys Moves to the next element in the list; if the focused element is the
 * last in the list, it wraps back to the top of the list").
 *
 * The keyboard run is FLAT over ELEMENTS (accessibility.md §Multi-action lists
 * "Move between between all focusable elements in the list using the Up, Down,
 * Left, and Right arrow keys"): a single-action row contributes one element, a
 * multi-action row its primary action then each supplementary action, in mount
 * order — one Tab stop for the whole list, the four arrows walking it, wrapping
 * and skipping disabled elements (see the registration effect in `ListItem`).
 *
 * `ListItem.dragged` paints the hub's BASELINE-ONLY dragged rows
 * (lists/specs.md "Color › Dragged (baseline only) `md.comp.list.list-item
 * .dragged.*`"): the family still owns no reorder gesture, so the caller drives
 * the state while it drags the row; the expressive set publishes no dragged
 * rows and ignores the prop.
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

/**
 * An icon slot: a name from ./icon (drawn by the row at the expressive
 * 20dp in the state's icon color — the spec-true path) or a caller-built
 * element (caller owns size and color: avatars, checkboxes, radios,
 * switches compose here per the hub's slot guidance).
 */
export type ListItemSlot = IconSource | JSX.Element

/** The selection model a list declares (hub §List selection modes). */
export type ListSelectionMode = 'single' | 'multiple'

/**
 * One supplementary trailing action of a multi-action row (hub §Multi-action
 * lists): its own press host and its own accessible name — the visible
 * alternative to a swipe-hidden action.
 */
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
  /**
   * Visual style: `"standard"` (default, the expressive contiguous rows),
   * `"segmented"` (Expressive — rows separated by the 2dp
   * md.comp.list.segmented.gap) or `"baseline"` (the M3 baseline set: square
   * rows, corner.large only while selected — lists/specs.md §Variants
   * "Baseline list items have square corners and standard colors").
   */
  variant?: 'standard' | 'segmented' | 'baseline'
  /**
   * The selection model (hub §List selection modes): `"single"` makes every
   * row a radio in a `radiogroup`, `"multiple"` a checkbox in a named group
   * (accessibility.md §Platform-specific labels "Single-select lists … Role:
   * List item: Radio button; State: Checked or Not-checked" / "Multi-select
   * lists … Role: List item: Checkbox; State: Checked or Not-checked").
   * Rows report their state through their own `selected` prop.
   */
  selectionMode?: ListSelectionMode
  /**
   * The container's accessible name — the hub's "a list container's
   * accessibility label describes the type of selection that can be made"
   * (e.g. "Choose a bread"). PLATFORM LIMIT(iOS): `radiogroup` and `list` are
   * not container roles there (native_view.rs `is_container`), so a labelled
   * one would swallow the rows; a multi-select `group` is a container and
   * keeps its name on every platform.
   */
  accessibilityLabel?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export interface ListItemProps {
  /** The primary text (label-text: body-large). */
  headline: string
  /**
   * The secondary text (supporting-text: body-medium, one line
   * ellipsized); makes the row two-line (72dp).
   */
  supporting?: string
  /**
   * Small text above the headline (overline: label-small). With
   * `supporting` it makes the row three-line (88dp); alone, two-line.
   */
  overline?: string
  /**
   * Leading element or icon name (an icon name draws at the expressive
   * 20dp in the state's leading-icon color).
   */
  leading?: ListItemSlot
  /**
   * Trailing element or icon name (drawn at 20dp in the state's
   * trailing-icon color).
   */
  trailing?: ListItemSlot
  /**
   * Trailing meta text (the hub's "Trailing text": label-small, e.g. a
   * timestamp), rendered left of the `trailing` slot.
   */
  trailingText?: string
  /**
   * Makes the row pressable (an implied button — the only rows that
   * ripple).
   */
  onPress?: (e?: PressEvent) => void
  /**
   * A press held for the long-press delay (the View primitive, the
   * rich-tooltip path). The foundation selection-mode semantics it
   * serves — "to select an item and enter selection mode, long press
   * the item" (hub interaction/selection.md) — are the caller's: the
   * press handler does not follow a long press.
   */
  onLongPress?: (e?: PressEvent) => void
  /**
   * Reports accessibilityState.expanded (expandable rows — the
   * ListExpandGroup header; visual state stays the caller's).
   */
  expanded?: boolean
  /** Blocks presses and dims the content (0.38). */
  disabled?: boolean
  /**
   * Fills the container secondary-container and recolors all content
   * on-secondary-container. In a `selectionMode` list this is the row's
   * CHECKED state (hub: selection applies to the entire list item).
   */
  selected?: boolean
  /**
   * The row is being dragged — the hub's "Color › Dragged (baseline only)"
   * rows (lists/specs.md: label on-surface, icons on-surface-variant, the sys
   * dragged state layer at 0.16, level4 elevation; a SELECTED row reads the
   * selected dragged pair). VISUAL ONLY: the family owns no reorder gesture —
   * the caller tracks its own drag and tells the row here, then reorders its
   * data. The EXPRESSIVE set publishes no dragged rows, so the prop is ignored
   * outside `variant="baseline"` lists.
   */
  dragged?: boolean
  /**
   * Supplementary trailing actions (hub §Multi-action lists: "Multi-action
   * list items contain a primary action and at least one supplementary
   * action. The list item as a whole isn't selectable; only the individual
   * actions are."). Each renders as its own labelled button beside the
   * primary action; the row itself stops being one accessibility element, so
   * nothing swallows them. This is also the visible alternative the hub's
   * §Swipe rule asks for, mirroring a swipe-hidden action set.
   */
  actions?: ListItemAction[]
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** androidx ListItem.kt:1504 — the shape/color morph spring (no hub motion row). */
const PRESS_SPRING: SpringToken = 'fastSpatial'
/**
 * Hub `md.comp.list.focus.indicator.thickness` / `outline.offset` resolve to
 * 3dp and an inner offset of -3dp. The sys snapshot leaves both null, so
 * `listFocusIndicator` stays empty until a theme assigns them; the row still
 * paints this ring (specs.md "Color › Focused › Focus indicator").
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3
/** accessibility.md minimum touch target. The expand chip used to lay out at 40. */
const MIN_TOUCH_TARGET = 48
/** The selection mark drawn beside a `selectionMode` row (20dp, the row's icon size). */
const SELECTION_MARK = 20
/** androidx SwipeToDismissBoxDefaults.positionalThreshold. */
const DISMISS_POSITIONAL_THRESHOLD = 56

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** iOS: the one platform where a labelled `list`/`radiogroup` swallows its rows. */
const IS_IOS = platform.os === 'ios'

// Module-level constants — the static (theme-independent) fragments are
// computed once, keeping the per-row render lean (rows mount inside Each
// loops; engine findings note the per-frame mount cost).
/**
 * The row's color/shape transition, projected from the reading scope's
 * spring row (the ListItem passes its bound theme).
 */
function shapeTransition(md: BaseTheme, reduced: boolean = reduceMotion()): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  return {
    transitionProperty: 'backgroundColor, borderRadius',
    ...springTransition(springFrom(md, PRESS_SPRING), bezierFrom(md, 'standard')),
    // The radius half is a shape morph; the chip precedent zeroes the whole
    // mixed transition under reduced motion (the color snaps with it).
    ...noTransitionWhenReduced(reduced),
  }
}
/**
 * The expand/reveal layout spring — the fab/floating-toolbar
 * EXPAND_LAYOUT_SPRING (fastSpatial projected over medium2: damping 0.9 /
 * 250ms; Animated cannot bind height, the navigation-rail finding).
 */
const EXPAND_LAYOUT_SPRING: LayoutAnimationConfig = {
  duration: 250,
  update: { type: 'spring', springDamping: 0.9 },
  create: { type: 'spring', springDamping: 0.9, property: 'opacity' },
  delete: { type: 'spring', springDamping: 0.9, property: 'opacity' },
}
/**
 * The resolved colors of a row for a state, read from the component token
 * tree (md.comp.list.*).
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.list.*` reads, so a caller cannot observe a different
 * value than the one painted. Exported because headless tests can only read
 * TEXT spans (spanStyle) — the container, state layers and icons are
 * Views/Canvas — so the fixture binds probe Texts to this same resolver and
 * passes the tree it bound in its body; the CDP probe is the visual
 * cross-check. The hover/focus
 * backgrounds pre-blend over the state's container (theme
 * stateLayerBackground semantics); the disabled rows' blends are reported
 * for completeness but never render (the engine skips interaction states
 * while disabled). Pure data resolution: call it inside JSX/computed when
 * it must be reactive.
 */
export function listItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /**
     * The interaction row to resolve (`rest` when omitted, so callers that
     * only ask about selection/disabled keep their rest rows).
     */
    interaction?: 'rest' | 'hover' | 'focus' | 'pressed'
    /**
     * The caller's drag state (baseline set only): the hub's "Color › Dragged
     * (baseline only)" rows win over the rest/interaction content rows —
     * androidx's `containerColor(enabled, selected, dragged)` checks `dragged`
     * before `selected` (ListItemDefaults.kt:752-770). Disabled rows still win
     * first (`!enabled -> disabled`, same source).
     */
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
  /**
   * The native ripple / ported ink color: stateLayer at the pressed
   * state-layer alpha.
   */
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
    // The unselected disabled set has no trailing-supporting row; its content
    // channel is the same disabled pair the other text rows use.
    const trailingText = selected
      ? content(selectedDisabled.trailingSupportingText)
      : content(item.disabled.supportingText)
    const disabledRow = selected ? selectedDisabled : item.disabled
    const disabledLayer = disabledRow.stateLayer.color()
    const disabledRipple = withAlpha(disabledLayer, disabledRow.stateLayer.opacity())
    // Interaction styles are unreachable while disabled (the engine skips
    // hover/focus/active), so these composites are reported for completeness
    // only; they use the enabled rows' sys rates.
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
  // Rest rows: the two selection states are the hub's two content groups.
  const selectedRow = item.selected
  const dragged = state.dragged === true
  // The dragged row replaces the container fill with the rest fill + the
  // hub's dragged state layer, and its content rows are the dragged group's
  // (selected rows read `selected.dragged.*`). The supporting/overline/
  // trailing-text rows have no dragged counterpart, so they stay at rest.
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
  // The interaction CONTENT rows: the hub's selected groups spell
  // `leading-icon.color` while the unselected groups spell
  // `leading-icon.icon.color`.
  let headline: AnimatedColor
  let leadingIcon: string
  let trailingIcon: string
  if (dragged) {
    // The dragged group wins over the selection/interaction rows (androidx
    // checks `dragged` before `selected`). Token nodes are proxies with no
    // `has` trap, so `'icon' in node` is always false and the unselected
    // `leading-icon.icon.color` row (on-surface-variant) was skipped — the
    // Icon then fell back to on-surface. The hub's two spellings are known
    // from `selected`: unselected `*.icon.color`, selected `*.color`.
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
  // The state-layer rows: each interaction state owns its color + opacity.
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

/**
 * The resolved colors of the expand group (md.comp.list.expand.* —
 * ./tokens.ts): the trailing chip's container + icon and the
 * group/item container. Exported for the headless probe-fixture pattern
 * (same evidence boundary as listItemColors; the tree is a required
 * parameter). Pure data: call it inside JSX/computed when it must be
 * reactive.
 */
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
    // The set publishes only the EXPANDED item container row; a collapsed
    // group paints the standard list-item container (the same surface value).
    itemContainer: expandedRow.container.color(),
  }
}

/**
 * The line count of a row configuration — androidx's ListItemType
 * derivation (overline + supporting → 3; either alone → 2; else 1).
 * Pure data: safe to call from tests.
 */
export function listItemLines(props: { supporting?: string, overline?: string }): 1 | 2 | 3 {
  if (props.overline != null && props.supporting != null)
    return 3
  if (props.overline != null || props.supporting != null)
    return 2
  return 1
}

/**
 * The min container height for a line count (56/72/88), read from the
 * `list-item.<one|two|three>-line.container.height` rows, read from the
 * caller's token tree (the renderer's bound tree, or `componentTokenTree`
 * over an explicit theme source).
 */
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
 * `md.comp.list.focus.indicator.*` as an nsh OUTLINE — the native channel for
 * a line OUTSIDE the row's frame (the Switch/Carousel/Tabs precedent; a
 * `borderWidth` would replace the row's own frame). The pinned snapshots
 * publish no numeric thickness/offset, so the sys rows read `null` and no ring
 * is drawn — the focus state layer stays the cue. A theme that assigns the two
 * rows gets a real ring here. Call inside a JSX style expression so a scope
 * change re-resolves the rows.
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

/**
 * The ring a row paints while it shows the keyboard focus. A theme that assigns
 * the indicator rows wins; otherwise the hub's resolved 3dp / -3dp ring is
 * drawn. Spread it into `focusVisibleStyle` only (the hub's KEYBOARD focus
 * indicator; the focus state layer stays on `focusStyle`). Call inside JSX.
 */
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

/**
 * Renders a slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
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

/**
 * The list's shared contract for its rows (nsh `context`, the badge family's
 * slot precedent): the selection model the container declares, the visual set,
 * and the roving focus every interactive row joins so the whole list is ONE
 * Tab stop.
 */
interface ListContextValue {
  /** `single` → rows are radios, `multiple` → rows are checkboxes. */
  selectionMode: () => ListSelectionMode | undefined
  /** The baseline visual set (square rows, no expressive shape ladder). */
  baseline: () => boolean
  /** The list's roving focus across its interactive rows. */
  roving: RovingFocus
  /** Joins the roving registry (returns the row's index). */
  register: (disabled: () => boolean) => number
  /** Leaves it (the row unmounted). */
  unregister: (index: number) => void
  /** The element nodes the arrows move (web focuses them after the tab stop updates). */
  remember: (index: number, node: ViewRef | undefined) => void
  /** The keyboard focus entered an element of this list. */
  enter: () => void
  /**
   * The keyboard focus left element `index`. A move inside the list keeps the
   * group's keymap; leaving the stop itself drops it.
   */
  leave: (index: number) => void
}

const listContext = context<ListContextValue | undefined>(undefined)

/**
 * The surface that groups list items: the hub's container rows (surface
 * fill, corner-large rounding — the caller's `style` wins over both) plus
 * the segmented variant's 2dp row gaps. Dividers between rows are the
 * caller's (`<Divider inset="both" />` matches the list divider's 16/16
 * inset rows).
 *
 * The container carries the selection model's role and name (hub
 * §Platform-specific labels): `radiogroup` for a single-select list, a named
 * `group` for a multi-select one, `list` for a plain one.
 */
export function List(props: ListProps) {
  /**
   * The List's own component tokens (md.comp.list.*), bound to the nearest
   * theme (bound in the body — a context lookup happens once).
   */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()

  // The rows' roving focus (foundation/roving-focus): every interactive row
  // joins once on mount, so the list is ONE Tab stop and Up/Down move between
  // rows — wrapping and skipping disabled ones (accessibility.md §Keyboard
  // navigation "… if the focused element is the last in the list, it wraps
  // back to the top of the list"). Non-interactive rows never join.
  const entries: { disabled: () => boolean }[] = []
  const registered = signal(0)
  const rowNodes: (ViewRef | undefined)[] = []
  // True while the keyboard focus is inside the list. Cleared only when the
  // focused element is still the group's tab stop (focus left the list), so an
  // arrow's blur of the previous row does not drop the keymap first.
  const keying = signal(false)
  const roving = rovingFocus({
    count: () => registered(),
    // The hub's list keyboard table: "Down and right arrow keys Moves to the
    // next element in the list … Up and left arrow keys Moves to the previous
    // element" (accessibility.md §Keyboard navigation), and the multi-action
    // section names all four arrows over "all focusable elements". One flat
    // run of ELEMENTS (a single-action row is one element; a multi-action row
    // contributes its primary action then each supplementary action), so the
    // grid orientation is the table's own.
    orientation: 'grid',
    disabled: index => entries[index]?.disabled() ?? true,
  })
  // Web's `focus()` only moves a view that is already a tab stop. The roving
  // helper focuses in the same turn it changes the stop, before the new row's
  // tabIndex is 0, and the old stop's blur then drops focus on the document.
  // Focusing again after the commit lands the arrow on the next row.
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
  // The container's name: a `group` is a container role on every platform, so a
  // multi-select list keeps its name everywhere; `radiogroup`/`list` are not
  // (IS_IOS) and keep the caller's visible title instead.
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
            // md.comp.list.list-item.container.color (the grouping surface uses
            // the item container row — the set publishes no separate List fill).
            backgroundColor: tokens.listItem.container.color(),
            // md.comp.list.container.shape = corner.large.
            borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 0),
            // md.comp.list.segmented.gap — the segmented variant's row gap.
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
 * One row of a list: leading slot, overline/headline/supporting column
 * and trailing slots. A row with `onPress` is a button (role button,
 * accessibilityState.selected/.disabled, the MD3 state layers + ink
 * ripple); without one it is plain content (the androidx standard
 * ListItem's no-interaction contract).
 *
 * Lean-render note: rows mount inside Each loops — the static fragments
 * live at module level and each row allocates exactly one `computed`
 * (colors) and one ripple state machine.
 */
export function ListItem(props: ListItemProps) {
  const ripple = createRipple()
  // The reading scope for the row's color/shape transition.
  const md = useMaterialTheme()
  /**
   * The row's own component tokens (md.comp.list.*), bound to the nearest
   * theme. Bound here, in the body, because a context lookup happens once;
   * this is also why an UNREGISTERED row still renders: the defaults live in
   * the component's definition, not in the app's theme.
   */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  // The list's shared contract (its selection model, visual set and roving
  // focus); a standalone row gets `undefined` and keeps its own behavior.
  const list = listContext()
  /**
   * The selection model the container declares: rows become radios in a
   * single-select list and checkboxes in a multi-select one (hub
   * §Platform-specific labels), with the CHECKED state the hub's table asks
   * for.
   */
  const selectionMode = () => list?.selectionMode()
  // The baseline visual set: square rows, corner.large only while selected
  // (lists/specs.md §Baseline list tokens).
  const baseline = () => list?.baseline() === true
  // Supplementary trailing actions: the row stops being one element so its
  // own primary action and each action stay individually reachable (hub
  // §Multi-action lists).
  const multiAction = () => (props.actions?.length ?? 0) > 0
  // The interaction rows are per-state leaves (the hub prints hover/focus/
  // pressed content + state-layer rows); track the row's own state so those
  // rows reach the real Text/Icon consumers, the tabs precedent.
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
  /**
   * The dragged state: caller-driven and BASELINE-ONLY — the expressive set
   * publishes no dragged rows, so the prop is ignored there (specs.md "Color ›
   * Dragged (baseline only)"). A disabled row is never dragged: the resolver's
   * disabled rows win first (androidx `containerColor`, ListItemDefaults.kt:
   * 752-770), so the dragged elevation must not paint either — one state.
   */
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
  // Reactive accessor (the body runs once per mount; the reads must stay
  // inside JSX expressions so toggling supporting/overline re-derives).
  const lines = () => listItemLines(props)
  // The expressive per-state corner rows (`container.expressive.shape`); the
  // baseline set has ONE rest row and ONE selected row and no state ladder
  // (lists/specs.md §Baseline list tokens), so every state resolves those two.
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

  /**
   * The row's own accessible name (the visible text in reading order) —
   * accessibility.md §Labeling elements: "The accessibility label for a list
   * item is typically the same as the label text and supporting text." In the
   * multi-action form it names the PRIMARY action's element, not the container
   * (the hub: "The list item as a whole isn't selectable; only the individual
   * actions are").
   */
  const accessibilityName = () =>
    [
      props.overline,
      props.headline,
      props.supporting,
      props.trailingText,
    ]
      .filter((part): part is string => part != null && part !== '')
      .join(', ')

  // The row's roving-focus membership (foundation/roving-focus) — a FLAT run
  // over the list's ELEMENTS (accessibility.md §Multi-action lists "Move
  // between between all focusable elements in the list using the Up, Down,
  // Left, and Right arrow keys"):
  // - a single-action interactive row registers ONE element (itself);
  // - a multi-action row registers its PRIMARY action (when it has a press)
  //   then ONE entry per supplementary action, in mount order, each disabled
  //   predicate covering the row's and the action's own disabled flag.
  // The row container is never an element of the multi-action form, so it
  // registers nothing itself.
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
    // A multi-action row's ELEMENTS are its actions: an ACTIONS-ONLY row (no
    // primary press) still joins the flat run, its first action being the
    // row's entry element; a disabled row registers nothing (its actions are
    // disabled controls, not stops).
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
   * The row's own role: the selection model's radio/checkbox, else a button.
   * A row with no press is `none` so a host that treats every press-listener
   * as a button (web maps `onPressDown` to `onPressIn`) does not put it in
   * the tab order (guidelines.md "Non-interactive").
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
  /**
   * The row's state: CHECKED in a selection model (hub table), else the
   *  plain button states.
   */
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

  /**
   * The multi-action form's primary action: the leading + content region is
   * ONE element of its own, so the container can stay out of the tree and the
   * trailing actions stay reachable (hub §Multi-action lists).
   */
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
        // The primary action carries its own interaction rows (the container has
        // no press in this form): hover/focus paint the hub's state layer on the
        // action's area, the ink/ripple is the pressed feedback. The ring is the
        // keyboard's cue (`focus-visible:`, the menu row's rule), so a focus the
        // app moves after a press shows the layer without it.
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

  /**
   * A decorative radio (single) or checkbox (multiple) so selection is not
   * color alone (accessibility.md "Indicate selection with more than color").
   * The row itself is the control; this mark has no role of its own.
   */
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
      // In the multi-action form the CONTAINER is not an element: it takes no
      // press and carries no name (a labelled or pressable container would be
      // one accessibility element and swallow the actions inside it —
      // native_view.rs `a11y_element`).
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
          // The hub measurements: everything centers vertically except at
          // the three-line height, where slots top-align.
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
          // md.comp.list.list-item.container.elevation = level0 (no shadow);
          // a dragged row reads its own row (md.sys.elevation.level4).
          boxShadow: (dragged()
            ? tokens.listItem.dragged.container.elevation()
            : tokens.listItem.container.elevation()).boxShadow ?? undefined,
          // A lifted row paints above its neighbours so the level-4 shadow
          // and the selected 16dp corners are not covered by the next row.
          zIndex: dragged()
            ? 1
            : 0,
          ...shapeTransition(md),
          // The row's own frame clips its pressed ink (the morphing
          // borderRadius above moves the clip with the state). A dragged
          // row leaves the frame open so the level-4 shadow is not cut.
          overflow: dragged()
            ? 'visible'
            : 'hidden',
        },
        props.style,
      ]}
      // The shape ladder rides the interaction styles with the state
      // layers (selected rows rest at large and stay there); pressed has
      // NO background here — the ink IS the pressed feedback (the Button
      // precedent; a blend would double it on non-Android platforms).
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
      // The ring is the keyboard's: `focus-visible` only (the row's focus
      // layer above stays on `focus:`).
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
              {/* The pressed ink (non-Android): clipped by this row's own rounded,
                  morphing frame; color = the hub state-layer color (on-surface for
                  selected and unselected rows alike). */}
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

/**
 * One supplementary trailing action of a multi-action row: its own press host,
 * ripple and accessible name, so the action stays reachable beside the row's
 * primary action (hub §Multi-action lists).
 */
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
      // An undefined `ref`/handler is not a no-op in the engine ("no setter
      // for property"), so the roving wiring is spread only when present (the
      // date-picker field's precedent).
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

/**
 * A folder-like expandable group (md.comp.list.expand): the `children` rows
 * reveal/collapse under a pressable ListItem whose trailing slot carries the
 * corner-full chip. `expanded`/`onExpandedChange` follow the fab's
 * controlled-or-internal contract; the toggle animates as one spring.
 */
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
  /**
   * The expand set's component tokens (md.comp.list.expand.*), bound to the
   * nearest theme (bound in the body — a context lookup happens once).
   */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()
  const internal = signal(props.expanded ?? false)
  const expanded = () => {
    // internal() is read in BOTH modes on purpose: an unread signal node
    // is collected by the graph ("not a live signal" on the next set).
    const mine = internal()
    return props.expanded === undefined
      ? mine
      : props.expanded
  }
  const colors = computed(() => listExpandColors({
    expanded: expanded(),
  }, tokens))
  // The layout spring is announced from an effect (the fab's
  // expanded-watcher precedent), not the press handler: the commit it
  // animates is the state flip itself, wherever it comes from.
  let announced = props.expanded ?? false
  effect(() => {
    const value = expanded()
    if (value === announced)
      return
    announced = value
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING)
  })
  // The chip's box is the header row's height (specs.md Measurements: the
  // trailing icon button fills the item) and at least the 48dp target. The
  // negative margin cancels the row's vertical padding so the box reaches
  // the row edges.
  const chipSize = () => {
    const lines = props.supporting != null
      ? 2
      : 1
    return Math.max(MIN_TOUCH_TARGET, listItemHeight(lines, tokens))
  }
  const toggle = () => {
    const next = !expanded()
    // Controlled: the prop is the truth (the owner flips it through
    // onExpandedChange); the internal value only drives the uncontrolled
    // mode.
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
          // md.comp.list.expand.container.shape = corner.large.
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
              // md.comp.list.expand.trailing-icon.shape = corner.full.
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

/**
 * The directions of a swipe dismissal (androidx SwipeToDismissBoxValue:
 * StartToEnd swipes in the reading direction, EndToStart against it).
 */
export type SwipeDismissDirection = 'startToEnd' | 'endToStart'

/**
 * Swipe-to-dismiss around a row (androidx SwipeToDismissBox — no
 * md.comp.list set): the caller's
 * `background` slot sits behind the row (androidx backgroundContent) and
 * a horizontal drag slides the row over it. The gesture is the slider's
 * PanResponder recipe (the repo's proven drag+press coexistence): never
 * claim on touch-down — the row's press stays a press — and claim on
 * move only once the drag is HORIZONTALLY dominant (≥6pt, |dx|>|dy|), so
 * a row inside a vertical scroll view still scrolls. Settle follows
 * androidx: the projected position (offset + velocity·0.2 — the
 * responder's vx is points/ms, the spring's is points/s) past the 56dp
 * positional threshold, direction-gated per the enableDismissFrom*
 * params, springs the row off (defaultSpatial — the drawer's
 * navigation-grade settle) and reports `onDismiss` when it lands — the
 * caller should then remove the row; anything less springs back.
 *
 * Disabled contract: a disabled row never CLAIMS the drag
 * (onMoveShouldSetPanResponder reads the prop at claim time), so the
 * finger slides over an inert row with no displacement; a disable
 * MID-DRAG makes every later move restore (and the release hard-resets
 * instead of settling), and the effect lands whatever else is in flight
 * at rest (the value jumps to 0, stopping any animation) while retiring
 * the pending settle — no `onDismiss` ever follows a forbidden or
 * cancelled gesture.
 */
export interface SwipeToDismissProps {
  /** The row (a `ListItem`). */
  children: JSX.Element
  /**
   * The element revealed behind the row while it slides (androidx's
   * backgroundContent caller slot — the styling is the caller's).
   */
  background?: JSX.Element
  /** Reported when the fly-off spring lands; remove the row. */
  onDismiss?: (direction: SwipeDismissDirection) => void
  /**
   * Which swipes dismiss (androidx enableDismissFromStartToEnd /
   * EndToStart; default both). Read per gesture and per render, so a
   * changed prop applies to the next drag.
   */
  direction?: SwipeDismissDirection | 'either'
  /**
   * Blocks the gesture entirely (androidx gesturesEnabled): the row
   * never claims the drag (no displacement) and anything in flight lands
   * at rest.
   */
  disabled?: boolean
  /**
   * Diagnostic: called once at mount with a reader of the row's live
   * pan offset in points — the animated value the transform binds (the
   * engine's `getValue`), so it reports the REAL displacement at any
   * moment, mid-gesture and mid-spring included.
   */
  offsetRef?: (read: () => Promise<number>) => void
  testID?: string
}

export function SwipeToDismiss(props: SwipeToDismissProps) {
  const md = useMaterialTheme()
  /**
   * The row frame's rest shape + the list's side spaces (the background
   * slot inherits them). Bound in the body — a context lookup happens once.
   */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const x = createAnimatedValue(0)
  props.offsetRef?.(() => x.getValue())
  const width = signal(0)
  // One settle at a time: a newer settle supersedes the previous spring's
  // callback (a stopped spring resolves, not rejects — onDismiss must
  // only follow the fly-off that actually finished).
  let settling: SwipeDismissDirection | 'back' | null = null
  const settle = (to: number, velocity: number) => {
    const target: SwipeDismissDirection | 'back'
      = to === 0
        ? 'back'
        : to > 0
          ? 'startToEnd'
          : 'endToStart'
    settling = target
    // defaultSpatial, not fastSpatial: the settle is a NAVIGATION-grade
    // motion (the drawer's enter/exit spring precedent), not a press
    // shape-morph — an approximation of androidx's anchoredDraggable fling
    // spring, whose parameters are not in the pinned snapshot.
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
  // Disabling mid-gesture: a granted drag keeps receiving moves, so every
  // later move restores (see the move handler); this covers everything
  // else in flight (a settling spring) and retires it.
  effect(() => {
    if (!props.disabled)
      return
    reset()
  })
  // The last move's dx. A release on web can report dx 0; without this the
  // row was left wherever the finger let go (half-open, dismiss text stuck).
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
    // vx is points/s (the responder gesture, nsh 0.4); the projection
    // and the spring velocity share the unit.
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
  // The responder claims only on a horizontally dominant MOVE (the
  // slider's recipe) — reads props at call time, so a disable or a
  // direction change applies to the very next gesture. panActivation lets
  // the scroll view around wait until the drag is clearly horizontal, so a
  // single fast swipe still follows the pointer.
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
      // A disable mid-drag lands the row home on every later move — the
      // finger keeps sliding over an inert row.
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
    // The system took the touch (a scroll claimed it): spring home.
    // A release that already settled must not be pulled back by a later end.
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
      // The panHandlers ride the component ROOT — the view a drag NAMES
      // (the slider/drawer precedent: the touch path anchors at the
      // selected view, so a gesture host one level down is never asked).
      panActivation={{ activeOffsetX: 10, failOffsetY: 16 }}
      {...responder.panHandlers}
      // The background shares the row's rest frame (the row's own shape
      // still morphs on press inside it).
      style={{
        width: '100%',
        // md.comp.list.list-item.container.expressive.shape (the rest row).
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
            // The reveal side follows the dismissal: swiping toward the
            // end (positive x) exposes the leading side, and vice versa.
            // Read reactively — the body runs once per mount.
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
