/**
 * `md.comp.list.*`: the hub's two sets under one tree (namespace `comp.list.*`, registration
 * key `list`) — "List - Common" (the list-item rows, the container shape and the segmented
 * gap) and "List - Expand" (the folder-like expand interaction).
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ListTokens.kt
 *
 * NOTE: the dragged rows are published baseline-only (specs.md "Color › Dragged (baseline
 * only)"); the family owns no reorder gesture, so `ListItem.dragged` paints them and the
 * expressive set ignores the prop. No supporting/overline/trailing dragged rows exist.
 *
 * Not published: the media/avatar sub-components (they compose through the caller's leading
 * slot), the ambiguous `unselected.trailing-icon` row and the segmented container row.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

/** The hub's registration key / override address (`md.comp.list.*`). */
export const LIST_TOKEN_NAME = 'list'

/** One hub text row: the group's COLOR row plus its TYPOGRAPHY columns. */
export interface ListTypeTokenContract {
  /** `label-text.color` etc. — an animatable Text `color`. */
  readonly color: AnimatedColor
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One interaction row's state layer (`<state>.state-layer.*`). */
export interface ListStateLayerTokenContract {
  readonly color: StaticColor
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

/** One disabled content channel: the hub's color + opacity PAIR. */
export interface ListDisabledContentTokenContract {
  readonly color: StaticColor
  /** The hub's per-channel disabled opacity (0.38). */
  readonly opacity: number
}

/** One selection state's interaction CONTENT rows plus its state layer. */
export interface ListInteractionTokenContract {
  readonly stateLayer: ListStateLayerTokenContract
  readonly labelText: { readonly color: AnimatedColor }
  readonly leadingIcon: { readonly icon: { readonly color: StaticColor } }
  readonly trailingIcon: { readonly icon: { readonly color: StaticColor } }
}

/**
 * The SELECTED interaction rows use `leading-icon.color` (no `.icon` segment) —
 * the hub's own spelling difference.
 */
export interface ListSelectedInteractionTokenContract {
  readonly stateLayer: ListStateLayerTokenContract
  readonly labelText: { readonly color: AnimatedColor }
  readonly leadingIcon: { readonly color: StaticColor }
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The pressed row also carries the pressed container shape. */
export interface ListPressedTokenContract extends ListInteractionTokenContract {
  readonly container: { readonly expressive: { readonly shape: CornerToken } }
}

export interface ListSelectedPressedTokenContract
  extends ListSelectedInteractionTokenContract {
  readonly container: { readonly expressive: { readonly shape: CornerToken } }
}

/** A container whose shape row is the expressive one; the enabled item also carries color + elevation. */
export interface ListItemContainerTokenContract {
  readonly color: StaticColor
  readonly elevation: ElevationRow
  /**
   * `md.comp.list.list-item.container.shape` — the BASELINE set's one rest
   * corner (corner.none). The expressive set replaces it with the state ladder.
   */
  readonly shape: CornerToken
  readonly expressive: { readonly shape: CornerToken }
}

/** One selection state's rest content rows. */
export interface ListContentTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly supportingText: { readonly color: AnimatedColor }
  readonly overline: { readonly color: AnimatedColor }
  readonly trailingSupportingText: { readonly color: AnimatedColor }
  readonly leadingIcon: { readonly color: StaticColor }
  readonly trailingIcon: { readonly color: StaticColor }
}

/**
 * The disabled content rows: each is a color + opacity pair, and the container
 * carries only the `container.expressive.shape` row.
 */
export interface ListDisabledTokenContract {
  readonly stateLayer: ListStateLayerTokenContract
  readonly labelText: ListDisabledContentTokenContract
  readonly supportingText: ListDisabledContentTokenContract
  readonly overline: ListDisabledContentTokenContract
  readonly leadingIcon: ListDisabledContentTokenContract
  readonly trailingIcon: ListDisabledContentTokenContract
  readonly container: { readonly expressive: { readonly shape: CornerToken } }
}

/** The selected disabled rows add the translucent container and the trailing-supporting-text pair. */
export interface ListSelectedDisabledTokenContract extends ListDisabledTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly opacity: number
    readonly expressive: { readonly shape: CornerToken }
  }
  readonly trailingSupportingText: ListDisabledContentTokenContract
}

/**
 * The BASELINE-ONLY dragged rows (specs.md "Color › Dragged (baseline only)"):
 * the caller drives the state, and the expressive set publishes none of them.
 */
export interface ListDraggedTokenContract {
  readonly stateLayer: ListStateLayerTokenContract
  readonly labelText: { readonly color: AnimatedColor }
  readonly leadingIcon: { readonly icon: { readonly color: StaticColor } }
  readonly trailingIcon: { readonly icon: { readonly color: StaticColor } }
  readonly container: {
    readonly elevation: ElevationRow
    readonly expressive: { readonly shape: CornerToken }
  }
}

/** The SELECTED dragged rows — the hub's selected spellings (no `.icon` segment). */
export interface ListSelectedDraggedTokenContract {
  readonly stateLayer: ListStateLayerTokenContract
  readonly labelText: { readonly color: AnimatedColor }
  readonly leadingIcon: { readonly color: StaticColor }
  readonly trailingIcon: { readonly color: StaticColor }
  readonly container: { readonly expressive: { readonly shape: CornerToken } }
}

/** The selected state's rest rows plus its three interaction rows. */
export interface ListSelectedTokenContract extends ListContentTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** `md.comp.list.list-item.selected.container.shape` — the baseline set's selected corner. */
    readonly shape: CornerToken
    readonly expressive: { readonly shape: CornerToken }
  }
  readonly hover: ListSelectedInteractionTokenContract
  readonly focus: ListSelectedInteractionTokenContract
  readonly pressed: ListSelectedPressedTokenContract
  /** The hub spells the hover/focus SHAPE rows `hovered`/`focused`. */
  readonly hovered: { readonly container: { readonly expressive: { readonly shape: CornerToken } } }
  readonly focused: { readonly container: { readonly expressive: { readonly shape: CornerToken } } }
  readonly disabled: ListSelectedDisabledTokenContract
  readonly dragged: ListSelectedDraggedTokenContract
}

/** One list row (`md.comp.list.list-item.*`). */
export interface ListItemTokenContract {
  readonly container: ListItemContainerTokenContract
  readonly oneLine: { readonly container: { readonly height: number } }
  readonly twoLine: { readonly container: { readonly height: number } }
  readonly threeLine: { readonly container: { readonly height: number } }
  readonly labelText: ListTypeTokenContract
  readonly supportingText: ListTypeTokenContract
  readonly overline: ListTypeTokenContract
  readonly trailingSupportingText: ListTypeTokenContract
  readonly leadingIcon: {
    readonly color: StaticColor
    readonly expressive: { readonly size: number }
  }
  readonly trailingIcon: {
    readonly color: StaticColor
    readonly expressive: { readonly size: number }
  }
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly topSpace: number
  readonly bottomSpace: number
  readonly betweenSpace: number
  readonly hover: ListInteractionTokenContract
  readonly hovered: { readonly container: { readonly expressive: { readonly shape: CornerToken } } }
  readonly focus: ListInteractionTokenContract
  readonly focused: { readonly container: { readonly expressive: { readonly shape: CornerToken } } }
  readonly pressed: ListPressedTokenContract
  readonly disabled: ListDisabledTokenContract
  readonly dragged: ListDraggedTokenContract
  readonly selected: ListSelectedTokenContract
}

/** `md.comp.list.*` — the List family's PUBLIC value contract. */
export interface ListTokenContract {
  readonly container: { readonly shape: CornerToken }
  readonly segmented: { readonly gap: number }
  /**
   * `md.comp.list.focus.indicator.*` — the color row plus the two unpublished
   * sys rows (addressable `null`s; no ring is drawn).
   */
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
  readonly listItem: ListItemTokenContract
  readonly expand: {
    readonly container: { readonly shape: CornerToken }
    readonly trailingIcon: { readonly shape: CornerToken | 'full' }
    readonly collapsed: {
      readonly listItem: {
        readonly trailingIcon: {
          readonly container: { readonly color: StaticColor }
          readonly icon: { readonly color: StaticColor }
        }
      }
    }
    readonly expanded: {
      readonly listItem: {
        readonly container: { readonly color: AnimatedColor }
        readonly trailingIcon: {
          readonly container: { readonly color: AnimatedColor }
          readonly icon: { readonly color: StaticColor }
        }
      }
    }
  }
}

/** The hub's state-row name for a sys interaction row (`hover` → `hover`). */
const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/** One interaction row: the on-surface sys color ref plus its own sys rate. */
function stateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef('onSurface'),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  }
}

/** The disabled state layer: on-surface @ the hub's 0.1 (no sys rate row is published). */
function disabledStateLayer() {
  return {
    color: colorRef('onSurface'),
    opacity: 0.1,
  }
}

/** The dragged state layer: on-surface at the sys `dragged` rate (0.16). */
function draggedStateLayer() {
  return {
    color: colorRef('onSurface'),
    opacity: (md: BaseTheme) => md.sys.state.dragged.stateLayerOpacity,
  }
}

/** One disabled content channel: on-surface at the hub's 0.38. */
function disabledContent() {
  return {
    color: colorRef('onSurface'),
    opacity: 0.38,
  }
}

const LABEL_COLUMNS = columnsAt('listItem', 'labelText')
const SUPPORTING_COLUMNS = columnsAt('listItem', 'supportingText')
const OVERLINE_COLUMNS = columnsAt('listItem', 'overline')
const TRAILING_COLUMNS = columnsAt('listItem', 'trailingSupportingText')

/** The four hub text rows reference four sys roles. */
const LABEL_ROLE: TypeRole = 'bodyLarge'
const SUPPORTING_ROLE: TypeRole = 'bodyMedium'
const OVERLINE_ROLE: TypeRole = 'labelSmall'
const TRAILING_ROLE: TypeRole = 'labelSmall'

/** One unselected interaction row (the hub spells icon rows `leading-icon.icon.color`). */
function interaction(
  kind: 'hover' | 'focus' | 'pressed',
  labelRole: RoleName,
  iconRole: RoleName,
): ComponentDefaults<ListInteractionTokenContract> {
  return {
    stateLayer: stateLayer(kind),
    labelText: {
      color: colorRef(labelRole),
    },
    leadingIcon: {
      icon: {
        color: colorRef(iconRole),
      },
    },
    trailingIcon: {
      icon: {
        color: colorRef(iconRole),
      },
    },
  }
}

/** One selected interaction row (the hub drops the `.icon` segment). */
function selectedInteraction(
  kind: 'hover' | 'focus' | 'pressed',
  labelRole: RoleName,
  iconRole: RoleName,
): ComponentDefaults<ListSelectedInteractionTokenContract> {
  return {
    stateLayer: stateLayer(kind),
    labelText: {
      color: colorRef(labelRole),
    },
    leadingIcon: {
      color: colorRef(iconRole),
    },
    trailingIcon: {
      color: colorRef(iconRole),
    },
  }
}

/** `md.comp.list.*` — the List's token definitions, CHECKED against the public contract above. */
export const LIST_TOKENS: ComponentDefaults<ListTokenContract> = {
  container: { shape: 'large' },
  segmented: { gap: 2 },
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      // The hub's `inner-offset`; the vendored sys tree models `outerOffset`.
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  listItem: {
    container: {
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
      shape: 'none',
      expressive: { shape: 'extraSmall' },
    },
    oneLine: {
      container: { height: 56 },
    },
    twoLine: {
      container: { height: 72 },
    },
    threeLine: {
      container: { height: 88 },
    },
    labelText: {
      color: colorRef('onSurface'),
      ...typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
    },
    overline: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(OVERLINE_ROLE, OVERLINE_COLUMNS),
    },
    trailingSupportingText: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(TRAILING_ROLE, TRAILING_COLUMNS),
    },
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
      expressive: { size: 20 },
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
      expressive: { size: 20 },
    },
    leadingSpace: 16,
    trailingSpace: 16,
    topSpace: 10,
    bottomSpace: 10,
    betweenSpace: 12,
    hover: interaction('hover', 'onSurface', 'onSurfaceVariant'),
    hovered: {
      container: {
        expressive: { shape: 'medium' },
      },
    },
    focus: interaction('focus', 'onSurface', 'onSurfaceVariant'),
    focused: {
      container: {
        expressive: { shape: 'large' },
      },
    },
    pressed: {
      ...interaction('pressed', 'onSurface', 'onSurfaceVariant'),
      container: {
        expressive: { shape: 'large' },
      },
    },
    disabled: {
      stateLayer: disabledStateLayer(),
      labelText: disabledContent(),
      supportingText: disabledContent(),
      overline: disabledContent(),
      leadingIcon: disabledContent(),
      trailingIcon: disabledContent(),
      container: {
        expressive: { shape: 'extraSmall' },
      },
    },
    dragged: {
      stateLayer: draggedStateLayer(),
      labelText: {
        color: colorRef('onSurface'),
      },
      leadingIcon: {
        icon: {
          color: colorRef('onSurfaceVariant'),
        },
      },
      trailingIcon: {
        icon: {
          color: colorRef('onSurfaceVariant'),
        },
      },
      container: {
        elevation: md => md.sys.elevation.level4,
        expressive: { shape: 'large' },
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
        shape: 'large',
        expressive: { shape: 'large' },
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
      supportingText: {
        color: colorRef('onSecondaryContainer'),
      },
      overline: {
        color: colorRef('onSecondaryContainer'),
      },
      trailingSupportingText: {
        color: colorRef('onSecondaryContainer'),
      },
      leadingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
      // The hub's selected icon interaction rows read on-surface (kept verbatim).
      hover: selectedInteraction('hover', 'onSecondaryContainer', 'onSurface'),
      hovered: {
        container: {
          expressive: { shape: 'large' },
        },
      },
      focus: selectedInteraction('focus', 'onSecondaryContainer', 'onSurface'),
      focused: {
        container: {
          expressive: { shape: 'large' },
        },
      },
      pressed: {
        ...selectedInteraction('pressed', 'onSecondaryContainer', 'onSurface'),
        container: {
          expressive: { shape: 'large' },
        },
      },
      disabled: {
        container: {
          color: colorRef('onSurface'),
          opacity: 0.38,
          expressive: { shape: 'large' },
        },
        labelText: disabledContent(),
        supportingText: disabledContent(),
        trailingSupportingText: disabledContent(),
        overline: disabledContent(),
        leadingIcon: disabledContent(),
        trailingIcon: disabledContent(),
        stateLayer: disabledStateLayer(),
      },
      dragged: {
        stateLayer: draggedStateLayer(),
        labelText: {
          color: colorRef('onSecondaryContainer'),
        },
        leadingIcon: {
          color: colorRef('onSurface'),
        },
        trailingIcon: {
          color: colorRef('onSurface'),
        },
        container: {
          expressive: { shape: 'large' },
        },
      },
    },
  },
  expand: {
    container: { shape: 'large' },
    trailingIcon: { shape: 'full' },
    collapsed: {
      listItem: {
        trailingIcon: {
          container: {
            color: colorRef('surface'),
          },
          icon: {
            color: colorRef('onSurface'),
          },
        },
      },
    },
    expanded: {
      listItem: {
        container: {
          color: colorRef('surface'),
        },
        trailingIcon: {
          container: {
            color: colorRef('surfaceContainer'),
          },
          icon: {
            color: colorRef('onSurface'),
          },
        },
      },
    },
  },
}
