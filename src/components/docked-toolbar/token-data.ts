/**
 * DockedToolbar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.toolbar.* — the PROVENANCE, measurements, behaviors and retired rows of the toolbar family. Every hub ROW (the standard/vibrant color sets, the docked/floating geometry, the with-FAB set) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub's own row names (namespace comp.toolbar.*, registration key "toolbar"; see that file's header for the row map). The same tree is imported by ../floating-toolbar, because the hub ships docked and floating as ONE component. This file keeps: where the tables come from, the androidx deltas, the measurements that are NOT token rows (item cell/icon, the house arrangement/exit mapping), and the rows the hub publishes that are transcribed-not-applied (the deprecated floating duplicates, the positioning-only external spaces, the caller-Fab rows and the retired BASELINE bottom app bar). Transcribed from the hub components/toolbars/specs.md snapshot (2026-05-18: md.comp.toolbar.standard 33 + .vibrant 33 + .docked 7 + .floating 18 + .floating.fab 15) and cross-checked against androidx material3 FloatingToolbar.kt + FloatingToolbarDefaults + tokens/FloatingToolbarTokens.kt (v12_0_0). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts, never silently merged. NOTE: Compose ships NO docked/plain Toolbar — the docked family exists only in the site spec (the Expressive update replaced the baseline bottom app bar with it), so every docked geometry/color value is hub-sourced and androidx FloatingToolbar.kt is the only implementation cross-check available.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface DockedToolbarTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'variant': string
    'items': string
    'value/onChange': string
    'fab': string
    'arrangement': string
    'overflow': string
  }
  provenance: {
    colors: string
    dockedGeometry: string
    floatingGeometry: string
    fabSet: string
    labelType: string
    stateLayer: string
  }
  measurements: {
    $comment: string
    item: {
      iconSize: number
      cell: number
      shape: CornerToken | 'full'
      source: string
      labelRole: TypeRole
      labelRoleSource: string
    }
    arrangement: {
      start: string
      center: string
      end: string
      source: string
    }
    fabFallback: {
      width: number
      measurement: string
    }
    exit: {
      scrollBehavior: string
      hideDistance: number
      durationMs: number
      source: string
      status: string
    }
  }
  behavior: {
    pressFeedback: string
    overflow: string
    exitAlways: string
    arrangementBehavior: {
      source: string
      equalSpace: string
      centered: string
      edgeAligned: string
    }
  }
  notExposed: {
    $comment: string
    floatingExternalSpace: {
      source: string
      whyNotExposed: string
    }
    fabRows: {
      source: string
      whyNotExposed: string
    }
    leadingTrailingSlots: {
      androidx: string
      whyNotExposed: string
    }
    floatingLabelType: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `docked-toolbar` design data — values transcribed with their sources in the records below. */
export const DOCKED_TOOLBAR_TOKEN_DATA = {
  $comment: 'md.comp.toolbar.* — the PROVENANCE, measurements, behaviors and retired rows of the toolbar family. Every hub ROW (the standard/vibrant color sets, the docked/floating geometry, the with-FAB set) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub\'s own row names (namespace comp.toolbar.*, registration key "toolbar"; see that file\'s header for the row map). The same tree is imported by ../floating-toolbar, because the hub ships docked and floating as ONE component. This file keeps: where the tables come from, the androidx deltas, the measurements that are NOT token rows (item cell/icon, the house arrangement/exit mapping), and the rows the hub publishes that are transcribed-not-applied (the deprecated floating duplicates, the positioning-only external spaces, the caller-Fab rows and the retired BASELINE bottom app bar). Transcribed from the hub components/toolbars/specs.md snapshot (2026-05-18: md.comp.toolbar.standard 33 + .vibrant 33 + .docked 7 + .floating 18 + .floating.fab 15) and cross-checked against androidx material3 FloatingToolbar.kt + FloatingToolbarDefaults + tokens/FloatingToolbarTokens.kt (v12_0_0). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts, never silently merged. NOTE: Compose ships NO docked/plain Toolbar — the docked family exists only in the site spec (the Expressive update replaced the baseline bottom app bar with it), so every docked geometry/color value is hub-sourced and androidx FloatingToolbar.kt is the only implementation cross-check available.',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/toolbars/specs.md — md.comp.toolbar.{standard,vibrant,docked,floating,floating.fab}; guidelines.md § Anatomy/§ Measurements/§ Position & orientation/§ Resizing/§ Behavior § Scrolling; accessibility.md touch/a11y rows',
    androidx: 'androidx-material3 FloatingToolbar.kt (both composables, FloatingToolbarDefaults: ContainerSize, ContainerExpandedElevation, ContentPadding, ScreenOffset, animationSpec, horizontal/vertical enter/exit transitions, ToolbarToFabGap) + tokens/FloatingToolbarTokens.kt (v12_0_0)',
  },
  apiMapping: {
    '$comment': 'the legacy API predates the hub\'s docking/floating split; names are unchanged (backward compatible) and each surface is pinned to the rows it now renders.',
    'variant': 'DockedToolbar.variant selects md.comp.toolbar.standard (default) or md.comp.toolbar.vibrant. FloatingToolbar has no colorway prop, so it always renders the standard set (the pre-rebuild contract kept the API unchanged).',
    'items': 'the shared action model (./shared.ts): icon NAME or caller element (icons 24dp, element owns size/color), label revealed while the floating toolbar is expanded, accessibilityLabel fallback chain. DockedToolbar uses it for its icon-only actions and its overflow menu.',
    'value/onChange': 'the hub defines no selection contract for toolbars (\'The toolbar has no interactions by default. All interactions are with the elements placed inside\' — accessibility.md); the selected-item pill rides md.comp.toolbar.standard/vibrant.selected.button.* and is kept verbatim.',
    'fab': 'DockedToolbar.fab is the caller\'s Fab element placed inside the bar (guidelines § Toolbars & FABs). The toolbar API owns only the gap/reserve measurements: md.comp.toolbar.floating.fab.between-space and the 56dp floating.fab.container.width fallback.',
    'arrangement': 'DockedToolbar.arrangement start|center|end maps to the flexbox main axis (guidelines § Resizing/Docked).',
    'overflow': 'trailing actions that do not fit move into a MoreVert Menu (guidelines: \'If more actions are needed, use an overflow menu\'); the capacity reads the measured bar width and the docked spacing rows.',
  },
  provenance: {
    colors: 'md.comp.toolbar.standard/vibrant — 33 rows each, defined in ./tokens.ts. standard: container+button container surface-container, selected pill secondary-container, content on-surface-variant, selected content on-secondary-container, disabled content on-surface @0.38. vibrant: container+button container primary-container, selected pill surface-container, content on-primary-container, selected content on-surface, disabled on-surface @0.38. The interaction rows print BOTH a per-selection color row and one shared opacity row per state; the renderer reads each state\'s own rows.',
    dockedGeometry: 'md.comp.toolbar.docked — 64dp container height, 16/16 leading/trailing space, 32dp max / 4dp min between-item spacing, corner.none; the set\'s own container.color row is the hub\'s deprecated \'Moving this token to the color token set\' duplicate, so the bar is filled from standard/vibrant.container.color.',
    floatingGeometry: 'md.comp.toolbar.floating — corner.full, level3 elevation, 64dp horizontal height / vertical width, 8/8 content padding rows, 4dp between-space; androidx FloatingToolbarDefaults rests at Elevation0 with a \'TODO read from token\' comment, so the hub\'s level3 row wins.',
    fabSet: 'md.comp.toolbar.floating.fab — 8dp toolbar→FAB gap, standard (secondary-container / on-secondary-container) and vibrant (tertiary-container / on-tertiary-container) FAB colors, 56dp corner-large level1 expanded FAB and 80dp corner-large-increased level2 medium FAB.',
    labelType: '(HOUSE EXTENSION) comp.toolbar.item.labelText — no toolbar set publishes a label TYPOGRAPHY row and the androidx floating toolbar carries no text at all. The pre-rebuild label-md continuity default is kept as the five column rows + the derived `type` aggregate, consumed by the floating family\'s expanded labels.',
    stateLayer: 'the md.sys.state.<hover|focus|pressed>.stateLayerOpacity rows (0.08/0.1/0.1) — read from the tree, never duplicated.',
  },
  measurements: {
    $comment: 'numbers that are NOT hub token rows — androidx/house projections kept so the renderer and the tests share one source.',
    item: {
      iconSize: 24,
      cell: 48,
      shape: 'full',
      source: 'hub accessibility.md \'All elements need a minimum 48x48dp target area\'; androidx ContentPadding kdoc: 24dp icons in 48dp-min IconButtons; floating guidelines: no square icon buttons → corner-full pills. Docked toolbars may use square buttons, but the standard selected button row is corner-full; both families use the same pill so they read as one system.',
      labelRole: 'labelMedium',
      labelRoleSource: 'hub-silent; the pre-rebuild continuity default is now the explicit house token row comp.toolbar.item.labelText (see ./tokens.ts).',
    },
    arrangement: {
      start: 'flex-start',
      center: 'center',
      end: 'flex-end',
      source: 'guidelines.md § Resizing/Docked: compact windows evenly space items; medium+ may center all elements; a key action may sit in the middle with others at the edges. The three arrangements map to the flexbox main-axis ends; the docked spacing rows bound the gaps.',
    },
    fabFallback: {
      width: 56,
      measurement: 'The DockedToolbar wraps the caller\'s `fab` element in a flexShrink:0 view and measures its REAL width with onLayout; the live overflow capacity reserves measuredWidth + md.comp.toolbar.floating.fab.between-space(8dp), so a wider/narrower caller FAB recomputes reactively. The published 56dp floating.fab.container.width row is ONLY the pre-first-measurement fallback; an over-wide FAB is never clipped or compressed — the bar engages overflow instead.',
    },
    exit: {
      scrollBehavior: 'fixed | exit-always',
      hideDistance: 64,
      durationMs: 200,
      source: 'guidelines.md § Behavior/Scrolling: \'Docked toolbars can either remain on the screen during scroll, or animate offscreen.\' exit-always re-enters when the content scrolls back (androidx FloatingToolbarDefaults.exitAlwaysScrollBehavior semantics); no docked motion tokens exist, so 200ms/64dp are houseProjection',
      status: 'houseProjection',
    },
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): Android draws the native android.ripple at the pressed row\'s own color + opacity (withAlpha(pressed.state-layer.color, pressed.state-layer.opacity)); other platforms render the ported ink. Hover/focus are flat stateLayerBackground blends over the item\'s own per-state fill. NO state-layer overlay children.',
    overflow: 'the hub default: trailing actions that do not fit move into a trailing MoreVert menu (guidelines.md:173/326/364). The capacity is computed from the measured bar width, the 48dp touch target and the docked spacing rows.',
    exitAlways: 'compare successive scrollOffset values; a growing offset hides the bar with the recorded 64dp/200ms house projection, a shrinking one re-enters it.',
    arrangementBehavior: {
      source: 'guidelines.md § Resizing/Docked',
      equalSpace: 'compact windows: items evenly distributed across the full-width bar',
      centered: 'medium+ windows: the action group centers in the bar',
      edgeAligned: 'a key action may sit in the middle with others at the edges',
    },
  },
  notExposed: {
    $comment: 'published rows with no channel in either renderer, or no role in the vendored sys tree — transcribed for completeness, never invented.',
    floatingExternalSpace: {
      source: 'md.comp.toolbar.floating.{horizontal,vertical}.container.external-space = 16dp / 24dp',
      whyNotExposed: 'POSITIONING guidance (\'Horizontal toolbars should have a minimum 16dp margin from the edge of the window\'; vertical 24dp), not container-internal padding: the host layout owns placement. The rows stay addressable in ./tokens.ts.',
    },
    fabRows: {
      source: 'md.comp.toolbar.floating.fab.{standard,vibrant}.{container,icon}.color + container.{height,shape,elevation} + icon.size + medium.*',
      whyNotExposed: 'the toolbar API has no FAB slot; the docked renderer accepts a caller-built Fab element and reads only the set\'s between-space gap + the 56dp width fallback. The with-FAB colors/sizes/shapes/elevations belong to the Fab component (./fab) — the hub note: on non-Compose platforms \'each component needs to be added separately\'.',
    },
    leadingTrailingSlots: {
      androidx: 'leadingContent/trailingContent slots (Row/ColumnScope), shown only when expanded',
      whyNotExposed: 'the legacy items API is the toolbar content; the docked FAB prop is the only extra slot.',
    },
    floatingLabelType: {
      source: 'no hub toolbar set publishes label-text.font/typescale rows; androidx FloatingToolbar.kt carries no text',
      whyNotExposed: 'the expanded labels use the house-extension row comp.toolbar.item.labelText (label-medium continuity), documented in ./tokens.ts and ./floating-toolbar/tokens.json.',
    },
  },
} satisfies DockedToolbarTokenData
