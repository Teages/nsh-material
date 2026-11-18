/**
 * The Segmented Button's component tokens (`md.comp.outlinedSegmentedButton.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 *
 * NOTE: the hub ships ONE token set, `md.comp.outlined-segmented-button`; the
 * registration name camelCases the multi-word namespace.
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

/** The disabled content opacity (0.38), in the composed color and the opacity leaf. */
const DISABLED_CONTENT_OPACITY = 0.38

/** The disabled outline opacity (0.12). */
const DISABLED_OUTLINE_OPACITY = 0.12

export interface SegmentedButtonInteractionTokenContract {
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor }
}

/** One selection state's enabled rows; `container.color: null` is the unselected transparent row. */
export interface SegmentedButtonStateTokenContract {
  readonly container: { readonly color: StaticColor | null }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  readonly hover: SegmentedButtonInteractionTokenContract
  readonly focus: SegmentedButtonInteractionTokenContract
  readonly pressed: SegmentedButtonInteractionTokenContract
}

export interface SegmentedButtonDisabledTokenContract {
  readonly outline: { readonly color: StaticColor, readonly opacity: number }
  readonly labelText: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor, readonly opacity: number }
  /** androidx extension: the selected segment keeps secondary-container; the hub has no row. */
  readonly container: { readonly color: StaticColor | null }
}

export interface SegmentedButtonTokenContract {
  readonly container: {
    readonly height: number
    /** The hub's `md.sys.shape.corner.full` resolved against the container height. */
    readonly shape: number
  }
  readonly withIcon: { readonly icon: { readonly size: number } }
  readonly outline: { readonly color: AnimatedColor, readonly width: number }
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

function labelColumns(role: TypeRole) {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, role).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, role).weight,
  }
}

/** One enabled selection row's colors; every interaction row repeats the rest colors. */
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

/** `md.comp.outlinedSegmentedButton.*` — the token definitions, checked against the contract. */
export const SEGMENTED_BUTTON_TOKENS: ComponentDefaults<SegmentedButtonTokenContract> = {
  container: {
    height: 40,
    // full = half the container's smaller side, so a height override flows in.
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
      // The pinned snapshots publish no numeric thickness/offset (null defaults).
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
