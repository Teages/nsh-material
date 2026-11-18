/**
 * The Switch's component tokens (`md.comp.switch.*`), following the hub's own
 * row names (multi-word ids camelCased, `state-layer` → `stateLayer`,
 * `with-icon` → `withIcon`).
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Switch.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SwitchTokens.kt
 *
 * Override paths:
 *
 *   md.comp.switch.track.{height,width,shape,outline.width}
 *   md.comp.switch.stateLayer.{size,shape}
 *   md.comp.switch.handle.shape
 *   md.comp.switch.<unselected|selected|withIcon|pressed>.handle.{height,width}
 *   md.comp.switch.<selected|unselected>.icon.{size,color}
 *   md.comp.switch.<selected|unselected>.track.color
 *   md.comp.switch.unselected.track.outline.color
 *   md.comp.switch.<selected|unselected>.handle.color
 *   md.comp.switch.<selected|unselected>.<hover|focus|pressed>.
 *       {icon.color,track.color,track.outline.color,handle.color,
 *        stateLayer.{color,opacity}}
 *   md.comp.switch.disabled.track.opacity
 *   md.comp.switch.disabled.<selected|unselected>.{icon,track,handle}…
 *   md.comp.switch.focus.indicator.{color,thickness,offset}
 *
 * Enabled handle and outline colors land only in View `backgroundColor`/
 * `borderColor` (`AnimatedColor`); track containers, icon colors and state
 * layers stay `StaticColor` because they feed `blend`/`withAlpha`, the ripple
 * ink and the Icon's Canvas paint. The focus indicator's sys thickness/offset
 * are null in the pinned snapshot; the renderer falls back to the specs.md
 * 3dp thickness and 2dp outer offset.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import { colorRef as sharedColorRef } from '../../foundation/token/component-refs'

/** One interaction row (hover/focus/pressed). */
export interface SwitchInteractionTokenContract {
  /** The state icons' color — Icon's static Canvas paint. */
  icon: { color: StaticColor }
  /** Static: the track also feeds the hover/focus `blend(...)` composite. */
  track: { color: StaticColor, outline: { color: AnimatedColor | null } }
  /** The handle child's `backgroundColor` (animated-capable). */
  handle: { color: AnimatedColor }
  /** Static: `blend`/`withAlpha`/the ink. */
  stateLayer: { color: StaticColor, opacity: number }
}

/** An enabled side (selected or unselected). */
export interface SwitchEnabledTokenContract {
  icon: { size: number, color: StaticColor }
  track: { color: StaticColor, outline: { color: AnimatedColor | null } }
  handle: { height: number, width: number, color: AnimatedColor }
  hover: SwitchInteractionTokenContract
  focus: SwitchInteractionTokenContract
  pressed: SwitchInteractionTokenContract
}

/**
 * A disabled side: the hub's split color + opacity rows. The outline is
 * `StaticColor` because the resolver composites the shared track opacity
 * into it (`withAlpha`) before painting the track's `borderColor`.
 */
export interface SwitchDisabledTokenContract {
  icon: { color: StaticColor, opacity: number }
  track: { color: StaticColor, outline: { color: StaticColor | null } }
  handle: { color: StaticColor, opacity: number }
}

/**
 * A corner row that may also be the pill alias (`corner.full`): the track,
 * state layer and handle are all corner-full in the hub set.
 */
type SwitchCorner = CornerToken | 'full'

/** `md.comp.switch.*` — the Switch's token contract. */
export interface SwitchTokenContract {
  track: { height: number, width: number, shape: SwitchCorner, outline: { width: number } }
  stateLayer: { size: number, shape: SwitchCorner }
  handle: { shape: SwitchCorner }
  withIcon: { handle: { height: number, width: number } }
  pressed: { handle: { height: number, width: number } }
  selected: SwitchEnabledTokenContract
  unselected: SwitchEnabledTokenContract
  disabled: {
    /**
     * The hub's SHARED track-opacity row, applied to the side's track color
     * and (androidx) the unselected outline.
     */
    track: { opacity: number }
    selected: SwitchDisabledTokenContract
    unselected: SwitchDisabledTokenContract
  }
  focus: {
    indicator: {
      color: StaticColor
      /**
       * null: the pinned sys row has no numeric value. The renderer then
       * uses the specs.md 3dp thickness / 2dp outer offset.
       */
      thickness: number | null
      offset: number | null
    }
  }
}

/**
 * A reference to one system color role. The shared helper is the
 * implementation; the parameter keeps this family's own role set.
 */
function colorRef(role:
  | 'primary'
  | 'onPrimary'
  | 'primaryContainer'
  | 'onSurface'
  | 'onSurfaceVariant'
  | 'outline'
  | 'surface'
  | 'surfaceContainerHighest'
  | 'secondary') {
  return sharedColorRef(role)
}

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

type InteractionName = keyof typeof STATE_KEY

/** One interaction row from the side's rest colors. */
function interaction(
  side: {
    icon: 'primary' | 'surfaceContainerHighest'
    track: 'primary' | 'surfaceContainerHighest'
    outline: 'outline' | null
    handle: 'primaryContainer' | 'onSurfaceVariant'
    stateLayer: 'primary' | 'onSurface'
  },
  state: InteractionName,
): ComponentDefaults<SwitchInteractionTokenContract> {
  return {
    icon: {
      color: colorRef(side.icon),
    },
    track: {
      color: colorRef(side.track),
      outline: {
        color: side.outline === null
          ? null
          : colorRef(side.outline),
      },
    },
    handle: {
      color: colorRef(side.handle),
    },
    stateLayer: {
      color: colorRef(side.stateLayer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/**
 * One enabled side, with the same colors across its three interaction rows
 * (only the sys opacity changes; every per-state row stays addressable).
 */
function enabledSide(input: {
  icon: 'primary' | 'surfaceContainerHighest'
  track: 'primary' | 'surfaceContainerHighest'
  outline: 'outline' | null
  handleRest: 'onPrimary' | 'outline'
  handleInteraction: 'primaryContainer' | 'onSurfaceVariant'
  stateLayer: 'primary' | 'onSurface'
  height: number
  width: number
}): ComponentDefaults<SwitchEnabledTokenContract> {
  const base = {
    icon: input.icon,
    track: input.track,
    outline: input.outline,
    stateLayer: input.stateLayer,
  } as const
  return {
    icon: {
      size: 16,
      color: colorRef(input.icon),
    },
    track: {
      color: colorRef(input.track),
      outline: {
        color: input.outline === null
          ? null
          : colorRef(input.outline),
      },
    },
    handle: {
      height: input.height,
      width: input.width,
      color: colorRef(input.handleRest),
    },
    hover: interaction({ ...base, handle: input.handleInteraction }, 'hover'),
    focus: interaction({ ...base, handle: input.handleInteraction }, 'focus'),
    pressed: interaction({ ...base, handle: input.handleInteraction }, 'pressed'),
  }
}

/**
 * `md.comp.switch.*` — the Switch's token definitions, CHECKED against the
 * contract above.
 */
export const SWITCH_TOKENS: ComponentDefaults<SwitchTokenContract> = {
  track: {
    height: 32,
    width: 52,
    shape: 'full',
    outline: { width: 2 },
  },
  stateLayer: { size: 40, shape: 'full' },
  handle: { shape: 'full' },
  withIcon: {
    handle: { height: 24, width: 24 },
  },
  pressed: {
    handle: { height: 28, width: 28 },
  },
  selected: enabledSide({
    icon: 'primary',
    track: 'primary',
    outline: null,
    handleRest: 'onPrimary',
    handleInteraction: 'primaryContainer',
    stateLayer: 'primary',
    height: 24,
    width: 24,
  }),
  unselected: enabledSide({
    icon: 'surfaceContainerHighest',
    track: 'surfaceContainerHighest',
    outline: 'outline',
    handleRest: 'outline',
    handleInteraction: 'onSurfaceVariant',
    stateLayer: 'onSurface',
    height: 16,
    width: 16,
  }),
  disabled: {
    track: { opacity: 0.12 },
    selected: {
      icon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
      track: {
        color: colorRef('onSurface'),
        outline: { color: null },
      },
      handle: {
        color: colorRef('surface'),
        opacity: 1,
      },
    },
    unselected: {
      icon: {
        color: colorRef('surfaceContainerHighest'),
        opacity: 0.38,
      },
      track: {
        color: colorRef('surfaceContainerHighest'),
        outline: {
          color: colorRef('onSurface'),
        },
      },
      handle: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  focus: {
    indicator: {
      color: colorRef('secondary'),
      // Pinned `md.sys.state.focusIndicator` rows are null. specs.md resolves
      // them to 3dp / 2dp; the renderer applies that fallback (FOCUS_RING_*).
      thickness: md => md.sys.state.focusIndicator.thickness,
      offset: md => md.sys.state.focusIndicator.outerOffset,
    },
  },
}
