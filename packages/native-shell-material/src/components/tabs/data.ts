/**
 * Tabs' resolvers over the two navigation-tab token trees: the row height and container rows, one
 * cell's full colour set, the indicator rows, the typography/icon sizes and the focus ring.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { TokenNode } from '../../foundation/token/material-theme'
import type { TabInteraction, TabItem, TabsTokenTrees, TabsVariant } from './types'
import { blend, withAlpha } from '../../foundation/style'

/** specs.md Focused › Focus indicator: secondary, 3dp, inner offset −3dp (the sys rows are null). */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3
/** Neither hub set nor androidx defines a disabled row: the treatment projects the md.sys opacity. */
const DISABLED_CONTENT_OPACITY = 0.38

/** Whether a tab renders its icon STACKED above the label (drives the 64dp row height). */
function stackedIcon(tab: TabItem): boolean {
  return tab.icon !== undefined && (tab.iconPosition ?? 'top') === 'top'
}

/** The row height for a variant + items: primary grows to 64dp when any tab stacks an icon. */
export function tabRowHeight(
  variant: TabsVariant,
  items: TabItem[],
  tokens: TabsTokenTrees,
): number {
  if (variant === 'primary' && items.some(tab => tab.label !== undefined && stackedIcon(tab))) {
    return tokens.primary.withIconAndLabelText.container.height()
  }
  return variant === 'secondary'
    ? tokens.secondary.container.height()
    : tokens.primary.container.height()
}

/** The set's container fill (the row both variants publish). */
function containerColor(variant: TabsVariant, tokens: TabsTokenTrees) {
  return variant === 'secondary'
    ? tokens.secondary.container.color()
    : tokens.primary.container.color()
}

/** The set's container rows: the fill, the corner and the elevation row's shadow. */
export function tabContainer(variant: TabsVariant, tokens: TabsTokenTrees): {
  color: string
  radius: number
  shadow: string | undefined
} {
  return {
    color: containerColor(variant, tokens),
    radius: variant === 'secondary'
      ? tokens.secondary.container.shape()
      : tokens.primary.container.shape(),
    // level0 draws no shadow; the whole elevation ROW is the token.
    shadow:
      (variant === 'secondary'
        ? tokens.secondary.container.elevation()
        : tokens.primary.container.elevation()
      ).boxShadow ?? undefined,
  }
}

/** The set's `active-indicator.color` — the sliding bar's and the inline fallback's fill. */
export function tabIndicatorColor(
  variant: TabsVariant,
  tokens: TabsTokenTrees,
): AnimatedColor {
  return variant === 'secondary'
    ? tokens.secondary.activeIndicator.color()
    : tokens.primary.activeIndicator.color()
}

/** The set's `active-indicator.height` (3dp primary / 2dp secondary). */
export function tabIndicatorHeight(variant: TabsVariant, tokens: TabsTokenTrees): number {
  return variant === 'secondary'
    ? tokens.secondary.activeIndicator.height()
    : tokens.primary.activeIndicator.height()
}

/** The primary set's `active-indicator.shape`; the secondary set publishes no shape row. */
export function tabIndicatorShape(variant: TabsVariant, tokens: TabsTokenTrees): number {
  return variant === 'primary'
    ? tokens.primary.activeIndicator.shape()
    : 0
}

/** The set's named-icon size (`with-icon.icon.size`). */
export function tabIconSize(variant: TabsVariant, tokens: TabsTokenTrees): number {
  return variant === 'secondary'
    ? tokens.secondary.withIcon.icon.size()
    : tokens.primary.withIcon.icon.size()
}

/** The set's label typography: the hub's five-column `label-text` row with its derived `type`. */
export function tabLabelType(variant: TabsVariant, tokens: TabsTokenTrees): TextStyle {
  return variant === 'secondary'
    ? tokens.secondary.labelText.type()
    : tokens.primary.withLabelText.labelText.type()
}

/**
 * The `focus.indicator.*` ring as an nsh OUTLINE; the pinned sys rows are null, so it falls
 * back to the specs.md 3dp / −3dp measurements.
 */
export function tabsFocusIndicator(variant: TabsVariant, tokens: TabsTokenTrees): ViewStyle {
  const indicator = variant === 'secondary'
    ? tokens.secondary.focus.indicator
    : tokens.primary.focus.indicator
  const thickness = indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = indicator.outline.offset() ?? FOCUS_RING_OFFSET
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** Every colour one tab cell paints. */
export interface TabsColors {
  label: string
  icon: string
  /** ANIMATED: the sliding bar's and the inline fallback's `backgroundColor`. */
  indicator: AnimatedColor
  /** The hover state-layer color (full alpha) — what hoverStyle blends over the container. */
  stateLayer: string
  stateLayerOpacity: number
  /** The PRESSED layer color (full alpha) — the hub's swapped pressed row; the ink's base. */
  pressedLayer: string
  pressedOpacity: number
  ripple: string
  /** Flat hover/focus/pressed composites over the surface container. */
  hoverBackground: string
  focusBackground: string
  pressedBackground: string
}

/**
 * The resolved colors of one tab for a variant + state, read from the two component token
 * trees. Pure data: call it inside JSX/computed when it must be reactive.
 */
export function tabColors(
  variant: TabsVariant,
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: TabInteraction
  },
  tokens: TabsTokenTrees,
): TabsColors {
  const selected = state.selected ?? false
  const disabled = state.disabled === true
  const interaction = disabled
    ? 'rest'
    : (state.interaction ?? 'rest')

  // Rest content rows, per set. The disabled projection paints THESE rows.
  const restLabel: TokenNode<string> = variant === 'secondary'
    ? (selected ? tokens.secondary.active.labelText.color : tokens.secondary.inactive.labelText.color)
    : (selected
        ? tokens.primary.withLabelText.active.labelText.color
        : tokens.primary.withLabelText.inactive.labelText.color)
  const restIcon: TokenNode<string> = variant === 'secondary'
    ? (selected ? tokens.secondary.withIcon.active.icon.color : tokens.secondary.withIcon.inactive.icon.color)
    : (selected
        ? tokens.primary.withIcon.active.icon.color
        : tokens.primary.withIcon.inactive.icon.color)
  const interacted = () => !disabled && interaction !== 'rest'

  let label: TokenNode<string> = restLabel
  let icon: TokenNode<string> = restIcon
  if (interacted()) {
    if (variant === 'secondary') {
      // ONE interaction row set covering both selection states.
      const s = tokens.secondary
      if (interaction === 'hover') {
        label = s.hover.labelText.color
        icon = s.withIcon.hover.icon.color
      }
      else if (interaction === 'focus') {
        label = s.focus.labelText.color
        icon = s.withIcon.focus.icon.color
      }
      else {
        label = s.pressed.labelText.color
        icon = s.withIcon.pressed.icon.color
      }
    }
    else {
      // The primary set splits the interaction rows by selection state.
      const p = tokens.primary
      const labelRow = selected ? p.withLabelText.active : p.withLabelText.inactive
      const iconRow = selected ? p.withIcon.active : p.withIcon.inactive
      if (interaction === 'hover') {
        label = labelRow.hover.labelText.color
        icon = iconRow.hover.icon.color
      }
      else if (interaction === 'focus') {
        label = labelRow.focus.labelText.color
        icon = iconRow.focus.icon.color
      }
      else {
        label = labelRow.pressed.labelText.color
        icon = iconRow.pressed.icon.color
      }
    }
  }

  // The state-layer rows (color + the sys opacity token) for the hover and focus backgrounds.
  const hoverRow = variant === 'secondary'
    ? tokens.secondary.hover
    : (selected ? tokens.primary.active.hover : tokens.primary.inactive.hover)
  const focusRow = variant === 'secondary'
    ? tokens.secondary.focus
    : (selected ? tokens.primary.active.focus : tokens.primary.inactive.focus)
  const pressedRow = variant === 'secondary'
    ? tokens.secondary.pressed
    : (selected ? tokens.primary.active.pressed : tokens.primary.inactive.pressed)

  const container = containerColor(variant, tokens)
  // The projection: the state's rest content colors at the md.sys disabled opacity.
  const disabledOpacity = DISABLED_CONTENT_OPACITY
  const hoverColor = hoverRow.stateLayer.color()
  const hoverOpacity = hoverRow.stateLayer.opacity()
  const focusColor = focusRow.stateLayer.color()
  const focusOpacity = focusRow.stateLayer.opacity()
  const pressedColor = pressedRow.stateLayer.color()
  const pressedOpacity = pressedRow.stateLayer.opacity()
  return {
    label: disabled
      ? withAlpha(label(), disabledOpacity)
      : label(),
    icon: disabled
      ? withAlpha(icon(), disabledOpacity)
      : icon(),
    indicator: tabIndicatorColor(variant, tokens),
    stateLayer: hoverColor,
    stateLayerOpacity: hoverOpacity,
    pressedLayer: pressedColor,
    pressedOpacity,
    ripple: withAlpha(pressedColor, pressedOpacity),
    hoverBackground: blend(container, hoverColor, hoverOpacity),
    focusBackground: blend(container, focusColor, focusOpacity),
    pressedBackground: blend(container, pressedColor, pressedOpacity),
  }
}
