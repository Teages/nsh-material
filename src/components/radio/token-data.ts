/**
 * Radio design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.radio-button.* — the NON-COLOR columns with no hub token row (the 2dp ring stroke and 12→10dp dot are androidx private constants, the 48dp target and the group row metrics are API values) plus behavior/motion/api/notExposed notes. The hub's COLOR and GEOMETRY tables are component TOKENS now in ./tokens.ts under the hub's own row names: icon.size, state-layer.size, selected|unselected.icon.color, selected|unselected.{hover,focus,pressed}.{icon.color,state-layer.{color,opacity}}, disabled.{selected,unselected}.icon.{color,opacity}. `naming` records the TS path ← hub row mapping. Transcribed from the hub components/radio-button/ specs.md snapshot (lastmod 2026-02-16, snapshot 2026-05-21) and cross-checked against androidx material3 RadioButton.kt + tokens/RadioButtonTokens.kt (VERSION v0_117). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded in the definition's header, never silently merged. SCOPE NOTE: the hub set tokenizes the RADIO GLYPH + its state layers only — the adjacent label carries a COLOR rule but NO type/spacing/gap token; the label color is published as the documented extension row comp.radioButton.label.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface RadioTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'checked': string
    'disabled': string
    'RadioGroup.value/onChange': string
    'RadioGroupOption.disabled': string
  }
  size: {
    source: string
    icon: number
    stateLayer: number
    target: number
    strokeWidth: number
    dotSize: number
    dotRendered: number
    dotRenderedDerivation: string
  }
  behavior: {
    minTouchTarget: number
    minTouchTargetSource: string
    stateLayerShape: string
    singleSelect: string
    rowIsPressHost: string
    rowHeight: number
    rowHeightSource: string
    labelGap: number
    labelGapSource: string
    rowPadding: number
    rowPaddingSource: string
    rowShape: CornerToken | 'full'
    rowShapeSource: string
    labelType: TypeRole
    labelTypeSource: string
  }
  motion: {
    dot: string
    androidxDelta: string
    ringColor: string
    disabledSnap: string
  }
  notExposed: {
    $comment: string
    focusIndicator: string
    density: string
    androidxRippleScope: string
    groupKeyboardNav: string
  }
  naming: {
    $comment: string
    namespace: string
    segments: {
      'radio-button': string
      'state-layer': string
    }
    normalized: Record<string, never>
    extensions: {
      $comment: string
      label: string
    }
    fallbacks: Record<string, never>
  }
}

/** `radio` design data — values transcribed with their sources in the records below. */
export const RADIO_TOKEN_DATA = {
  $comment: 'md.comp.radio-button.* — the NON-COLOR columns with no hub token row (the 2dp ring stroke and 12→10dp dot are androidx private constants, the 48dp target and the group row metrics are API values) plus behavior/motion/api/notExposed notes. The hub\'s COLOR and GEOMETRY tables are component TOKENS now in ./tokens.ts under the hub\'s own row names: icon.size, state-layer.size, selected|unselected.icon.color, selected|unselected.{hover,focus,pressed}.{icon.color,state-layer.{color,opacity}}, disabled.{selected,unselected}.icon.{color,opacity}. `naming` records the TS path ← hub row mapping. Transcribed from the hub components/radio-button/ specs.md snapshot (lastmod 2026-02-16, snapshot 2026-05-21) and cross-checked against androidx material3 RadioButton.kt + tokens/RadioButtonTokens.kt (VERSION v0_117). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded in the definition\'s header, never silently merged. SCOPE NOTE: the hub set tokenizes the RADIO GLYPH + its state layers only — the adjacent label carries a COLOR rule but NO type/spacing/gap token; the label color is published as the documented extension row comp.radioButton.label.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/radio-button/specs.md — md.comp.radio-button (26 tokens) + the Measurements table (Icon size 20dp / State layer size 40dp / Target size 48dp) + the Color section (adjacent text label)',
    androidx: 'androidx-material3 RadioButton.kt (RadioButtonDefaults, RadioButtonImpl canvas math, the unbounded ripple) + tokens/RadioButtonTokens.kt (v0_117)',
  },
  apiMapping: {
    '$comment': 'the component API predates the rebuild; these entries pin what each prop means against the token set.',
    'checked': 'the hub\'s `selected` state (the API keeps the checkbox-style `checked` name)',
    'disabled': 'the hub\'s `disabled` states (icon rows only — the set has no disabled container/label rows)',
    'RadioGroup.value/onChange': 'single-select group semantics per hub accessibility (\'Selecting one radio button deselects any others\')',
    'RadioGroupOption.disabled': 'per-option gating — NOT a hub token set row; follows the segmented-button per-segment `disabled` precedent (md.sys.state disabled defaults applied to the glyph rows)',
  },
  size: {
    source: 'md.comp.radio-button.icon.size (20dp) + md.comp.radio-button.state-layer.size (40dp) — both published as token leaves in ./tokens.ts from this block; the hub Measurements table (Icon size 20dp / State layer size 40dp / Target size 48dp); androidx RadioButtonTokens.IconSize = 20.dp and StateLayerSize = 40.dp agree. strokeWidth and dotSize are androidx RadioButton.kt PRIVATE implementation constants (RadioStrokeWidth = 2.dp, RadioButtonDotSize = 12.dp) — implementation evidence; the hub set has NO border-width or dot-size token rows',
    icon: 20,
    stateLayer: 40,
    target: 48,
    strokeWidth: 2,
    dotSize: 12,
    dotRendered: 10,
    dotRenderedDerivation: 'androidx draws the selected dot as a FILL circle of radius (RadioButtonDotSize / 2 − strokeWidth / 2) inside the 20dp glyph: 12dp nominal − 2dp stroke = 10dp rendered (the pre-rebuild library\'s 10px dot matches exactly)',
  },
  behavior: {
    minTouchTarget: 48,
    minTouchTargetSource: 'hub Measurements \'Target size: 48dp\' = sys.json a11y.minTouchTarget; the 40dp state-layer host lifts via hitSlop (+4 each side) — androidx minimumInteractiveComponentSize() does the same for the RadioButton',
    stateLayerShape: 'the state layer is a CIRCLE of state-layer.size (40dp) centered on the glyph — androidx ripple(bounded = false, radius = StateLayerSize / 2, focusRingShape = CircleShape); the bare Radio\'s press host IS the 40dp circle',
    singleSelect: 'hub accessibility: \'Selecting one radio button deselects any others\' and \'Once a radio button is selected, the group can\'t be deselected\'; the keyboard table pins \'Space — If already selected, does nothing\'. Applied: pressing an ALREADY-SELECTED group row is a no-op (onChange is not called), so a group can never report a deselect; a bare Radio reports every press (its caller owns the state; the group enforces the rule)',
    rowIsPressHost: 'hub accessibility: \'People should be able to select either the text label or the radio button to select an option\' — the whole ROW is the press host (the legacy structure kept); a11y roles follow the hub labeling table: group = radiogroup, row = radio labeled by its adjacent label text (the legacy per-row role=button + selected state is upgraded)',
    rowHeight: 48,
    rowHeightSource: 'the row press target at the 48dp minimum touch size; the pre-rebuild h-12 kept',
    labelGap: 12,
    labelGapSource: 'NOT a hub/androidx token (the set tokenizes the glyph only) — the pre-rebuild library\'s 12px radio-to-label gap (gap-3) kept as an API value',
    rowPadding: 8,
    rowPaddingSource: 'same — the pre-rebuild px-2 kept (API value, no token row)',
    rowShape: 'medium',
    rowShapeSource: 'the row\'s rounded press silhouette = sys.shape.corner.medium (12) — the pre-rebuild corner medium; a sys token reference, not a comp row',
    labelType: 'bodyLarge',
    labelTypeSource: 'NOT a hub token — the hub set defines no label-text type row (unlike every button/fab set); the pre-rebuild library\'s body-large kept (the hub\'s adjacent-label guidance covers COLOR only)',
  },
  motion: {
    dot: 'the dot is resident and springs in (scale + opacity) on the scoped fastEffects spring (md.sys.motion.spring.fast.effects) (./motion \'selection pops\'), fading out over EXIT_OVERLAY (the §338 exit pairing) on deselect — the pre-rebuild precedent kept verbatim (same pattern as the segmented-button check)',
    androidxDelta: 'androidx animates the dot RADIUS (0 → RadioButtonDotSize / 2) via animateDpAsState with MotionSchemeKeyTokens.FastSpatial; the nsh port springs scale+opacity with the standard-scheme FastEffects preset (motion.ts) and the §338 exit — both the scheme (standard vs expressive) and the radius-vs-scale projection are recorded deltas',
    ringColor: 'the glyph color (ring + dot) transitions with the default-effects spring approximation — theme.ts springTransition(spring(\'defaultEffects\')) — matching androidx animateColorAsState(color, MotionSchemeKeyTokens.DefaultEffects)',
    disabledSnap: 'androidx SNAPS disabled color changes (animateColorAsState is bypassed when not enabled); the CSS-transition approximation animates them too — recorded, not worked around',
  },
  notExposed: {
    $comment: 'transcribed rules with no slot in the backward-compatible API — exposing them is a separate API decision.',
    focusIndicator: 'the hub set has no focus-indicator rows for radio buttons and sys.json\'s focusIndicator carries no numeric values in either snapshot; nsh renders the focus state layer only (Button precedent)',
    density: 'hub accessibility \'Avoid applying density by default… This lowers their targets below Material\'s recommendation of 48x48\' — no density API is exposed',
    androidxRippleScope: 'androidx bounds the ripple to the CONTROL: the RadioButton carries ripple(bounded = false, radius = StateLayerSize / 2) and the Row-sample label has none. The bare Radio applies it exactly (borderless, radius 20); a GROUP row is its own press host (hub label-or-circle a11y; segmented-button per-row press-host precedent), so the row\'s ripple covers the whole row — a recorded projection of the per-control ripple',
    groupKeyboardNav: 'hub keyboard table (Tab lands on the selected radio or the first; arrows move + select with wrap) — nsh has no roving-tabindex API on radiogroup; not exposed (tab cycling still delivers focus per view)',
  },
  naming: {
    $comment: 'Multi-word hub ids are camelCased (`radio-button` → `radioButton`, `state-layer` → `stateLayer`).',
    namespace: 'md.comp.radio-button.*  →  comp.radioButton.*',
    segments: {
      'radio-button': 'radioButton',
      'state-layer': 'stateLayer',
    },
    normalized: {},
    extensions: {
      $comment: 'Not token rows in the hub; published because a theme still needs an override address, and each maps to an explicit spec rule.',
      label: 'the hub Color section\'s \'Adjacent text label color\' rule (on-surface, unchanged by interaction and by disabled) — no md.comp.radio-button.* label row exists',
    },
    fallbacks: {},
  },
} satisfies RadioTokenData
