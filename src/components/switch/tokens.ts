/**
 * The Switch's component tokens (`md.comp.switch.*`).
 *
 * The DEFINITIONS follow the hub's own row names. Multi-word hub ids are
 * camelCased (`state-layer` → `stateLayer`, `with-icon` → `withIcon`):
 *
 *   md.comp.switch.track.{height,width,shape,outline.width}
 *   md.comp.switch.state-layer.{size,shape}
 *   md.comp.switch.handle.shape
 *   md.comp.switch.<unselected|selected|with-icon|pressed>.handle.{height,width}
 *   md.comp.switch.<selected|unselected>.icon.{size,color}
 *   md.comp.switch.<selected|unselected>.track.color
 *   md.comp.switch.unselected.track.outline.color
 *   md.comp.switch.<selected|unselected>.handle.color
 *   md.comp.switch.<selected|unselected>.<hover|focus|pressed>.
 *       {icon.color, track.color, track.outline.color,
 *        handle.color, stateLayer.{color,opacity}}
 *   md.comp.switch.disabled.track.opacity
 *   md.comp.switch.disabled.<selected|unselected>.{icon,track,handle}…
 *   md.comp.switch.focus.indicator.{color,thickness,offset}
 *
 * ## Where the tables come from
 *
 * Hub `components/switch/specs.md` snapshot 2026-05-21, cross-checked against
 * androidx material3 `tokens/SwitchTokens.kt` v0_210 + `Switch.kt`. The hub
 * wins on conflicts; deltas are recorded:
 *
 * - **selected**: `primary` track, NO outline (the set has no selected
 *   outline row; androidx draws it transparent), an on-primary handle that
 *   swaps to primary-container on interaction, and a primary icon + state
 *   layer.
 * - **selected icon color**: the hub says `primary`; androidx
 *   `SelectedIconColor` is on-primary-container. The hub wins (recorded).
 * - **unselected**: surface-container-highest track with an outline border,
 *   an outline handle swapping to on-surface-variant, a
 *   surface-container-highest icon and an on-surface state layer.
 * - **disabled** uses the hub's SHARED `disabled.track.opacity` (0.12) over
 *   the per-side track colors; the handle and icon colors carry their own
 *   per-side opacity rows (selected handle 1, unselected handle 0.38, both
 *   icons 0.38). The unselected disabled outline composites the shared track
 *   opacity (androidx applied — the hub prints only the color row).
 * - **focus.indicator.{thickness,offset}** reference sys rows whose numeric
 *   values are absent from both snapshots (sys.json records the same gap), so
 *   they resolve `null`; the focus INDICATOR is therefore not rendered (the
 *   focus state layer is — the library-wide rule). The color row is live.
 *
 * Deprecated prior-design rows (`handle.shadow-color`, `handle.elevation`,
 * bare `handle.height/width`, `disabled.handle.opacity/elevation`) are NOT
 * published: the hub marks the whole block superseded and the new design has
 * no consumer for them. They stay recorded in ./tokens.json's notExposed.
 *
 * ## Leaf contracts
 *
 * `SwitchTokenContract` below (declared BEFORE the defaults) is the per-leaf
 * slot classification. Enabled handle and outline colors land only in the
 * handle/track View `backgroundColor`/`borderColor` (`AnimatedColor`). Track
 * containers, icon colors and state layers stay `StaticColor`: they feed the
 * `blend(...)` composites, `withAlpha`, the ripple ink and the Icon's static
 * Canvas paint. Disabled rows are `StaticColor` because the resolver composes
 * `withAlpha(color, opacity)` before painting.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/component-tokens'
import type { CornerToken } from '../../foundation/theme'
import { colorRef as sharedColorRef } from '../../foundation/component-refs'
import data from './tokens.json'

/** The non-color geometry in ./tokens.json (the single numeric source). */
interface SwitchGeometryData {
  track: { width: number, height: number, outlineWidth: number, shape: CornerToken }
  handle: {
    unselected: number
    selected: number
    withIcon: number
    pressed: number
    shape: CornerToken
  }
  stateLayer: { size: number, shape: CornerToken }
  icon: { size: number }
}

const GEOMETRY = data as unknown as SwitchGeometryData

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

/** `md.comp.switch.*` — the Switch's token contract. */
export interface SwitchTokenContract {
  track: { height: number, width: number, shape: CornerToken, outline: { width: number } }
  stateLayer: { size: number, shape: CornerToken }
  handle: { shape: CornerToken }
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
      /** null: the sys row has no numeric value in either snapshot. */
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
      size: GEOMETRY.icon.size,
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
    height: GEOMETRY.track.height,
    width: GEOMETRY.track.width,
    shape: GEOMETRY.track.shape,
    outline: { width: GEOMETRY.track.outlineWidth },
  },
  stateLayer: { size: GEOMETRY.stateLayer.size, shape: GEOMETRY.stateLayer.shape },
  handle: { shape: GEOMETRY.handle.shape },
  withIcon: {
    handle: { height: GEOMETRY.handle.withIcon, width: GEOMETRY.handle.withIcon },
  },
  pressed: {
    handle: { height: GEOMETRY.handle.pressed, width: GEOMETRY.handle.pressed },
  },
  selected: enabledSide({
    icon: 'primary',
    track: 'primary',
    outline: null,
    handleRest: 'onPrimary',
    handleInteraction: 'primaryContainer',
    stateLayer: 'primary',
    height: GEOMETRY.handle.selected,
    width: GEOMETRY.handle.selected,
  }),
  unselected: enabledSide({
    icon: 'surfaceContainerHighest',
    track: 'surfaceContainerHighest',
    outline: 'outline',
    handleRest: 'outline',
    handleInteraction: 'onSurfaceVariant',
    stateLayer: 'onSurface',
    height: GEOMETRY.handle.unselected,
    width: GEOMETRY.handle.unselected,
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
      thickness: null,
      offset: null,
    },
  },
}
