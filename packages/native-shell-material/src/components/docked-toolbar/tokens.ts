/**
 * The toolbar component tokens: the docked (`comp.toolbar.docked.*`) and
 * floating (`comp.toolbar.floating.*`) sets, shared by both toolbar families.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DockedToolbar.kt,FloatingToolbar.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {DockedToolbarTokens.kt,FloatingToolbarTokens.kt}
 *
 * Override paths:
 *
 *   md.comp.toolbar.docked.container.{color,shape}
 *   md.comp.toolbar.docked.<item|overflow>…
 *   md.comp.toolbar.floating.container.{color,shape}
 *   md.comp.toolbar.floating.<fab|item|overflow>…
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { stateLayerBackground, withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

/**
 * The hub's namespace `md.comp.toolbar`. The registration key IS the override
 * address: `md.comp.toolbar.*`.
 */
export const TOOLBAR_TOKEN_NAME = 'toolbar'

/**
 * The standard set's disabled content opacity
 * (disabled.icon/label-text.opacity = 0.38 in BOTH configurations).
 */
export const TOOLBAR_DISABLED_OPACITY = 0.38

/**
 * The house label TYPOGRAPHY row: its five columns plus the `type` aggregate
 * the expanded labels receive.
 */
export interface ToolbarLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/**
 * One interaction row's state-layer color. The selected group shares the
 * unselected group's opacity row (the hub prints one opacity per state).
 */
export interface ToolbarStateLayerTokenContract {
  readonly color: StaticColor
}

/** The unselected interaction row carries the state's own opacity row. */
export interface ToolbarInteractionStateLayerTokenContract
  extends ToolbarStateLayerTokenContract {
  readonly opacity: number
}

/** One interaction row (`hovered` / `focused` / `pressed`) — unselected. */
export interface ToolbarInteractionTokenContract {
  readonly stateLayer: ToolbarInteractionStateLayerTokenContract
  /** Static: the Icon Canvas paint. */
  readonly icon: { readonly color: StaticColor }
  /** Static: the hover/focus layers `blend` into the fill. */
  readonly labelText: { readonly color: StaticColor }
}

/**
 * One interaction row under `selected` (the opacity lives on the shared
 * unselected row, so it is absent here).
 */
export interface ToolbarSelectedInteractionTokenContract {
  readonly stateLayer: ToolbarStateLayerTokenContract
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
}

/** The selected group of one color configuration. */
export interface ToolbarSelectedTokenContract {
  readonly button: { readonly container: { readonly color: StaticColor } }
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
  readonly hovered: ToolbarSelectedInteractionTokenContract
  readonly focused: ToolbarSelectedInteractionTokenContract
  readonly pressed: ToolbarSelectedInteractionTokenContract
}

/** One color configuration (`md.comp.toolbar.<standard|vibrant>`, 33 rows). */
export interface ToolbarColorSetTokenContract {
  readonly container: {
    /** Animated: the bar View's `backgroundColor`. */
    readonly color: AnimatedColor
    /** `corner.full` is container-relative. */
    readonly shape: CornerToken | 'full'
  }
  /** The unselected item fill. Static: it is the hover/focus blend input. */
  readonly button: { readonly container: { readonly color: StaticColor } }
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
  readonly hovered: ToolbarInteractionTokenContract
  readonly focused: ToolbarInteractionTokenContract
  readonly pressed: ToolbarInteractionTokenContract
  readonly selected: ToolbarSelectedTokenContract
  readonly disabled: {
    readonly icon: { readonly color: StaticColor, readonly opacity: number }
    readonly labelText: { readonly color: StaticColor, readonly opacity: number }
  }
}

/** `md.comp.toolbar.docked` — 7 rows. */
export interface ToolbarDockedTokenContract {
  readonly container: {
    readonly height: number
    readonly leadingSpace: number
    readonly trailingSpace: number
    readonly maxSpacing: number
    readonly minSpacing: number
    readonly shape: CornerToken | 'full'
  }
}

/** `md.comp.toolbar.floating` — 18 rows. */
export interface ToolbarFloatingTokenContract {
  /** `floating.horizontal.container.*` — md.comp.toolbar.floating.horizontal.container.*. */
  readonly horizontal: {
    readonly container: { readonly height: number, readonly externalSpace: number }
  }
  /** `floating.vertical.container.*` — md.comp.toolbar.floating.vertical.container.*. */
  readonly vertical: {
    readonly container: { readonly width: number, readonly externalSpace: number }
  }
  readonly container: {
    readonly leadingSpace: number
    readonly trailingSpace: number
    readonly betweenSpace: number
    readonly shape: CornerToken | 'full'
    readonly elevation: ElevationRow
  }
  /** `md.comp.toolbar.floating.fab` — 15 rows. */
  readonly fab: {
    readonly betweenSpace: number
    readonly standard: {
      readonly container: { readonly color: StaticColor }
      readonly icon: { readonly color: StaticColor }
    }
    readonly vibrant: {
      readonly container: { readonly color: StaticColor }
      readonly icon: { readonly color: StaticColor }
    }
    readonly container: {
      readonly height: number
      readonly width: number
      readonly shape: CornerToken | 'full'
      readonly elevation: ElevationRow
    }
    readonly icon: { readonly size: number }
    readonly medium: {
      readonly container: {
        readonly height: number
        readonly width: number
        readonly shape: CornerToken | 'full'
        readonly elevation: ElevationRow
      }
      readonly icon: { readonly size: number }
    }
  }
}

/** (HOUSE EXTENSION) the expanded labels' typography row. */
export interface ToolbarItemTokenContract {
  readonly labelText: ToolbarLabelTextTokenContract
}

/** `md.comp.toolbar.*` — the toolbar family's PUBLIC value contract. */
export interface ToolbarTokenContract {
  readonly standard: ToolbarColorSetTokenContract
  readonly vibrant: ToolbarColorSetTokenContract
  readonly docked: ToolbarDockedTokenContract
  readonly floating: ToolbarFloatingTokenContract
  readonly item: ToolbarItemTokenContract
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

/** The house label row is label-medium (the pre-rebuild continuity default). */
const LABEL_ROLE: TypeRole = 'labelMedium'

const ITEM_LABEL_COLUMNS = columnsAt('item', 'labelText')

/** One color configuration's 33 rows (`md.comp.toolbar.<standard|vibrant>`). */
function colorSet(set: {
  container: RoleName
  buttonContainer: RoleName
  selectedButtonContainer: RoleName
  content: RoleName
  selectedContent: RoleName
  stateLayer: RoleName
  selectedStateLayer: RoleName
}): ComponentDefaults<ToolbarColorSetTokenContract> {
  /** The unselected interaction row of one state: its own color + opacity. */
  const interaction = (state: keyof typeof STATE_KEY): ComponentDefaults<ToolbarInteractionTokenContract> => ({
    stateLayer: {
      color: colorRef(set.stateLayer),
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    icon: {
      color: colorRef(set.content),
    },
    labelText: {
      color: colorRef(set.content),
    },
  })
  /** The selected interaction row of one state (the opacity is shared). */
  const selectedInteraction = (
    _state: keyof typeof STATE_KEY,
  ): ComponentDefaults<ToolbarSelectedInteractionTokenContract> => ({
    stateLayer: {
      color: colorRef(set.selectedStateLayer),
    },
    icon: {
      color: colorRef(set.selectedContent),
    },
    labelText: {
      color: colorRef(set.selectedContent),
    },
  })
  return {
    container: {
      // Animated: the bar View's backgroundColor.
      color: colorRef(set.container),
      // md.sys.shape.corner.full — container-relative.
      shape: 'full',
    },
    // md.comp.toolbar.<set>.button.container.color — the unselected item fill.
    button: {
      container: {
        color: colorRef(set.buttonContainer),
      },
    },
    // md.comp.toolbar.<set>.icon.color / label-text.color.
    icon: {
      color: colorRef(set.content),
    },
    labelText: {
      color: colorRef(set.content),
    },
    // md.comp.toolbar.<set>.<state>.state-layer / icon / label-text.
    hovered: interaction('hovered'),
    focused: interaction('focused'),
    pressed: interaction('pressed'),
    selected: {
      // md.comp.toolbar.<set>.selected.button.container.color.
      button: {
        container: {
          color: colorRef(set.selectedButtonContainer),
        },
      },
      // md.comp.toolbar.<set>.selected.{icon,label-text}.color.
      icon: {
        color: colorRef(set.selectedContent),
      },
      labelText: {
        color: colorRef(set.selectedContent),
      },
      hovered: selectedInteraction('hovered'),
      focused: selectedInteraction('focused'),
      pressed: selectedInteraction('pressed'),
    },
    disabled: {
      // md.comp.toolbar.<set>.disabled.icon/label-text.{color,opacity} —
      // on-surface @0.38, composed by the resolver with `withAlpha`.
      icon: {
        color: colorRef('onSurface'),
        opacity: TOOLBAR_DISABLED_OPACITY,
      },
      labelText: {
        color: colorRef('onSurface'),
        opacity: TOOLBAR_DISABLED_OPACITY,
      },
    },
  }
}

/**
 * `md.comp.toolbar.*` — the toolbar family's token definitions, CHECKED
 * against the contract above.
 */
export const TOOLBAR_TOKENS: ComponentDefaults<ToolbarTokenContract> = {
  // md.comp.toolbar.standard: container/button.container surface-container;
  // selected.button.container secondary-container; icon/label-text
  // on-surface-variant; selected content on-secondary-container; the state
  // layers ride the content roles; disabled on-surface @0.38.
  standard: colorSet({
    container: 'surfaceContainer',
    buttonContainer: 'surfaceContainer',
    selectedButtonContainer: 'secondaryContainer',
    content: 'onSurfaceVariant',
    selectedContent: 'onSecondaryContainer',
    stateLayer: 'onSurfaceVariant',
    selectedStateLayer: 'onSecondaryContainer',
  }),
  // md.comp.toolbar.vibrant: container/button.container primary-container;
  // selected.button.container surface-container; content on-primary-container;
  // selected content on-surface; the state layers ride the content roles.
  vibrant: colorSet({
    container: 'primaryContainer',
    buttonContainer: 'primaryContainer',
    selectedButtonContainer: 'surfaceContainer',
    content: 'onPrimaryContainer',
    selectedContent: 'onSurface',
    stateLayer: 'onPrimaryContainer',
    selectedStateLayer: 'onSurface',
  }),
  // md.comp.toolbar.docked (7 rows).
  docked: {
    container: {
      height: 64,
      leadingSpace: 16,
      trailingSpace: 16,
      maxSpacing: 32,
      minSpacing: 4,
      shape: 'none',
    },
  },
  // md.comp.toolbar.floating (18 rows).
  floating: {
    horizontal: {
      container: {
        height: 64,
        // Positioning guidance (minimum margin from the window edge).
        externalSpace: 16,
      },
    },
    vertical: {
      container: {
        width: 64,
        externalSpace: 24,
      },
    },
    container: {
      leadingSpace: 8,
      trailingSpace: 8,
      betweenSpace: 4,
      shape: 'full',
      // md.sys.elevation.level3 — androidx rests at level0 with a
      // "TODO read from token" comment; the hub row wins.
      elevation: md => md.sys.elevation.level3,
    },
    // md.comp.toolbar.floating.fab (15 rows).
    fab: {
      betweenSpace: 8,
      standard: {
        container: {
          color: colorRef('secondaryContainer'),
        },
        icon: {
          color: colorRef('onSecondaryContainer'),
        },
      },
      vibrant: {
        container: {
          color: colorRef('tertiaryContainer'),
        },
        icon: {
          color: colorRef('onTertiaryContainer'),
        },
      },
      container: {
        height: 56,
        width: 56,
        shape: 'large',
        elevation: md => md.sys.elevation.level1,
      },
      icon: { size: 24 },
      medium: {
        container: {
          height: 80,
          width: 80,
          shape: 'largeIncreased',
          elevation: md => md.sys.elevation.level2,
        },
        icon: { size: 28 },
      },
    },
  },
  // (HOUSE EXTENSION) the expanded labels' label-medium row.
  item: {
    labelText: typescaleColumns(LABEL_ROLE, ITEM_LABEL_COLUMNS),
  },
}

/**
 * The interaction a toolbar item resolves its CONTENT rows for. The hub
 * names the rows `hovered`/`focused`/`pressed`; `rest` reads the selection's
 * resting rows. The renderers track hover/focus/press and pass the live one,
 * so an override of e.g. `standard.hovered.labelText.color` reaches the exact
 * Icon/Text that state paints (list/chip precedent).
 */
export type ToolbarItemInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

/**
 * The resolved colors of one toolbar item row — what a renderer paints and
 * what the headless fixtures probe.
 */
export interface ToolbarResolvedItemColors {
  /** The item's fill for its selection state (no disabled override). */
  readonly container: string
  /**
   * The icon paint for the live interaction (disabled: the composed
   * on-surface @0.38).
   */
  readonly content: string
  /**
   * The label-text color for the live interaction (disabled: the composed
   * on-surface @0.38).
   */
  readonly label: string
  /** The pressed state-layer color (the ripple ink). */
  readonly stateLayer: string
  readonly hoverBackground: string
  readonly focusBackground: string
  /** The pressed layer at its own opacity (the Android ripple color). */
  readonly ripple: string
}

/** The node subtree of one color configuration. */
export type ToolbarColorSetTree = ComponentTokenTree<ToolbarColorSetTokenContract>

/**
 * Resolves one color configuration for a selection/disabled state. Exported
 * because the headless tests can only read TEXT spans, so the fixtures bind
 * probe Texts to this same resolver; the renderers consume it too. Pure token
 * reads: call it inside JSX/computed when it must be reactive.
 */
export function resolveToolbarItemColors(
  set: ToolbarColorSetTree,
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose content rows paint (default `rest`). */
    interaction?: ToolbarItemInteraction
  } = {},
): ToolbarResolvedItemColors {
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  // The hub prints the interaction rows PER SELECTION STATE, while each
  // state's OPACITY row is shared (not `selected.`-prefixed), so the color
  // comes from the selection's own row and the alpha from the shared row.
  const layerColor = (row: keyof typeof STATE_KEY) =>
    selected
      ? set.selected[row].stateLayer.color()
      : set[row].stateLayer.color()
  const layerOpacity = (row: keyof typeof STATE_KEY) => set[row].stateLayer.opacity()
  const container = selected
    ? set.selected.button.container.color()
    : set.button.container.color()
  // The interaction CONTENT rows: the hub prints icon/label-text color per
  // state for BOTH selection groups (their values equal the resting row's
  // today, so only an explicit override proves the row is live).
  const contentRow
    = interaction === 'rest'
      ? null
      : selected
        ? set.selected[interaction]
        : set[interaction]
  const icon = contentRow
    ? contentRow.icon.color()
    : selected
      ? set.selected.icon.color()
      : set.icon.color()
  const label = contentRow
    ? contentRow.labelText.color()
    : selected
      ? set.selected.labelText.color()
      : set.labelText.color()
  const hoverBackground = stateLayerBackground(
    container,
    layerColor('hovered'),
    layerOpacity('hovered'),
  )
  const focusBackground = stateLayerBackground(
    container,
    layerColor('focused'),
    layerOpacity('focused'),
  )
  const pressedColor = layerColor('pressed')
  const ripple = withAlpha(pressedColor, layerOpacity('pressed'))
  if (state.disabled) {
    return {
      container,
      // The disabled rows split color + opacity; compose them here so an
      // override of either leaf reaches the painted value.
      content: withAlpha(set.disabled.icon.color(), set.disabled.icon.opacity()),
      label: withAlpha(set.disabled.labelText.color(), set.disabled.labelText.opacity()),
      stateLayer: pressedColor,
      hoverBackground,
      focusBackground,
      ripple,
    }
  }
  return {
    container,
    content: icon,
    label,
    stateLayer: pressedColor,
    hoverBackground,
    focusBackground,
    ripple,
  }
}

/**
 * The hover state layer as its own translucent ink (on-surface-variant at
 * the hovered opacity row). Painted as a child, not a `hoverStyle` fill:
 * the item's background-color transition would otherwise ease that layer
 * in, and a quick hover reads as no change.
 */
export function toolbarHoverInk(set: ToolbarColorSetTree, selected: boolean): string {
  const color = selected
    ? set.selected.hovered.stateLayer.color()
    : set.hovered.stateLayer.color()
  return withAlpha(color, set.hovered.stateLayer.opacity())
}
