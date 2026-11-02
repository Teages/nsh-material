/**
 * The Chip family's component tokens — the hub prints FOUR component sets, so
 * the family owns FOUR namespaces:
 *
 *   md.comp.assist-chip      → `comp.assistChip`      (registration key "assistChip")
 *   md.comp.filter-chip      → `comp.filterChip`      (registration key "filterChip")
 *   md.comp.input-chip       → `comp.inputChip`       (registration key "inputChip")
 *   md.comp.suggestion-chip  → `comp.suggestionChip`  (registration key "suggestionChip")
 *
 * The multi-word hub namespace is camelCased exactly like `nav-bar` →
 * `navBar` / `carousel-item` → `carouselItem`; each set is its own
 * registration/override namespace, NOT one shared `comp.chip` tree.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * chip), every elevation leaf references `md.sys.elevation.level*`, every
 * state-layer opacity references `md.sys.state.<state>.stateLayerOpacity`, and
 * the typography rows publish the hub's five COLUMN leaves plus the `type`
 * aggregate DERIVED from exactly those columns. LENGTH / OPACITY / SHAPE rows
 * are plain numbers / `CornerToken`s. Nothing is transcribed into arrays here.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 * Assist (51 rows) / Suggestion (51 rows) — same row set:
 *
 *   container.{shape,height}
 *   flat.container.elevation
 *   flat.outline.{color,width}
 *   flat.focus.outline.color
 *   flat.disabled.outline.{color,opacity}
 *   elevated.container.{elevation,color}      (shadow-color → JSON, see below)
 *   elevated.{hover,focus,pressed}.container.elevation
 *   elevated.disabled.container.{elevation,color,opacity}
 *   labelText.{font,size,lineHeight,tracking,weight,type,color}
 *   withIcon.icon.{size,color}                 (assist; leading)
 *   withLeadingIcon.leadingIcon.{size,color}   (suggestion; leading)
 *   withIcon.<hover|focus|pressed|dragged>.icon.color            (assist)
 *   withLeadingIcon.<hover|focus|pressed|dragged>.leadingIcon.color (suggestion)
 *   withIcon.disabled.icon.{color,opacity}
 *   withLeadingIcon.disabled.leadingIcon.{color,opacity}
 *   disabled.labelText.{color,opacity}
 *   <hover|focus|pressed|dragged>.labelText.color
 *   <hover|focus|pressed|dragged>.stateLayer.{color,opacity}
 *   focus.indicator.{color,thickness,outline.offset}
 *   dragged.container.elevation
 *
 * (COMPONENT EXTENSION) withTrailingIcon.trailingIcon.color +
 * withTrailingIcon.disabled.trailingIcon.{color,opacity} — the API's general
 * trailing slot; neither assist nor suggestion publishes a trailing-icon row
 * (see the recorded borrow below).
 *
 * Filter (107 rows): the selection split on every channel:
 *
 *   container.{shape,height}
 *   flat.container.elevation
 *   flat.unselected.outline.{color,width}
 *   flat.selected.container.color
 *   flat.selected.outline.width
 *   flat.{unselected,selected}.{hover,focus,pressed}.container.elevation
 *   flat.disabled.unselected.outline.{color,opacity}
 *   flat.disabled.selected.container.{color,opacity}
 *   elevated.container.elevation
 *   elevated.{unselected,selected}.container.color
 *   elevated.{hover,focus,pressed}.container.elevation
 *   elevated.disabled.container.{elevation,color,opacity}
 *   labelText.{font,size,lineHeight,tracking,weight,type}
 *   {unselected,selected}.labelText.color
 *   withIcon.icon.size
 *   withLeadingIcon.{selected,unselected}.leadingIcon.color
 *   withTrailingIcon.{selected,unselected}.trailingIcon.color
 *   withLeadingIcon.disabled.leadingIcon.{color,opacity}
 *   withTrailingIcon.disabled.trailingIcon.{color,opacity}
 *   withLeadingIcon.withTrailingIcon.<selected|unselected>.<hover|focus|pressed|dragged>…
 *   disabled.labelText.{color,opacity}
 *   focus.indicator.{color,thickness,outline.offset}
 *   dragged.container.elevation
 *
 * Input (107 rows): its own selected/unselected rows:
 *
 *   withAvatar.avatar.{size,shape}
 *   withAvatar.disabled.avatar.opacity
 *   container.{shape,height,elevation}
 *   unselected.outline.{color,width}
 *   unselected.focus.outline.color
 *   selected.container.color
 *   selected.outline.width
 *   {unselected,selected}.<hover|focus|pressed|dragged>.{labelText.color,stateLayer.{color,opacity}}
 *   labelText.{font,size,lineHeight,tracking,weight,type}
 *   withLeadingIcon.leadingIcon.size
 *   withTrailingIcon.trailingIcon.size
 *   with{Leading,Trailing}Icon.{selected,unselected}.{…Icon.color}
 *   with{Leading,Trailing}Icon.<hover|focus|pressed|dragged>.{selected,unselected}.{…Icon.color}
 *   disabled.unselected.outline.{color,opacity}
 *   disabled.selected.container.{color,opacity}
 *   disabled.labelText.{color,opacity}
 *   disabled.{leadingIcon,trailingIcon}.{color,opacity}
 *   focus.indicator.{color,thickness,outline.offset}
 *   dragged.container.elevation
 *
 * ## Rows NOT defined here (recorded in ./tokens.json)
 *
 * - EVERY set's `*.container.shadow-color` / `elevated.container.shadow-color`
 *   references `md.sys.color.shadow` — now a real role (neutral tone 0); the
 *   chip exposes no separate leaf, its shadow follows the tinted
 *   md.sys.elevation rows → `notExposed.shadowColor`.
 * - `container.surface-tint-layer.color` (assist/suggestion/filter) is
 *   hub-DEPRECATED ("surfaces no longer use surface-tint layers") and lives in
 *   git history.
 * - The hub's own deprecated/superseded rows → `deprecated.*`:
 *   filter `with-icon.{unselected,selected}.icon.color` (superseded by the
 *   leading/trailing rows) and the two "wrongly named" rows; input
 *   `outline.{color,width}`, `label-text.color`, the generic
 *   `{hover,focus,pressed,dragged}.{label-text,state-layer}` rows,
 *   `with-{leading,trailing}-icon.*.color` generics and
 *   `disabled.outline.{color,opacity}` (superseded by the selected/unselected
 *   rows). Listed with their values, never invented, never applied.
 *
 * ## Recorded borrows (see the JSON's apiMapping)
 *
 * - `selected` on assist/suggestion has NO rows of its own; the legacy "styles
 *   as a selected filter chip" borrow is KEPT, so those variants read the
 *   `filterChip` selected/unselected COLORS (container, outline width, label,
 *   icons, layers) while keeping their OWN flat/elevated form ladder (the
 *   borrow is color-only, as before).
 * - assist/suggestion define no trailing-icon rows; the API's general trailing
 *   slot (and the `onDelete` ✕ when those variants use it) reads the explicit
 *   COMPONENT-EXTENSION rows above (`withTrailingIcon.trailingIcon.*`).
 *
 * ## Unconsumed rows (transcribed, documented)
 *
 * - `dragged.*` on all four sets — nsh has no drag interaction; the rows stay
 *   addressable and are recorded under `notExposed.dragged`.
 * - `focus.indicator.*` — WIRED through the native outline channel
 *   (`chipFocusIndicator` → `outlineWidth/outlineColor/outlineOffset`): the
 *   pinned snapshots publish NO numeric thickness/offset (the sys rows are
 *   `null`), so the default draws no ring and the focus state layer stays the
 *   cue. A theme that assigns the two rows gets a real ring; nothing is
 *   invented (the Switch/Carousel precedent).
 * - `withAvatar.*` (input) — the backward-compatible API has no avatar slot →
 *   `notExposed.avatar`.
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contracts are declared BEFORE the defaults and the defaults
 * are checked as `ComponentDefaults<…>`; no public type ever comes from
 * `typeof`. Per-leaf typing: the outline leaves and every label color sit on
 * animatable View/Text slots → `AnimatedColor`; container fills (also the
 * `blend(...)` bases), icon paints (Canvas), and state-layer colors (fed to
 * `blend`/`withAlpha`/the ripple ink) → `StaticColor`; elevation rows →
 * `ElevationRow`; container shapes → `CornerToken`; lengths/opacities → plain
 * numbers. A disabled row keeps its hub color + opacity leaves SEPARATE; the
 * renderer composes `withAlpha(color, opacity)` at the consuming site, so both
 * leaves stay overridable.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/material-theme'
import type { CornerToken, TypeRole } from '../../foundation/theme'
import { colorRef, elevationRef as sharedElevationRef, typescaleRowFrom } from '../../foundation/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/component-tokens'
import { typeStyleFrom } from '../../foundation/theme'

/**
 * The hub's `md.comp.assist-chip`, camelCased. The registration key IS the
 * override address: `md.comp.assistChip.*`.
 */
export const ASSIST_CHIP_TOKEN_NAME = 'assistChip'
/** `md.comp.filter-chip` → `md.comp.filterChip.*`. */
export const FILTER_CHIP_TOKEN_NAME = 'filterChip'
/** `md.comp.input-chip` → `md.comp.inputChip.*`. */
export const INPUT_CHIP_TOKEN_NAME = 'inputChip'
/** `md.comp.suggestion-chip` → `md.comp.suggestionChip.*`. */
export const SUGGESTION_CHIP_TOKEN_NAME = 'suggestionChip'

/**
 * The hub's `label-text` TYPOGRAPHY row: its five columns plus the `type`
 * aggregate the renderer hands the Text. Every chip set prints the same
 * `label-large` row.
 */
export interface ChipLabelTextTokenContract {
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
export interface ChipStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number
}

/** `container.{shape,height}` — the 32dp corner-small frame (all four sets). */
export interface ChipContainerTokenContract {
  /** `md.sys.shape.corner.*` — resolved through `cornerRadius`. */
  readonly shape: CornerToken
  readonly height: number
}

/**
 * One outline row (`*.outline.{color,width}`): the borderColor slot + the
 * stroke width.
 */
export interface ChipOutlineTokenContract {
  /** The View `borderColor` slot (animatable). */
  readonly color: AnimatedColor
  readonly width: number
}

/**
 * The hub's `focus.indicator.*` rows. `null` thickness/offset = the pinned
 * sys rows publish no value → no ring is drawn.
 */
export interface ChipFocusIndicatorTokenContract {
  /** Static: the native static outline color slot. */
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/**
 * One disabled color + opacity pair: the renderer composes
 * `withAlpha(color, opacity)`, so both leaves stay overridable.
 */
export interface ChipDisabledColorTokenContract {
  /** Static: composed through `withAlpha` at the consuming site. */
  readonly color: StaticColor
  readonly opacity: number
}

/** One interaction row's label color (`<state>.label-text.color`). */
export interface ChipInteractionLabelTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
}

/** `md.comp.assistChip.*` — the Assist chip's PUBLIC value contract. */
export interface AssistChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: {
    readonly container: { readonly elevation: ElevationRow }
    readonly outline: ChipOutlineTokenContract
    readonly focus: { readonly outline: { readonly color: AnimatedColor } }
    readonly disabled: { readonly outline: ChipDisabledColorTokenContract }
  }
  readonly elevated: {
    readonly container: { readonly elevation: ElevationRow, readonly color: StaticColor }
    readonly hover: { readonly container: { readonly elevation: ElevationRow } }
    readonly focus: { readonly container: { readonly elevation: ElevationRow } }
    readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    readonly disabled: {
      readonly container: {
        readonly elevation: ElevationRow
        readonly color: StaticColor
        readonly opacity: number
      }
    }
  }
  readonly labelText: ChipLabelTextTokenContract & { readonly color: AnimatedColor }
  readonly withIcon: {
    readonly icon: { readonly size: number, readonly color: StaticColor }
    readonly hover: { readonly icon: { readonly color: StaticColor } }
    readonly focus: { readonly icon: { readonly color: StaticColor } }
    readonly pressed: { readonly icon: { readonly color: StaticColor } }
    readonly dragged: { readonly icon: { readonly color: StaticColor } }
    readonly disabled: { readonly icon: ChipDisabledColorTokenContract }
  }
  /**
   * COMPONENT EXTENSION: the API's general trailing slot; the hub publishes
   * no assist trailing-icon row.
   */
  readonly withTrailingIcon: {
    readonly trailingIcon: { readonly color: StaticColor }
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: { readonly labelText: ChipDisabledColorTokenContract }
  readonly hover: ChipInteractionLabelTokenContract & {
    readonly stateLayer: ChipStateLayerTokenContract
  }
  readonly focus: ChipInteractionLabelTokenContract & {
    readonly indicator: ChipFocusIndicatorTokenContract
    readonly stateLayer: ChipStateLayerTokenContract
  }
  readonly pressed: ChipInteractionLabelTokenContract & {
    readonly stateLayer: ChipStateLayerTokenContract
  }
  readonly dragged: ChipInteractionLabelTokenContract & {
    readonly container: { readonly elevation: ElevationRow }
    readonly stateLayer: ChipStateLayerTokenContract
  }
}

/**
 * `md.comp.suggestionChip.*` — the Suggestion chip's PUBLIC value contract.
 * Same rows as assist, but the hub names its leading slot
 * `with-leading-icon.leading-icon.*`.
 */
export interface SuggestionChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: AssistChipTokenContract['flat']
  readonly elevated: AssistChipTokenContract['elevated']
  readonly labelText: ChipLabelTextTokenContract & { readonly color: AnimatedColor }
  readonly withLeadingIcon: {
    readonly leadingIcon: { readonly size: number, readonly color: StaticColor }
    readonly hover: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly focus: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly pressed: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly dragged: { readonly leadingIcon: { readonly color: StaticColor } }
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  /** COMPONENT EXTENSION: the general trailing slot (no hub suggestion row). */
  readonly withTrailingIcon: AssistChipTokenContract['withTrailingIcon']
  readonly disabled: AssistChipTokenContract['disabled']
  readonly hover: AssistChipTokenContract['hover']
  readonly focus: AssistChipTokenContract['focus']
  readonly pressed: AssistChipTokenContract['pressed']
  readonly dragged: AssistChipTokenContract['dragged']
}

/** One selection state's interaction rows (`<selection>.<state>.*`). */
export interface ChipSelectionInteractionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly stateLayer: ChipStateLayerTokenContract
}

/** One selection state's full row set (filter). */
export interface FilterChipSelectionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly hover: ChipSelectionInteractionTokenContract
  readonly focus: ChipSelectionInteractionTokenContract
  readonly pressed: ChipSelectionInteractionTokenContract
  readonly dragged: ChipSelectionInteractionTokenContract
}

/** One selection state's icon rows (`with-leading-icon.<selection>.*`). */
export interface FilterChipLeadingIconRowTokenContract {
  readonly leadingIcon: { readonly color: StaticColor }
}

/** One selection state's trailing-icon rows. */
export interface FilterChipTrailingIconRowTokenContract {
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The four interaction states of one selection's icon row. */
export interface FilterChipIconInteractionTokenContract {
  readonly hover: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly focus: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly pressed: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly dragged: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
}

/** `md.comp.filterChip.*` — the Filter chip's PUBLIC value contract. */
export interface FilterChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: {
    readonly container: { readonly elevation: ElevationRow }
    readonly unselected: {
      readonly outline: ChipOutlineTokenContract
      readonly hover: { readonly container: { readonly elevation: ElevationRow } }
      readonly focus: {
        readonly outline: { readonly color: AnimatedColor }
        readonly container: { readonly elevation: ElevationRow }
      }
      readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    }
    readonly selected: {
      readonly container: { readonly color: StaticColor }
      readonly outline: { readonly width: number }
      readonly hover: { readonly container: { readonly elevation: ElevationRow } }
      readonly focus: { readonly container: { readonly elevation: ElevationRow } }
      readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    }
    readonly disabled: {
      readonly unselected: { readonly outline: ChipDisabledColorTokenContract }
      readonly selected: { readonly container: ChipDisabledColorTokenContract }
    }
  }
  readonly elevated: {
    readonly container: { readonly elevation: ElevationRow }
    readonly unselected: { readonly container: { readonly color: StaticColor } }
    readonly selected: { readonly container: { readonly color: StaticColor } }
    readonly hover: { readonly container: { readonly elevation: ElevationRow } }
    readonly focus: { readonly container: { readonly elevation: ElevationRow } }
    readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    readonly disabled: {
      readonly container: {
        readonly elevation: ElevationRow
        readonly color: StaticColor
        readonly opacity: number
      }
    }
  }
  readonly labelText: ChipLabelTextTokenContract
  readonly unselected: FilterChipSelectionTokenContract
  readonly selected: FilterChipSelectionTokenContract
  readonly withIcon: { readonly icon: { readonly size: number } }
  readonly withLeadingIcon: FilterChipIconInteractionTokenContract & {
    readonly selected: FilterChipLeadingIconRowTokenContract
    readonly unselected: FilterChipLeadingIconRowTokenContract
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  readonly withTrailingIcon: {
    readonly selected: FilterChipTrailingIconRowTokenContract
    readonly unselected: FilterChipTrailingIconRowTokenContract
    readonly hover: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly focus: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly pressed: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly dragged: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: { readonly labelText: ChipDisabledColorTokenContract }
  readonly focus: { readonly indicator: ChipFocusIndicatorTokenContract }
  readonly dragged: { readonly container: { readonly elevation: ElevationRow } }
}

/** One selection state's interaction rows (input). */
export interface InputChipSelectionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly hover: ChipSelectionInteractionTokenContract
  readonly focus: ChipSelectionInteractionTokenContract
  readonly pressed: ChipSelectionInteractionTokenContract
  readonly dragged: ChipSelectionInteractionTokenContract
}

/** One selection state's leading-icon rows. */
export interface InputChipLeadingIconRowTokenContract {
  readonly leadingIcon: { readonly color: StaticColor }
}

/** One selection state's trailing-icon rows. */
export interface InputChipTrailingIconRowTokenContract {
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The four interaction states of one selection's leading-icon row. */
export interface InputChipLeadingIconInteractionTokenContract {
  readonly hover: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly focus: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly pressed: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly dragged: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
}

/** The four interaction states of one selection's trailing-icon row. */
export interface InputChipTrailingIconInteractionTokenContract {
  readonly hover: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly focus: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly pressed: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly dragged: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
}

/** `md.comp.inputChip.*` — the Input chip's PUBLIC value contract. */
export interface InputChipTokenContract {
  readonly container: ChipContainerTokenContract & { readonly elevation: ElevationRow }
  readonly unselected: InputChipSelectionTokenContract & {
    readonly outline: ChipOutlineTokenContract
    readonly focus: ChipSelectionInteractionTokenContract & {
      readonly outline: { readonly color: AnimatedColor }
    }
  }
  readonly selected: InputChipSelectionTokenContract & {
    readonly container: { readonly color: StaticColor }
    readonly outline: { readonly width: number }
  }
  readonly labelText: ChipLabelTextTokenContract
  readonly withLeadingIcon: InputChipLeadingIconInteractionTokenContract & {
    readonly leadingIcon: { readonly size: number }
    readonly selected: InputChipLeadingIconRowTokenContract
    readonly unselected: InputChipLeadingIconRowTokenContract
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  readonly withTrailingIcon: InputChipTrailingIconInteractionTokenContract & {
    readonly trailingIcon: { readonly size: number }
    readonly selected: InputChipTrailingIconRowTokenContract
    readonly unselected: InputChipTrailingIconRowTokenContract
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: {
    readonly unselected: { readonly outline: ChipDisabledColorTokenContract }
    readonly selected: { readonly container: ChipDisabledColorTokenContract }
    readonly labelText: ChipDisabledColorTokenContract
    readonly leadingIcon: ChipDisabledColorTokenContract
    readonly trailingIcon: ChipDisabledColorTokenContract
  }
  readonly withAvatar: {
    readonly avatar: { readonly size: number, readonly shape: CornerToken | 'full' }
    readonly disabled: { readonly avatar: { readonly opacity: number } }
  }
  readonly focus: { readonly indicator: ChipFocusIndicatorTokenContract }
  readonly dragged: { readonly container: { readonly elevation: ElevationRow } }
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = {
  hover: 'hover',
  focus: 'focus',
  pressed: 'pressed',
  dragged: 'dragged',
} as const

/** The sys state-layer opacity row for one interaction. */
function stateOpacity(state: keyof typeof STATE_KEY) {
  return (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

/**
 * The sys focus-indicator rows (both `null` by default — no invented
 * numbers; a theme may assign them).
 */
const FOCUS_INDICATOR: ComponentDefaults<ChipFocusIndicatorTokenContract> = {
  color: colorRef('secondary'),
  thickness: md => md.sys.state.focusIndicator.thickness,
  outline: {
    offset: md => md.sys.state.focusIndicator.outerOffset,
  },
}

/**
 * The hub's `label-text.*` TYPOGRAPHY row: the five COLUMNS over the sys
 * `label-large` typescale row plus the `type` aggregate derived from exactly
 * those columns. Every chip set publishes the same row, so one builder serves
 * all four (each reads `comp.<name>.labelText`, its own tree).
 */
function LABEL_COLUMNS(comp: ComponentTokenNode) {
  return (comp as unknown as { labelText: TypeColumnNodes }).labelText
}

const LABEL_ROLE: TypeRole = 'labelLarge'

function labelTextColumns() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, LABEL_ROLE), LABEL_COLUMNS(comp))),
  }
}

/**
 * A reference to one sys elevation row (the levels this family's
 * own tables use).
 */
const elevationRef = (level: 'level0' | 'level1' | 'level2' | 'level4') => sharedElevationRef(level)

/** A plain-number literal is a token value; nothing to wrap. */

/** The two non-selectable sets' shared LENGTH / ELEVATION / SHAPE rows. */
const PLAIN_CONTAINER: ComponentDefaults<ChipContainerTokenContract> = {
  shape: 'small',
  height: 32,
}

/**
 * Assemble the assist/suggestion shared `flat` rows (identical shapes and
 * VALUES — the outline/interaction colors differ only where the set's own
 * contract says so; see the two defaults below).
 */
function plainFlatTail() {
  return {
    disabled: {
      // on-surface @0.12 — the hub keeps color + opacity on two rows.
      outline: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  }
}

/**
 * The elevated container's hover/focus/pressed elevation rows (identical in
 * assist and suggestion).
 */
function plainElevatedTail() {
  return {
    hover: {
      container: {
        elevation: elevationRef('level2'),
      },
    },
    focus: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    pressed: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    disabled: {
      container: {
        // level0 + on-surface @0.12 (the shadow row is dropped).
        elevation: elevationRef('level0'),
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  }
}

/**
 * `md.comp.assistChip.*` — the Assist chip's token definitions, checked
 * against the contract above.
 */
export const ASSIST_CHIP_TOKENS: ComponentDefaults<AssistChipTokenContract> = {
  container: PLAIN_CONTAINER,
  flat: {
    // md.comp.assist-chip.flat.container.elevation = level0.
    container: {
      elevation: elevationRef('level0'),
    },
    // md.comp.assist-chip.flat.outline.{color,width} — the Aug 2024 stroke
    // update: OUTLINE-VARIANT, not outline.
    outline: {
      color: colorRef('outlineVariant'),
      width: 1,
    },
    // md.comp.assist-chip.flat.focus.outline.color = on-surface.
    focus: {
      outline: {
        color: colorRef('onSurface'),
      },
    },
    ...plainFlatTail(),
  },
  elevated: {
    container: {
      elevation: elevationRef('level1'),
      color: colorRef('surfaceContainerLow'),
    },
    ...plainElevatedTail(),
  },
  labelText: {
    ...labelTextColumns(),
    // md.comp.assist-chip.label-text.color = on-surface.
    color: colorRef('onSurface'),
  },
  withIcon: {
    // md.comp.assist-chip.with-icon.icon.{size,color}
    icon: {
      size: 18,
      color: colorRef('primary'),
    },
    hover: {
      icon: {
        color: colorRef('primary'),
      },
    },
    focus: {
      icon: {
        color: colorRef('primary'),
      },
    },
    pressed: {
      icon: {
        color: colorRef('primary'),
      },
    },
    dragged: {
      icon: {
        color: colorRef('primary'),
      },
    },
    // md.comp.assist-chip.with-icon.disabled.icon.{color,opacity}
    disabled: {
      icon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  // COMPONENT EXTENSION (no hub assist trailing-icon row): the legacy
  // on-surface-variant slot, kept for the API's general trailing icon.
  withTrailingIcon: {
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  // md.comp.assist-chip.disabled.label-text.{color,opacity}
  disabled: {
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  // md.comp.assist-chip.hover.*
  hover: {
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('hover'),
    },
  },
  // md.comp.assist-chip.focus.*
  focus: {
    indicator: FOCUS_INDICATOR,
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('focus'),
    },
  },
  // md.comp.assist-chip.pressed.*
  pressed: {
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('pressed'),
    },
  },
  // md.comp.assist-chip.dragged.* (no drag API — transcribed, not applied).
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
    labelText: {
      color: colorRef('onSurface'),
    },
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: stateOpacity('dragged'),
    },
  },
}

/**
 * `md.comp.suggestionChip.*` — the Suggestion chip's token definitions
 * (assist's shape with on-surface-VARIANT content and the
 * `with-leading-icon.leading-icon.*` slot names).
 */
export const SUGGESTION_CHIP_TOKENS: ComponentDefaults<SuggestionChipTokenContract> = {
  container: PLAIN_CONTAINER,
  flat: {
    container: {
      elevation: elevationRef('level0'),
    },
    outline: {
      color: colorRef('outlineVariant'),
      width: 1,
    },
    // md.comp.suggestion-chip.flat.focus.outline.color = on-surface-variant.
    focus: {
      outline: {
        color: colorRef('onSurfaceVariant'),
      },
    },
    ...plainFlatTail(),
  },
  elevated: {
    container: {
      elevation: elevationRef('level1'),
      color: colorRef('surfaceContainerLow'),
    },
    ...plainElevatedTail(),
  },
  labelText: {
    ...labelTextColumns(),
    // md.comp.suggestion-chip.label-text.color = on-surface-variant.
    color: colorRef('onSurfaceVariant'),
  },
  withLeadingIcon: {
    // md.comp.suggestion-chip.with-leading-icon.leading-icon.{size,color}
    leadingIcon: {
      size: 18,
      color: colorRef('primary'),
    },
    hover: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    focus: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    pressed: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    dragged: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  // COMPONENT EXTENSION (no hub suggestion trailing row).
  withTrailingIcon: {
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  disabled: {
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  hover: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('hover'),
    },
  },
  focus: {
    indicator: FOCUS_INDICATOR,
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('focus'),
    },
  },
  pressed: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('pressed'),
    },
  },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
      opacity: stateOpacity('dragged'),
    },
  },
}

/**
 * The filter set's per-selection interaction rows: the PRESSED rows swap
 * (unselected pressed layers on-secondary-container, selected pressed on
 * on-surface-variant), and every interaction keeps its own label color.
 */
function filterSelectionRows(selection: 'unselected' | 'selected') {
  const label = selection === 'unselected'
    ? 'onSurfaceVariant'
    : 'onSecondaryContainer'
  const pressLayer = selection === 'unselected'
    ? 'onSecondaryContainer'
    : 'onSurfaceVariant'
  return {
    labelText: {
      color: colorRef(label),
    },
    hover: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('hover'),
      },
    },
    focus: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('focus'),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(pressLayer),
        opacity: stateOpacity('pressed'),
      },
    },
    dragged: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('dragged'),
      },
    },
  } as const
}

/**
 * One filter leading-icon interaction block: unselected = PRIMARY, selected =
 * on-secondary-container.
 */
function filterLeadingIconInteraction() {
  return {
    selected: {
      leadingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
  } as const
}

/**
 * One filter trailing-icon interaction block: unselected =
 * on-surface-variant, selected = on-secondary-container.
 */
function filterTrailingIconInteraction() {
  return {
    selected: {
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      trailingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

/** `md.comp.filterChip.*` — the Filter chip's token definitions. */
export const FILTER_CHIP_TOKENS: ComponentDefaults<FilterChipTokenContract> = {
  container: PLAIN_CONTAINER,
  flat: {
    // md.comp.filter-chip.flat.container.elevation = level0 (the unselected
    // rest row; the selected rest elevation is the same level0 row).
    container: {
      elevation: elevationRef('level0'),
    },
    unselected: {
      outline: {
        color: colorRef('outlineVariant'),
        width: 1,
      },
      hover: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
      focus: {
        // md.comp.filter-chip.flat.unselected.focus.outline.color
        outline: {
          color: colorRef('onSurfaceVariant'),
        },
        container: {
          elevation: elevationRef('level0'),
        },
      },
      pressed: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
    },
    selected: {
      // md.comp.filter-chip.flat.selected.container.color
      container: {
        color: colorRef('secondaryContainer'),
      },
      // md.comp.filter-chip.flat.selected.outline.width = 0.
      outline: { width: 0 },
      // The selected flat chip's HOVER row lifts to level1.
      hover: {
        container: {
          elevation: elevationRef('level1'),
        },
      },
      focus: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
      pressed: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
    },
    disabled: {
      unselected: {
        outline: {
          color: colorRef('onSurface'),
          opacity: 0.12,
        },
      },
      selected: {
        container: {
          color: colorRef('onSurface'),
          opacity: 0.12,
        },
      },
    },
  },
  elevated: {
    container: {
      elevation: elevationRef('level1'),
    },
    unselected: {
      container: {
        color: colorRef('surfaceContainerLow'),
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
      },
    },
    hover: {
      container: {
        elevation: elevationRef('level2'),
      },
    },
    focus: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    pressed: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    disabled: {
      container: {
        elevation: elevationRef('level0'),
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  },
  labelText: labelTextColumns(),
  unselected: filterSelectionRows('unselected'),
  selected: filterSelectionRows('selected'),
  withIcon: {
    icon: { size: 18 },
  },
  withLeadingIcon: {
    ...filterLeadingIconInteraction(),
    hover: filterLeadingIconInteraction(),
    focus: filterLeadingIconInteraction(),
    pressed: filterLeadingIconInteraction(),
    dragged: filterLeadingIconInteraction(),
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  withTrailingIcon: {
    ...filterTrailingIconInteraction(),
    hover: filterTrailingIconInteraction(),
    focus: filterTrailingIconInteraction(),
    pressed: filterTrailingIconInteraction(),
    dragged: filterTrailingIconInteraction(),
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  disabled: {
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  focus: { indicator: FOCUS_INDICATOR },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
  },
}

/**
 * One input selection's interaction rows (NO pressed swap — hover/focus/
 * pressed all agree with the selection's own row).
 */
function inputSelectionRows(selection: 'unselected' | 'selected') {
  const label = selection === 'unselected'
    ? 'onSurfaceVariant'
    : 'onSecondaryContainer'
  return {
    labelText: {
      color: colorRef(label),
    },
    hover: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('hover'),
      },
    },
    focus: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('focus'),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('pressed'),
      },
    },
    dragged: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('dragged'),
      },
    },
  } as const
}

/**
 * One input leading-icon interaction block: unselected =
 * on-surface-variant, selected = PRIMARY (the icon stays mounted and
 * recolors — no check swap).
 */
function inputLeadingIconInteraction() {
  return {
    selected: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    unselected: {
      leadingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

/**
 * One input trailing-icon interaction block: unselected =
 * on-surface-variant, selected = on-secondary-container.
 */
function inputTrailingIconInteraction() {
  return {
    selected: {
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      trailingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

/** `md.comp.inputChip.*` — the Input chip's token definitions. */
export const INPUT_CHIP_TOKENS: ComponentDefaults<InputChipTokenContract> = {
  container: {
    ...PLAIN_CONTAINER,
    // md.comp.input-chip.container.elevation = level0 (input has NO elevated
    // set, so this is the only elevation row).
    elevation: elevationRef('level0'),
  },
  unselected: {
    ...inputSelectionRows('unselected'),
    outline: {
      color: colorRef('outlineVariant'),
      width: 1,
    },
    focus: {
      ...inputSelectionRows('unselected').focus,
      // md.comp.input-chip.unselected.focus.outline.color
      outline: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  },
  selected: {
    ...inputSelectionRows('selected'),
    container: {
      color: colorRef('secondaryContainer'),
    },
    outline: { width: 0 },
  },
  labelText: labelTextColumns(),
  withLeadingIcon: {
    ...inputLeadingIconInteraction(),
    leadingIcon: { size: 18 },
    hover: inputLeadingIconInteraction(),
    focus: inputLeadingIconInteraction(),
    pressed: inputLeadingIconInteraction(),
    dragged: inputLeadingIconInteraction(),
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  withTrailingIcon: {
    ...inputTrailingIconInteraction(),
    trailingIcon: { size: 18 },
    hover: inputTrailingIconInteraction(),
    focus: inputTrailingIconInteraction(),
    pressed: inputTrailingIconInteraction(),
    dragged: inputTrailingIconInteraction(),
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  disabled: {
    unselected: {
      outline: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
    selected: {
      container: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    leadingIcon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    trailingIcon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  withAvatar: {
    // md.comp.input-chip.with-avatar.avatar.{size,shape}
    avatar: { size: 24, shape: 'full' },
    disabled: {
      avatar: { opacity: 0.38 },
    },
  },
  focus: { indicator: FOCUS_INDICATOR },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
  },
}
