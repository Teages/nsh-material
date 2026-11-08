/**
 * The Segmented Button's component tokens
 * (`md.comp.outlinedSegmentedButton.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 *
 * The hub ships ONE token set, `md.comp.outlined-segmented-button`; the
 * registration name camelCases the multi-word namespace the same way
 * `iconButton` / `radioButton` do (`outlinedSegmentedButton`).
 *
 * Override paths:
 *
 *   md.comp.outlinedSegmentedButton.container.{height,shape}
 *   md.comp.outlinedSegmentedButton.withIcon.icon.size
 *   md.comp.outlinedSegmentedButton.outline.{color,width}
 *   md.comp.outlinedSegmentedButton.labelText.{font,size,lineHeight,tracking,weight,type}
 *   md.comp.outlinedSegmentedButton.<selected|unselected>.{container,labelText,icon}.color
 *   md.comp.outlinedSegmentedButton.<selected|unselected>.<hover|focus|pressed>.
 *       {labelText,icon,stateLayer}.color
 *   md.comp.outlinedSegmentedButton.<hover|focus|pressed>.stateLayer.opacity
 *   md.comp.outlinedSegmentedButton.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.outlinedSegmentedButton.disabled.outline.{color,opacity}
 *   md.comp.outlinedSegmentedButton.disabled.labelText.{color,opacity}
 *   md.comp.outlinedSegmentedButton.disabled.icon.{color,opacity}
 *   md.comp.outlinedSegmentedButton.disabled.container.color   (androidx extension)
 *
 * `outline.color` is the family's only ANIMATED leaf (the group View's
 * `borderColor`); every other color feeds a static channel (the Canvas-drawn
 * icons, the label Text, the pre-composited `stateLayerBackground` blends, the
 * `withAlpha` ripple ink), so it stays `StaticColor`. `labelText.{font,size,
 * lineHeight,tracking,weight}` are the typescale columns and `labelText.type`
 * is DERIVED from exactly those columns, so a column override and the aggregate
 * can never disagree.
 */

import type { TextStyle } from 'nsh'

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { RoleName, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, TokenNode } from '../../foundation/token/material-theme'
import { colorRef, columnsAt, componentNode, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/**
 * The disabled content opacity of the hub's label-text / icon rows (0.38).
 * Kept as a literal in BOTH the composed color and the exposed opacity leaf so
 * a caller-owned element icon can fade at the same value.
 */
const DISABLED_CONTENT_OPACITY = 0.38

/** The disabled outline opacity (0.12). */
const DISABLED_OUTLINE_OPACITY = 0.12

/**
 * One interaction row (`hovered` / `focused` / `pressed`): the state layer's
 * color plus the label/icon colors of that state.
 */
export interface SegmentedButtonInteractionTokenContract {
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor }
}

/**
 * One selection state's enabled rows. `container.color: null` is the
 * unselected transparent row (absence of a fill is data, not a locked type).
 */
export interface SegmentedButtonStateTokenContract {
  /** Static: the fill also feeds the `stateLayerBackground(...)` composites. */
  readonly container: { readonly color: StaticColor | null }
  /** Static: the label Text. */
  readonly labelText: { readonly color: StaticColor }
  /** Static: the named Icon and the Canvas check. */
  readonly icon: { readonly color: StaticColor }
  readonly hover: SegmentedButtonInteractionTokenContract
  readonly focus: SegmentedButtonInteractionTokenContract
  readonly pressed: SegmentedButtonInteractionTokenContract
}

/**
 * The global disabled rows (the hub publishes them once, not per selection).
 * Colors and opacities stay separate leaves; the renderer composes them.
 */
export interface SegmentedButtonDisabledTokenContract {
  readonly outline: { readonly color: StaticColor, readonly opacity: number }
  readonly labelText: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor, readonly opacity: number }
  /**
   * androidx extension (the hub has no disabled container row): the selected
   * segment keeps secondary-container at full opacity, unselected is null.
   */
  readonly container: { readonly color: StaticColor | null }
}

/**
 * `md.comp.outlinedSegmentedButton.*` — the Segmented Button's PUBLIC value
 * contract, the single source for the component read, the resolver tree, the
 * app's `md.comp.outlinedSegmentedButton.*` and its overrides. Never derived
 * from `typeof SEGMENTED_BUTTON_TOKENS`.
 */
export interface SegmentedButtonTokenContract {
  readonly container: {
    readonly height: number
    /**
     * The hub's `md.sys.shape.corner.full` resolved against the container
     * height (full is container-relative).
     */
    readonly shape: number
  }
  readonly withIcon: { readonly icon: { readonly size: number } }
  readonly outline: { readonly color: AnimatedColor, readonly width: number }
  /** The hub's five TYPOGRAPHY columns plus the aggregate they define. */
  readonly labelText: {
    readonly font: string | null
    readonly size: number
    readonly lineHeight: number
    readonly tracking: number
    readonly weight: NonNullable<TextStyle['fontWeight']>
    readonly type: TextStyle
  }
  readonly hover: { readonly stateLayer: { readonly opacity: number } }
  readonly focus: {
    readonly stateLayer: { readonly opacity: number }
    readonly indicator: {
      readonly color: StaticColor
      /** `null` = the pinned sys row has no value → no ring is drawn. */
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
  readonly pressed: { readonly stateLayer: { readonly opacity: number } }
  readonly selected: SegmentedButtonStateTokenContract
  readonly unselected: SegmentedButtonStateTokenContract
  readonly disabled: SegmentedButtonDisabledTokenContract
}

/**
 * The label-text columns as token DEFAULTS (references), read from the sys
 * typescale row (the hub's `md.sys.typescale.label-large.*`).
 */
function labelColumns(role: TypeRole) {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, role).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, role).weight,
  }
}

/**
 * One enabled selection row's colors (the hub's selected / unselected
 * groups). Every interaction row repeats the rest colors — only the state
 * layer moves.
 */
function stateRow(roles: {
  container: RoleName | null
  labelText: RoleName
  icon: RoleName
  stateLayer: RoleName
}): ComponentDefaults<SegmentedButtonStateTokenContract> {
  const interaction: ComponentDefaults<SegmentedButtonInteractionTokenContract> = {
    labelText: {
      color: colorRef(roles.labelText),
    },
    icon: {
      color: colorRef(roles.icon),
    },
    stateLayer: {
      color: colorRef(roles.stateLayer),
    },
  }
  return {
    container: {
      color: roles.container === null
        ? null
        : colorRef(roles.container),
    },
    labelText: {
      color: colorRef(roles.labelText),
    },
    icon: {
      color: colorRef(roles.icon),
    },
    hover: interaction,
    focus: interaction,
    pressed: interaction,
  }
}

/**
 * `md.comp.outlinedSegmentedButton.*` — the Segmented Button's token
 * definitions, CHECKED against the contract above.
 */
export const SEGMENTED_BUTTON_TOKENS: ComponentDefaults<SegmentedButtonTokenContract> = {
  container: {
    height: 40,
    // full = half the container's smaller side; deriving from the container's
    // own height keeps a height override flowing into the radius.
    shape: derive((md, comp) =>
      componentNode<TokenNode<number>>(comp, 'container', 'height')() / 2),
  },
  withIcon: {
    icon: { size: 18 },
  },
  outline: {
    color: colorRef('outline'),
    width: 1,
  },
  labelText: {
    ...labelColumns('labelLarge'),
    type: derive((md, comp) => {
      // The derive argument is the component's OWN tree; address this row.
      const cols = columnsAt('labelText')(comp)
      return textStyleFromColumns(typeStyleFrom(md, 'labelLarge'), cols)
    }),
  },
  hover: {
    stateLayer: {
      opacity: md => md.sys.state.hover.stateLayerOpacity,
    },
  },
  focus: {
    stateLayer: {
      opacity: md => md.sys.state.focus.stateLayerOpacity,
    },
    indicator: {
      color: colorRef('secondary'),
      // The pinned snapshots publish no numeric thickness/offset: the sys rows
      // are addressable null defaults (a theme may assign them).
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  pressed: {
    stateLayer: {
      // The hub's pressed row references the FOCUS opacity row (equal value).
      opacity: md => md.sys.state.focus.stateLayerOpacity,
    },
  },
  selected: stateRow({
    container: 'secondaryContainer',
    labelText: 'onSecondaryContainer',
    icon: 'onSecondaryContainer',
    stateLayer: 'onSecondaryContainer',
  }),
  unselected: stateRow({
    container: null,
    labelText: 'onSurface',
    icon: 'onSurface',
    stateLayer: 'onSurface',
  }),
  disabled: {
    outline: {
      color: colorRef('onSurface'),
      opacity: DISABLED_OUTLINE_OPACITY,
    },
    labelText: {
      color: colorRef('onSurface'),
      opacity: DISABLED_CONTENT_OPACITY,
    },
    icon: {
      color: colorRef('onSurface'),
      opacity: DISABLED_CONTENT_OPACITY,
    },
    // androidx DisabledActiveContainerColor = SelectedContainerColor; the hub
    // publishes no disabled container row.
    container: {
      color: colorRef('secondaryContainer'),
    },
  },
}
