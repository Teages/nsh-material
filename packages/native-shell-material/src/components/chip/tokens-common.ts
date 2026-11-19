/**
 * The Chip family's shared token vocabulary: the row contracts every set composes and the definition
 * helpers the four value tables are built from.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { colorRef, columnsAt, elevationRef as sharedElevationRef, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/**
 * The hub's `label-text` row: five columns plus the `type` aggregate the renderer hands the Text
 * (every chip set prints label-large).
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

/** One outline row: the `borderColor` slot and the stroke width. */
export interface ChipOutlineTokenContract {
  /** The View `borderColor` slot (animatable). */
  readonly color: AnimatedColor
  readonly width: number
}

/**
 * The hub's `focus.indicator.*` rows. A `null` thickness/offset means the pinned sys rows publish no
 * value; the renderer falls back to the specs.md 3dp / 2dp.
 */
export interface ChipFocusIndicatorTokenContract {
  /** Static: the native static outline color slot. */
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** One disabled colour + opacity pair (composed with `withAlpha` at the consuming site). */
export interface ChipDisabledColorTokenContract {
  /** Static: composed through `withAlpha` at the consuming site. */
  readonly color: StaticColor
  readonly opacity: number
}

/** One interaction row's label color (`<state>.label-text.color`). */
export interface ChipInteractionLabelTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
}

/** One selection state's interaction rows (`<selection>.<state>.*`). */
export interface ChipSelectionInteractionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly stateLayer: ChipStateLayerTokenContract
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = {
  hover: 'hover',
  focus: 'focus',
  pressed: 'pressed',
  dragged: 'dragged',
} as const

/** The sys state-layer opacity row for one interaction. */
export function stateOpacity(state: keyof typeof STATE_KEY) {
  return (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity
}

/** The sys focus-indicator rows (both `null` by default — no invented numbers; a theme may assign them). */
export const FOCUS_INDICATOR: ComponentDefaults<ChipFocusIndicatorTokenContract> = {
  color: colorRef('secondary'),
  thickness: md => md.sys.state.focusIndicator.thickness,
  outline: {
    offset: md => md.sys.state.focusIndicator.outerOffset,
  },
}

/** The hub's `label-text.*` row: the five columns over label-large plus the derived `type` aggregate. */
const LABEL_COLUMNS = columnsAt('labelText')

const LABEL_ROLE: TypeRole = 'labelLarge'

export function labelTextColumns() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, LABEL_ROLE).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, LABEL_ROLE), LABEL_COLUMNS(comp))),
  }
}

/** One sys elevation row from the levels this family's tables use. */
export const elevationRef = (level: 'level0' | 'level1' | 'level2' | 'level4') => sharedElevationRef(level)

/** The two non-selectable sets' shared LENGTH / ELEVATION / SHAPE rows. */
export const PLAIN_CONTAINER: ComponentDefaults<ChipContainerTokenContract> = {
  shape: 'small',
  height: 32,
}

/** The assist/suggestion shared `flat.disabled` row. */
export function plainFlatTail() {
  return {
    disabled: {
      outline: {
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  }
}

/** The elevated container's interaction elevation rows (assist and suggestion alike). */
export function plainElevatedTail() {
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
        elevation: elevationRef('level0'),
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  }
}
