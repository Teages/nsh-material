/**
 * The toolbar token CONTRACTS: the docked/floating color sets, the attached FAB and the shared
 * label row, as the public value types both toolbar families read.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DockedToolbar.kt,FloatingToolbar.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {DockedToolbarTokens.kt,FloatingToolbarTokens.kt}
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'

/** The hub's namespace: the registration key is the override address (`md.comp.toolbar.*`). */
export const TOOLBAR_TOKEN_NAME = 'toolbar'

/** The house label TYPOGRAPHY row: five columns plus the `type` aggregate. */
export interface ToolbarLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/** One interaction row's state-layer color (the selected group shares the unselected opacity row). */
export interface ToolbarStateLayerTokenContract {
  readonly color: StaticColor
}

export interface ToolbarInteractionStateLayerTokenContract
  extends ToolbarStateLayerTokenContract {
  readonly opacity: number
}

export interface ToolbarInteractionTokenContract {
  readonly stateLayer: ToolbarInteractionStateLayerTokenContract
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
}

/** One interaction row under `selected` (the opacity lives on the shared unselected row). */
export interface ToolbarSelectedInteractionTokenContract {
  readonly stateLayer: ToolbarStateLayerTokenContract
  readonly icon: { readonly color: StaticColor }
  readonly labelText: { readonly color: StaticColor }
}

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
    readonly color: AnimatedColor
    readonly shape: CornerToken | 'full'
  }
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

export interface ToolbarFloatingTokenContract {
  readonly horizontal: {
    readonly container: { readonly height: number, readonly externalSpace: number }
  }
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
