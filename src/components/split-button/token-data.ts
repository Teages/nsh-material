/**
 * SplitButton design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.split-button.* — the hub's five SIZE sets' geometry/shape rows now live in ./tokens.ts as component tokens (comp.splitButton.<size>.*); this file keeps only PROVENANCE, the hub Measurement that is not a token row (menu-icon offset), the androidx-sourced motion, and the notExposed rows. The hub's split-button page defines NO color set of its own — it reuses the Button sets, so this family reads md.comp.button.<variant>.* one-way from ../button/tokens.ts and keeps no local color table.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { SpringToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface SplitButtonTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    size: string
    variant: string
    layout: string
    focusedCorners: string
    crossRef: string
  }
  measurements: {
    menuIconOffset: {
      xs: number
      sm: number
      md: number
      lg: number
      xl: number
      note: string
    }
  }
  motion: {
    pressMorph: {
      spring: SpringToken
      sourceNote: string
      rendering: string
    }
    chevronRotation: {
      scheme: string
      token: SpringToken
      sourceNote: string
    }
  }
  notExposed: {
    outerCorner: {
      token: string
      reason: string
    }
  }
  behavior: {
    trailingWidth: string
    touchTarget: string
    a11y: string
    shapeRestNote: string
    selectedShapeNote: string
  }
}

/** `split-button` design data — values transcribed with their sources in the records below. */
export const SPLIT_BUTTON_TOKEN_DATA = {
  $comment: 'md.comp.split-button.* — the hub\'s five SIZE sets\' geometry/shape rows now live in ./tokens.ts as component tokens (comp.splitButton.<size>.*); this file keeps only PROVENANCE, the hub Measurement that is not a token row (menu-icon offset), the androidx-sourced motion, and the notExposed rows. The hub\'s split-button page defines NO color set of its own — it reuses the Button sets, so this family reads md.comp.button.<variant>.* one-way from ../button/tokens.ts and keeps no local color table.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/split-button/specs.md (snapshot 2026-05-21): five size sets md.comp.split-button.(xsmall|small|medium|large|xlarge); the Color section reuses md.comp.button.(elevated|filled|tonal|outlined) — \'Split buttons use the same colors and state layers as buttons\'',
    androidx: 'androidx-material3 SplitButton.kt (SplitButtonLayout, defaultAnimationSpec = MotionSchemeKeyTokens.DefaultEffects, TrailingCheckedShape = CircleShape) + SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt',
  },
  apiMapping: {
    size: 'the API\'s xs/sm/md/lg/xl map to the hub\'s xsmall/small/medium/large/xlarge sets; the pre-rebuild names sm/md point at small/medium, xs/lg/xl are additive (hub overview: \'Same size range as buttons and icon buttons: XS, S, M, L, XL\')',
    variant: 'the API\'s filled/tonal/elevated/outlined keep their names; every color, state layer and elevation row is read from md.comp.button.<variant> (the hub\'s own reuse statement)',
    layout: 'the hub/androidx layout: two independent buttons placed `between-space` (2dp) apart, each with its own outer pill corners, inner-corner state morph, outlined border and elevated shadow (androidx SplitButtonLayout measures leading + trailing + spacingPx). No shared pill frame and no hairline divider; the betweenSpace leaf feeds the row\'s real columnGap and a theme override changes the measured frame.',
    focusedCorners: 'the size sets define hovered + pressed inner-corner rows only (no .focused row) — hub States: \'The inner corners change shape for hovered, focused, and pressed states\'; the renderer applies the hovered row to focus',
    crossRef: 'rows with NO split-button spec row are consumed from md.comp.button.<size> (one-way): icon.size → the leading action\'s icon size, labelText → the label TextStyle, iconLabelSpace → the icon↔label gap, outlined.outline.width → the outlined pill\'s stroke width',
  },
  measurements: {
    menuIconOffset: {
      xs: 1,
      sm: 1,
      md: 2,
      lg: 3,
      xl: 6,
      note: 'hub Measurements: \'Menu icon offset when unselected: XS: -1dp from center; S: -1dp; M: -2dp; L: -3dp; XL: -6dp\' — a Measurement, not a token row. Applied as the chevron\'s translateX spring while collapsed; 0 when open (\'the icon becomes centered when selected\', hub States).',
    },
  },
  motion: {
    pressMorph: {
      spring: 'defaultEffects',
      sourceNote: 'the hub split-button sets define NO motion tokens; androidx animates the inner-corner morph with MotionSchemeKeyTokens.DefaultEffects (SplitButton.kt defaultAnimationSpec) — applied. Family note: md.comp.button.* pressed-corner morphs use fast.spatial (button.json pressSpring) — recorded difference, hub silent for split buttons',
      rendering: 'springTransition() CSS approximation (AnimatedValue cannot bind borderRadius — theme.ts documents the math); if an engine maps transitionProperty\'s borderRadius group to the uniform radius only, per-corner morphs snap instead of springing (visual-only degradation)',
    },
    chevronRotation: {
      scheme: 'standard',
      token: 'fastSpatial',
      sourceNote: 'hub guidelines.md Behavior: \'The split button uses the standard motion scheme (not the expressive motion scheme) when rotating the menu button. The menu button rotates inwards 180° when opened and closed.\' The hub fixes the SCHEME only; the token within it is not named — fast.spatial chosen, resolved through theme spring(\'fastSpatial\', \'standard\') reading the canonical md.sys.motion.spring.standard.fast.spatial row (sys.json standard.fastSpatial 1400/0.9)',
    },
  },
  notExposed: {
    outerCorner: {
      token: 'comp.splitButton.<size>.outerCorner.cornerSize',
      reason: 'only the xsmall hub set publishes outer-corner.corner-size (50 percent); the other four sets publish 12 rows and rely on container.shape = md.sys.shape.corner.full. The token therefore exists on xsmall only — no invented row for the other sizes, which derive the pill radius from container.shape',
    },
  },
  behavior: {
    trailingWidth: 'trailing segment width = trailing-button.leading-space + icon size + trailing-space: xs/sm 48, md 56, lg 96, xl 136 (equals the container height for md and above)',
    touchTarget: 'hub accessibility.md: each button in the split button needs a ≥48x48dp target — xs/sm heights (32/40) lift via hitSlop (theme hitSlopForTarget)',
    a11y: 'hub accessibility.md: the trailing button carries an expanded/collapsed indication; androidx models the trailing button as a toggle (checked = expanded) — the component reports accessibilityState {checked, expanded} plus the fixed label \'More options\'',
    shapeRestNote: 'hub Measurements: inner corner radius at rest — XS/S/M 4dp (extra-small), L 8dp (small), XL 12dp (medium); \'The space should always be 2dp\' (betweenSpace — the row\'s live columnGap)',
    selectedShapeNote: 'hub: trailing-button.inner-corner.selected.corner-size = 50 percent on every size — the trailing segment\'s inner corners go FULL while the menu is open; androidx TrailingCheckedShape = CircleShape (same visual)',
  },
} satisfies SplitButtonTokenData
