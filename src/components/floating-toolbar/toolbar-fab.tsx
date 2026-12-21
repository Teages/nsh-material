/**
 * The toolbar's attached FAB: the `md.comp.toolbar.floating.fab.*` rows composed
 * over the FAB family's own `Fab`.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/specs.md
 *   (§"Toolbar - Floating - FAB")
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { FabIcon } from '../fab'
import type { ToolbarTokenContract } from './tokens'

import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Fab } from '../fab'
import { rowShadow } from '../fab/colors'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS } from './tokens'

/** The toolbar FAB's public props: the toolbar family's slots, not the FAB family's colorways. */
export interface ToolbarFabProps {
  /** `standard` = secondaryContainer, `vibrant` = tertiaryContainer. */
  variant?: 'standard' | 'vibrant'
  /** The icon: a name (sized and colored here) or an element. */
  icon: FabIcon
  /** What screen readers read. Icon-only FABs draw no text, so callers should always label them. */
  accessibilityLabel?: string
  onPress?: () => void
  disabled?: boolean
  testID?: string
  /** The regular 56dp row (24dp icon) or the medium 80dp row (28dp icon). */
  size?: 'regular' | 'medium'
}

/**
 * The toolbar's paired action, reading the `floating.fab.*` container rows.
 * The hub publishes no hover/focus/pressed rows for the toolbar FAB, so the
 * state layers and state elevations remain the FAB family's own rows; only the
 * toolbar rows that differ from `Fab`'s resting row (shape and level1/level2
 * elevation) are applied over it.
 */
export function ToolbarFab(props: ToolbarFabProps) {
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const container = () => props.size === 'medium'
    ? tokens.floating.fab.medium.container
    : tokens.floating.fab.container

  return (
    <Fab
      variant={props.variant === 'vibrant'
        ? 'tertiary'
        : 'secondary'}
      size={props.size === 'medium'
        ? 'medium'
        : 'regular'}
      icon={props.icon}
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      disabled={props.disabled}
      testID={props.testID}
      style={{
        borderRadius: cornerRadiusFrom(md, container().shape(), container().height()),
        ...rowShadow(container().elevation(), md.sys.color.shadow()),
      }}
    />
  )
}
