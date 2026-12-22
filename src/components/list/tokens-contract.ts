/**
 * `md.comp.list.*`'s value contract: the row/state/interaction shapes every read of the List
 * token tree is typed against.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{ListTokens,ReorderListTokens}.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'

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
 * The hub's dragged rows (specs.md "Color › Dragged (baseline only)"): the caller drives the
 * state. The expressive/segmented set reads the separate `reorder` set below instead.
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

/**
 * AndroidX `ReorderListTokens` (no hub list page): the expressive/segmented dragged row's
 * container, content and shape rows. `ItemDropZoneColor` is addressable though the family owns
 * no reorder gesture.
 */
export interface ListReorderTokenContract {
  readonly item: {
    readonly container: { readonly color: StaticColor }
    readonly dropZone: { readonly color: StaticColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly overline: { readonly color: AnimatedColor }
    readonly shape: CornerToken
    readonly supportingText: { readonly color: AnimatedColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly trailingSupportingText: { readonly color: AnimatedColor }
  }
}

/** `md.comp.list.*` — the List family's PUBLIC value contract. */
export interface ListTokenContract {
  readonly container: { readonly shape: CornerToken }
  readonly segmented: { readonly gap: number }
  /** `md.comp.list.focus.indicator.*` — the color row plus the two sys rows. */
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
  readonly listItem: ListItemTokenContract
  /** AndroidX `ReorderListTokens` — the expressive dragged row set. */
  readonly reorder: ListReorderTokenContract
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
