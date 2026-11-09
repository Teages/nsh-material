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
 * // UNIMPLEMENTED(variant): the SELECTABLE list modes — single-select rows
 * // (role radio + checked) and multi-select rows (role checkbox + checked),
 * // with the container carrying the selection-type label. lists/accessibility.md
 * // §Platform-specific labels: "Single-select lists … Role: List item: Radio
 * // button; State: Checked or Not-checked" / "Multi-select lists … Role: List
 * // item: Checkbox; State: Checked or Not-checked" and "On web, a list
 * // container's accessibility label describes the type of selection that can
 * // be made, and the role is List box." Today `selected` is a visual flag that
 * // also reports `accessibilityState.selected` on a `button` row; there is no
 * // selection-mode prop. Deferred to the post-scan backfill.
 * // UNIMPLEMENTED(behavior): MULTI-ACTION rows — a primary action plus
 * // supplementary trailing actions that stay reachable. accessibility.md
 * // §Multi-action lists: "Multi-action list items contain a primary action and
 * // at least one supplementary action. The list item as a whole isn't
 * // selectable; only the individual actions are." The row is ONE element (its
 * // `accessibilityLabel` makes it one on iOS, `native_view.rs`
 * // `a11y_element`), so a control placed in `trailing` is swallowed; telling
 * // the row it is not itself an element needs a prop the API does not have.
 * // UNIMPLEMENTED(behavior): ARROW-KEY navigation inside the list —
 * // accessibility.md §Keyboard navigation: "Down and right arrow keys Moves to
 * // the next element in the list … Up and left arrow keys Moves to the previous
 * // element"; §Focus: "After an element is focused, a person should be able to
 * // navigate within the list using arrow keys." Tab walks the rows today;
 * // nothing binds the arrows.
 * // UNIMPLEMENTED(variant): the BASELINE list (square corners, the standard
 * // colors, no segmented style or expressive slot treatment). lists/specs.md
 * // §Variants: "Baseline lists are still available to use, but don't have the
 * // latest visual style, selection treatment, and slot functionality." The
 * // family ships the expressive `md.comp.list` set.
 * // UNIMPLEMENTED(behavior): the non-gesture alternative for SWIPE-revealed
 * // actions (a "more" affordance). accessibility.md §Swipe: "List items that
 * // can be swiped should include alternative ways to access hidden actions,
 * // such as a more icon." `SwipeToDismiss` is the gesture only; the visible
 * // alternative is the caller's, and a trailing control hits the multi-action
 * // limit above.
 */

import type { JSX, LayoutAnimationConfig, PressEvent, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { SpringToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ListTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, LayoutAnimation, PanResponder, platform, reduceMotion, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed, noTransitionWhenReduced, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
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

export interface ListProps {
  /** The rows (usually `ListItem`s, dividers between them). */
  children?: JSX.Element
  /**
   * Visual style: "standard" (default, contiguous rows) or "segmented"
   * (Expressive — rows separated by the 2dp md.comp.list.segmented.gap).
   */
  variant?: 'standard' | 'segmented'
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
   * on-secondary-container.
   */
  selected?: boolean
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
/** Renderer decision: the corner-full expand chip (20dp icon + 10dp padding). */
const EXPAND_CHIP_SIZE = 40
/** androidx SwipeToDismissBoxDefaults.positionalThreshold. */
const DISMISS_POSITIONAL_THRESHOLD = 56

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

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
  const container = selected
    ? selectedRow.container.color()
    : item.container.color()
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
  if (selected) {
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
 * The surface that groups list items: the hub's container rows (surface
 * fill, corner-large rounding — the caller's `style` wins over both) plus
 * the segmented variant's 2dp row gaps. Dividers between rows are the
 * caller's (`<Divider inset="both" />` matches the list divider's 16/16
 * inset rows).
 */
export function List(props: ListProps) {
  /**
   * The List's own component tokens (md.comp.list.*), bound to the nearest
   * theme (bound in the body — a context lookup happens once).
   */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()
  return (
    <View
      role="list"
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
  const colors = computed(() =>
    listItemColors(
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: interaction(),
      },
      tokens,
    ),
  )
  // Reactive accessor (the body runs once per mount; the reads must stay
  // inside JSX expressions so toggling supporting/overline re-derives).
  const lines = () => listItemLines(props)
  // The expressive per-state corner rows (`container.expressive.shape`).
  const radiusRest = () =>
    props.selected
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
    props.selected
      ? cornerRadiusFrom(md, tokens.listItem.selected.hovered.container.expressive.shape(), 0)
      : cornerRadiusFrom(md, tokens.listItem.hovered.container.expressive.shape(), 0)
  const radiusFocus = () =>
    props.selected
      ? cornerRadiusFrom(md, tokens.listItem.selected.focused.container.expressive.shape(), 0)
      : cornerRadiusFrom(md, tokens.listItem.focused.container.expressive.shape(), 0)
  const radiusPressed = () =>
    props.selected
      ? cornerRadiusFrom(md, tokens.listItem.selected.pressed.container.expressive.shape(), 0)
      : cornerRadiusFrom(md, tokens.listItem.pressed.container.expressive.shape(), 0)

  /**
   * The row is ONE accessibility element (the label below makes it one, even
   * without a press), so its name carries the visible text in reading order —
   * accessibility.md §Labeling elements: "The accessibility label for a list
   * item is typically the same as the label text and supporting text." A
   * headline-only name dropped the supporting line (and the overline/trailing
   * meta) for every assistive-technology user.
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
  return (
    <View
      testID={props.testID}
      role={props.onPress ? 'button' : undefined}
      disabled={props.disabled}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      accessibilityLabel={accessibilityName()}
      accessibilityState={{
        selected: props.selected ?? false,
        disabled: props.disabled,
        expanded: props.expanded,
      }}
      onTouchStart={(e) => {
        if (!props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onMouseEnter={() => {
        if (interactive())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (interactive())
          focused.set(true)
      }}
      onBlur={() => {
        focused.set(false)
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
      android={
        props.onPress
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
          borderRadius: radiusRest(),
          backgroundColor: colors().container,
          // md.comp.list.list-item.container.elevation = level0 (no shadow).
          boxShadow: tokens.listItem.container.elevation().boxShadow ?? undefined,
          ...shapeTransition(md),
          // The row's own frame clips its pressed ink (the morphing
          // borderRadius above moves the clip with the state).
          overflow: 'hidden',
        },
        props.style,
      ]}
      // The shape ladder rides the interaction styles with the state
      // layers (selected rows rest at large and stay there); pressed has
      // NO background here — the ink IS the pressed feedback (the Button
      // precedent; a blend would double it on non-Android platforms).
      hoverStyle={
        props.onPress
          ? {
              backgroundColor: colors().hoverBackground,
              borderRadius: radiusHover(),
            }
          : undefined
      }
      focusStyle={
        props.onPress
          ? {
              backgroundColor: colors().focusBackground,
              borderRadius: radiusFocus(),
              // md.comp.list.focus.indicator.* on the native outline channel
              // ({} while the sys thickness/offset rows are the pinned nulls).
              ...listFocusIndicator(tokens),
            }
          : undefined
      }
      activeStyle={props.onPress
        ? {
            borderRadius: radiusPressed(),
          }
        : undefined}
    >
      {/* The pressed ink (non-Android): clipped by this row's own rounded,
          morphing frame; color = the hub state-layer color (on-surface for
          selected and unselected rows alike). */}
      {!IS_ANDROID && props.onPress
        ? ripple.ink(colors().stateLayer)
        : null}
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
              width: EXPAND_CHIP_SIZE,
              height: EXPAND_CHIP_SIZE,
              // md.comp.list.expand.trailing-icon.shape = corner.full.
              borderRadius: cornerRadiusFrom(md, tokens.expand.trailingIcon.shape(), EXPAND_CHIP_SIZE),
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
  // The responder claims only on a horizontally dominant MOVE (the
  // slider's recipe) — reads props at call time, so a disable or a
  // direction change applies to the very next gesture.
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled || settling)
        return false
      return Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy)
    },
    onPanResponderGrant: () => {
      if (settling)
        reset()
    },
    onPanResponderMove: (_, g) => {
      // A disable mid-drag lands the row home on every later move — the
      // finger keeps sliding over an inert row.
      if (props.disabled) {
        x.set(0)
        return
      }
      x.set(g.dx)
    },
    onPanResponderRelease: (_, g) => {
      if (props.disabled) {
        reset()
        return
      }
      // vx is points/s (the responder gesture, nsh 0.4); the projection
      // and the spring velocity share the unit.
      const velocity = g.vx
      const projected = g.dx + velocity * 0.2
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
      else if (g.dx !== 0) {
        settle(0, velocity)
      }
    },
    // The system took the touch (a scroll claimed it): spring home.
    onPanResponderTerminate: () => {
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
