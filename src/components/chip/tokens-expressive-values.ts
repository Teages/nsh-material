/**
 * `md.comp.chips.*`: the M3 Expressive chips set's value table (the 58 published rows).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-design/tokens/data/chips.json (`md.comp.chips`, 58 rows)
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 *
 * NOTE (what reads what): the renderer reads the shape ladder (`unselected` / `selected` /
 * `pressed.container.shape` and the avatar pill), the pressed-shape spring
 * (`pressed.container.shapeMotion`), the element gap (`gap.horizontal`), the focus indicator
 * (`focused.indicator.*`) and the unselected leading-icon colour. The rest is DECLARED for the
 * override surface and stays unread: the sizes, the label type and the edge paddings repeat the
 * baseline sets' rows the chip keeps reading (`input.padding.*` is the one that differs: 12dp);
 * `hovered.container.elevation` (level1 for a flat chip), the unselected pressed state layer (no
 * swap), the disabled opacities (0.1) and `state-layer.opacity` are transcribed as published,
 * while the pinned reference implementation keeps the baseline rows for them (a tonal chip copies
 * ONE colour row, the leading icon — Chip.kt `defaultTonalFilterChipColors`); `dragged.*` has no
 * consumer (nsh has no drag interaction).
 * NOTE: the padding rows are the TOKEN table's. specs.md's Expressive measurements column says
 * 4dp for the padding with an icon where `with-leading-icon.padding.leading` (and Compose's
 * `PaddingLeadingWithLeadingIcon`) say 8dp; the row is transcribed as published.
 * NOTE: `md.sys.state.disabled.state-layer-opacity` is not a sys row here — the disabled rows
 * carry the published 0.38, as the four baseline sets do.
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ExpressiveChipTokenContract } from './tokens-expressive'
import { colorRef } from '../../foundation/token/component-refs'
import {
  elevationRef,
  FOCUS_INDICATOR,
  labelTextColumns,
  stateOpacity,
} from './tokens-common'

/** `md.comp.chips.*`: the M3 Expressive chips set's token definitions. */
export const EXPRESSIVE_CHIP_TOKENS: ComponentDefaults<ExpressiveChipTokenContract> = {
  container: {
    height: 32,
    elevation: elevationRef('level0'),
  },
  padding: {
    vertical: md => md.sys.measurement.space75,
  },
  gap: {
    horizontal: md => md.sys.measurement.space50,
  },
  filter: {
    padding: {
      leading: md => md.sys.measurement.space200,
      trailing: md => md.sys.measurement.space200,
    },
    elevated: {
      container: {
        elevation: elevationRef('level1'),
      },
      unselected: {
        container: {
          color: colorRef('surfaceContainerLow'),
        },
        outline: { width: 0 },
      },
      hovered: {
        container: {
          elevation: elevationRef('level2'),
        },
      },
    },
  },
  input: {
    padding: {
      // 12dp: the hub references `md.sys.measurement.space150`, a unit the repo's spacing scale
      // does not carry (foundation/theme/tokens/spacing.ts keeps the hub's 0.25x / 0.5x / 0.75x /
      // 1.25x steps, not 1.5x), so the published value stands as a literal until the scale does.
      leading: 12,
      trailing: 12,
    },
    withAvatar: {
      padding: {
        leading: md => md.sys.measurement.space50,
      },
      unselected: {
        container: { shape: 'full' },
      },
    },
  },
  withLeadingIcon: {
    padding: {
      leading: md => md.sys.measurement.space100,
    },
  },
  withTrailingIcon: {
    padding: {
      trailing: md => md.sys.measurement.space100,
    },
  },
  leadingIcon: { size: 18 },
  trailingIcon: { size: 18 },
  avatar: {
    shape: 'full',
    size: 24,
  },
  labelText: labelTextColumns(),
  unselected: {
    // overview.md §Expressive styles: "Unselected corner radii is 12dp".
    container: { shape: 'medium' },
    outline: {
      color: colorRef('outlineVariant'),
      width: 1,
    },
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    // overview.md §Expressive styles: "For filter …: Icon color uses on surface variant instead
    // of primary" — the one colour row the update changes on these two variants (its other
    // colour bullet is the assist/suggestion label, and those sets are baseline-only here).
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
    },
    stateLayer: {
      color: colorRef('onSurfaceVariant'),
    },
    disabled: {
      outline: {
        color: colorRef('onSurface'),
        opacity: 0.1,
      },
    },
  },
  selected: {
    // overview.md §Expressive styles: "Selected state is fully rounded".
    container: {
      shape: 'full',
      color: colorRef('secondaryContainer'),
    },
    outline: { width: 0 },
    labelText: {
      color: colorRef('onSecondaryContainer'),
    },
    leadingIcon: {
      color: colorRef('onSecondaryContainer'),
    },
    trailingIcon: {
      color: colorRef('onSecondaryContainer'),
    },
    stateLayer: {
      color: colorRef('onSecondaryContainer'),
    },
    disabled: {
      container: {
        color: colorRef('onSurface'),
        opacity: 0.1,
      },
    },
  },
  stateLayer: { opacity: 0 },
  disabled: {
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
    avatar: { opacity: 0.38 },
  },
  hovered: {
    stateLayer: {
      opacity: stateOpacity('hover'),
    },
    container: {
      elevation: elevationRef('level1'),
    },
  },
  focused: {
    stateLayer: {
      opacity: stateOpacity('focus'),
    },
    // `focused.indicator.{color,thickness,offset}`: secondary, 3dp thick, 2dp outside.
    indicator: FOCUS_INDICATOR,
  },
  pressed: {
    container: {
      // The table's `pressed.container.shape`: 8dp.
      shape: 'small',
      // The table's `motion.scheme` context is the STANDARD scheme ("damping 0.9 · stiffness
      // 1400"), which this library projects as `md.sys.motion.spring.standard.fast.spatial`.
      shapeMotion: {
        stiffness: md => md.sys.motion.spring.standard.fast.spatial.stiffness,
        damping: md => md.sys.motion.spring.standard.fast.spatial.damping,
      },
    },
    stateLayer: {
      opacity: stateOpacity('pressed'),
    },
  },
  dragged: {
    stateLayer: {
      opacity: stateOpacity('dragged'),
    },
    container: {
      elevation: elevationRef('level4'),
    },
  },
}
