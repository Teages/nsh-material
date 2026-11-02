/**
 * SegmentedButton design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.outlined-segmented-button.* — the official M3 segmented-button token set, transcribed from the hub components/segmented-buttons/specs.md snapshot (2026-05-18) and cross-checked against androidx material3 (tokens v0_11_0 OutlinedSegmentedButtonTokens.kt + SegmentedButton.kt v0_162 defaults: ContentPadding, IconSpacing, IconSize, itemShape, the Icon enter/exit motion). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged. The COLOR tables, the hub LENGTH/SHAPE/TYPOGRAPHY rows (container height + corner-full shape, with-icon size, label-text columns) are component tokens now — their definitions, the source deltas and the old color notes live in src/components/segmented-button/tokens.ts; this file carries the Measurements-table spaces, behavior and motion only. NOTE: the hub marks segmented buttons NOT RECOMMENDED (M3 Expressive update, → connected button group) — this single set is nevertheless the only/active design data for the component; the deprecation is recorded, not applied as visuals.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface SegmentedButtonTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  deprecation: {
    status: string
    designNote: string
  }
  apiMapping: {
    '$comment': string
    'container.height': string
    'icon': string
  }
  container: {
    source: string
    leadingSpace: number
    trailingSpace: number
    iconLabelSpace: number
    sourceNote: string
  }
  stateLayerOpacity: string
  focusIndicator: {
    thicknessToken: string
    outerOffsetToken: string
    status: string
  }
  behavior: {
    minSegmentWidth: number
    minSegmentWidthSource: string
    minTouchTarget: number
    minTouchTargetSource: string
    maxSegments: {
      range: readonly [number, number]
      source: string
      status: string
    }
    density: string
    a11yRoles: string
    segmentShape: string
  }
  motion: {
    check: string
    androidxDelta: string
    container: string
  }
}

/** `segmented-button` design data — values transcribed with their sources in the records below. */
export const SEGMENTED_BUTTON_TOKEN_DATA = {
  $comment: 'md.comp.outlined-segmented-button.* — the official M3 segmented-button token set, transcribed from the hub components/segmented-buttons/specs.md snapshot (2026-05-18) and cross-checked against androidx material3 (tokens v0_11_0 OutlinedSegmentedButtonTokens.kt + SegmentedButton.kt v0_162 defaults: ContentPadding, IconSpacing, IconSize, itemShape, the Icon enter/exit motion). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged. The COLOR tables, the hub LENGTH/SHAPE/TYPOGRAPHY rows (container height + corner-full shape, with-icon size, label-text columns) are component tokens now — their definitions, the source deltas and the old color notes live in src/components/segmented-button/tokens.ts; this file carries the Measurements-table spaces, behavior and motion only. NOTE: the hub marks segmented buttons NOT RECOMMENDED (M3 Expressive update, → connected button group) — this single set is nevertheless the only/active design data for the component; the deprecation is recorded, not applied as visuals.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/segmented-buttons/specs.md — md.comp.outlined-segmented-button (46 tokens) + the Measurements table + the states images',
    androidx: 'androidx-material3 tokens v0_11_0 OutlinedSegmentedButtonTokens.kt + SegmentedButton.kt (SegmentedButtonDefaults)',
  },
  deprecation: {
    status: 'hub (specs/guidelines/overview/accessibility, 2026-05-18): \'Segmented buttons are no longer recommended in the Material 3 Expressive update… use the connected button group instead, which has mostly the same functionality but with an updated visual design.\'',
    designNote: 'the component still ships a full 46-token set, which is transcribed here as its active design data; the successor connected-button-group design is rebuilt separately (button-group wave). The token set is applied; only the recommendation status is recorded.',
  },
  apiMapping: {
    '$comment': 'the hub defines ONE container height (40dp) and no named size ladder; that spec height is the component\'s only size.',
    'container.height': 'md.comp.outlined-segmented-button.container.height = 40dp — the hub\'s only size, now the comp.outlinedSegmentedButton.container.height token row (the Measurements table and the M2 \'taller container of 40dp\' note agree)',
    'icon': 'the option\'s leading icon slot upgrades to the Button precedent (icon NAME | element); the hub\'s with-icon rows apply to names — elements are the documented escape hatch that owns size and color',
  },
  container: {
    source: 'comp.outlinedSegmentedButton.container.* + .withIcon.* — md.comp.outlined-segmented-button.container.height (40) + shape (corner-full resolved to 20) + with-icon.icon.size (18) + label-text.* (label-large); leading/trailing/icon-label spacing from the hub Measurements table (\'Left/right padding: Min 12dp\', \'Padding between elements: 8dp\') where androidx ContentPadding pins 12dp exactly. These rows are component TOKENS now; this file keeps only the spaces.',
    leadingSpace: 12,
    trailingSpace: 12,
    iconLabelSpace: 8,
    sourceNote: 'the legacy build used 16px side padding; the hub minimum (12) + androidx exact value (12) are applied instead — delta recorded in the token provenance notes',
  },
  stateLayerOpacity: 'hover/focus/pressed reference md.sys.state.* — resolved through ./theme STATE_LAYER_OPACITY (sys.json), never duplicated here. Quirk recorded: the hub\'s pressed.state-layer.opacity token cites md.sys.state.focus.state-layer-opacity (0.1), numerically equal to md.sys.state.pressed.state-layer-opacity (0.1) — STATE_LAYER_OPACITY.pressed is used either way',
  focusIndicator: {
    thicknessToken: 'md.sys.state.focus-indicator.thickness',
    outerOffsetToken: 'md.sys.state.focus-indicator.outer-offset',
    status: 'notExposed — the numeric thickness/offset values are in NEITHER snapshot (sys.json focusIndicator note); nsh renders the focus STATE LAYER only. The focus-indicator COLOR row (md.sys.color.secondary) is a color column and is recorded with the component\'s colors in src/components/segmented-button/tokens.ts, not rendered. Recorded, not applied.',
  },
  behavior: {
    minSegmentWidth: 58,
    minSegmentWidthSource: 'androidx defaultMinSize(ButtonDefaults.MinWidth = 58dp) per segment; not in the hub tables — recorded and applied',
    minTouchTarget: 48,
    minTouchTargetSource: 'hub Measurements \'Target size: 48dp\' = sys.json a11y.minTouchTarget; the 40dp container lifts with VERTICAL-ONLY hitSlop (4pt top/bottom) because the group is connected — horizontal slop would overlap the adjacent segment\'s touch target',
    maxSegments: {
      range: [
        2,
        5,
      ],
      source: 'guidelines: \'Segmented buttons can have 2-5 segments\'; more than five is a don\'t (use chips)',
      status: 'notEnforced — guidance recorded; the API accepts any option list',
    },
    density: 'hub Density section: each density step removes 4dp from the height (40/36/32/28) — no API slot, notExposed',
    a11yRoles: 'hub accessibility.md: single-select groups read as radiogroup, multi-select as checkbox semantics, labels from the visible label text. The API keeps the legacy per-segment role=button + accessibilityState.selected (aria-pressed semantics) for backward compatibility — recorded, not changed',
    segmentShape: 'androidx itemShape: first segment takes the start corners, last the end corners, middles rectangular; the nsh group clips via one rounded-full root (overflow hidden) which renders the same silhouette without per-segment shapes',
  },
  motion: {
    check: 'the selected segment\'s check is resident and springs in (scale + opacity) on the scoped fastEffects spring (md.sys.motion.spring.fast.effects) (./motion \'selection pops\'), fading out over EXIT_OVERLAY (§338 pairing) on deselect — legacy behavior kept verbatim',
    androidxDelta: 'androidx enter = fadeIn(DefaultEffects) + scaleIn(FastSpatial, transformOrigin bottom-left), exit = none; the nsh port springs BOTH scale and opacity on FastEffects with the §338 exit — pre-rebuild precedent kept, delta recorded',
    container: 'the segment backgroundColor transitions on selection with the fastEffects spring approximation (springTransition) — engineering choice keyed to ./motion; the hub set defines no container-color duration token',
  },
} satisfies SegmentedButtonTokenData
