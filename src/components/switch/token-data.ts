/**
 * Switch design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.switch.* — the NON-COLOR columns with no hub token row (androidx thumb travel offsets), behavior/motion notes, and api/notExposed records. The hub's COLOR and GEOMETRY tables are component TOKENS now in ./tokens.ts under the hub's own row names: track.{height,width,shape,outline.width}, state-layer.{size,shape}, handle.shape, <unselected|selected|with-icon|pressed>.handle.{height,width}, <selected|unselected>.icon.{size,color}, <selected|unselected>.track.color, unselected.track.outline.color, <selected|unselected>.handle.color, the per-state rows <selected|unselected>.<hover|focus|pressed>.{icon.color,track.color,track.outline.color,handle.color,state-layer.{color,opacity}}, disabled.track.opacity, disabled.<selected|unselected>.{icon,track,handle} and focus.indicator.{color,thickness,offset}. `naming` records the TS path ← hub row mapping. This JSON stays the single numeric source for the geometry the definitions publish. Transcribed from the hub components/switch/specs.md snapshot (2026-05-21, lastmod 2026-01-06) + guidelines/accessibility, and cross-checked against androidx material3 Switch.kt + tokens/SwitchTokens.kt (v0_210). Rows the hub marks superseded by the switch redesign (20dp handle, level-1 handle elevation, …) are kept under notExposed.deprecatedPriorDesign, not applied.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, SpringToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface SwitchTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'checked/onChange': string
    'icons': string
    'accessibilityLabel': string
    'noSizeLadder': string
  }
  track: {
    source: string
    width: number
    height: number
    outlineWidth: number
    shape: CornerToken | 'full'
  }
  handle: {
    source: string
    unselected: number
    selected: number
    withIcon: number
    pressed: number
    shape: CornerToken | 'full'
    restInset: string
    checkedOffsetFromStart: number
    checkedOffsetSource: string
    travel: string
    pressedInset: string
  }
  icon: {
    source: string
    size: number
    selectedGlyph: string
    unselectedGlyph: string
    glyphSource: string
  }
  stateLayer: {
    source: string
    size: number
    shape: CornerToken | 'full'
    opacityMapping: string
    applied: string
  }
  motion: {
    $comment: string
    toggle: {
      source: string
      translateSpring: SpringToken
      sizeSpring: SpringToken
      applied: string
    }
    press: {
      source: string
      applied: string
    }
    iconCrossfade: {
      source: string
      applied: string
    }
    colorTransitions: string
  }
  behavior: {
    minTouchTarget: number
    minTouchTargetSource: string
    stateLayerTarget: string
    keyboard: string
    immediateEffect: string
    label: string
    density: string
  }
  notExposed: {
    $comment: string
    deprecatedPriorDesign: {
      source: string
      handle: string
      handleElevation: string
      whyNotExposed: string
    }
  }
  naming: {
    $comment: string
    namespace: string
    segments: {
      'state-layer': string
      'with-icon': string
    }
    normalized: Record<string, never>
    extensions: Record<string, never>
    fallbacks: {
      '$comment': string
      'selected.track.outline.color': string
      'disabled.selected.track.outline.color': string
      'focus.indicator.thickness': string
      'focus.indicator.offset': string
      'disabled.track.opacity': string
    }
  }
}

/** `switch` design data — values transcribed with their sources in the records below. */
export const SWITCH_TOKEN_DATA = {
  $comment: 'md.comp.switch.* — the NON-COLOR columns with no hub token row (androidx thumb travel offsets), behavior/motion notes, and api/notExposed records. The hub\'s COLOR and GEOMETRY tables are component TOKENS now in ./tokens.ts under the hub\'s own row names: track.{height,width,shape,outline.width}, state-layer.{size,shape}, handle.shape, <unselected|selected|with-icon|pressed>.handle.{height,width}, <selected|unselected>.icon.{size,color}, <selected|unselected>.track.color, unselected.track.outline.color, <selected|unselected>.handle.color, the per-state rows <selected|unselected>.<hover|focus|pressed>.{icon.color,track.color,track.outline.color,handle.color,state-layer.{color,opacity}}, disabled.track.opacity, disabled.<selected|unselected>.{icon,track,handle} and focus.indicator.{color,thickness,offset}. `naming` records the TS path ← hub row mapping. This JSON stays the single numeric source for the geometry the definitions publish. Transcribed from the hub components/switch/specs.md snapshot (2026-05-21, lastmod 2026-01-06) + guidelines/accessibility, and cross-checked against androidx material3 Switch.kt + tokens/SwitchTokens.kt (v0_210). Rows the hub marks superseded by the switch redesign (20dp handle, level-1 handle elevation, …) are kept under notExposed.deprecatedPriorDesign, not applied.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/switch/specs.md — md.comp.switch (78 tokens) + the Measurements table + Configurations (without icons / icon on selected / icon on selected and unselected); guidelines.md (icon semantics \'an X and a checkmark\', inline label, immediate effect); accessibility.md (48dp target, keyboard toggle)',
    androidx: 'androidx-material3 Switch.kt (ThumbNode offset/size animation, SwitchDefaults.colors) + tokens/SwitchTokens.kt (v0_210)',
  },
  apiMapping: {
    '$comment': 'the component API predates the transcription; these entries pin what each prop means.',
    'checked/onChange': 'the controlled value (androidx checked / onCheckedChange); false renders the unselected rows',
    'icons': 'hub Configuration \'Icon on selected and unselected switch\' — BOTH handles carry the icon and take the with-icon.handle 24dp size; the glyphs follow guidelines.md (\'an X and a checkmark\'). androidx calls the slot thumbContent (any content at SwitchDefaults.IconSize = 16dp); the API keeps boolean icons (built-in check/close glyphs)',
    'accessibilityLabel': 'hub accessibility: the label comes from the adjacent label text; the API\'s fallback \'Switch\' is an engineering default for unlabeled controls',
    'noSizeLadder': 'the hub defines ONE switch set — no size configuration exists (recorded so none is invented)',
  },
  track: {
    source: 'md.comp.switch.track.height/width/shape + track.outline.width',
    width: 52,
    height: 32,
    outlineWidth: 2,
    shape: 'full',
  },
  handle: {
    source: 'md.comp.switch.(unselected|with-icon|selected|pressed).handle.height/width + handle.shape; positions from androidx ThumbNode (the hub tables carry no offset tokens)',
    unselected: 16,
    selected: 24,
    withIcon: 24,
    pressed: 28,
    shape: 'full',
    restInset: '(trackHeight − handleSize) / 2 — androidx thumbPaddingStart: the 16dp handle insets 8 from both track edges, the 24dp handle 4 (androidx evidence; hub-silent)',
    checkedOffsetFromStart: 24,
    checkedOffsetSource: 'androidx maxBound = (SwitchWidth − ThumbDiameter) − ThumbPadding = (52 − 24) − 4 = 24, in the track\'s coordinates; a border-box renderer takes outlineWidth (2) of it into the border, so the CSS margin/travel are restInset − outlineWidth and checkedOffset − restInset',
    travel: 'checkedOffsetFromStart − restInset: 16 plain, 20 with-icon',
    pressedInset: 'track.outline.width (2) — androidx pressed offsets sit ±TrackOutlineWidth from the edges: the grown handle hugs the track edge 2dp from it',
  },
  icon: {
    source: 'md.comp.switch.(selected|unselected).icon.size + guidelines.md anatomy (\'Icon (optional): the switch handle can contain an optional icon\')',
    size: 16,
    selectedGlyph: 'check',
    unselectedGlyph: 'close',
    glyphSource: 'guidelines.md Do: \'Use icons that clearly communicate whether the switch is on or off, such as an X and a checkmark\'; androidx leaves the glyphs to thumbContent',
  },
  stateLayer: {
    source: 'md.comp.switch.state-layer.size/shape + the (hover|focus|pressed).state-layer.color/opacity rows (grouped under Track in the set)',
    size: 40,
    shape: 'full',
    opacityMapping: 'hover/focus/pressed state-layer.opacity rows are token leaves referencing md.sys.state.{hover,focus,pressed}.state-layer-opacity (resolved in the reading scope), never duplicated here',
    applied: 'hover/focus = flat blends on the track element itself (the L3 rule); pressed = the single ripple strategy (Android native android.ripple, the ported ./ripple ink elsewhere) at the pressed state-layer color/alpha. The 40dp circle size is NOT rendered: the ink is clipped by the track\'s own rounded frame (52×32) — recorded deviation (androidx draws an UNBOUNDED 40dp-diameter circle centered on the THUMB: ripple(bounded = false, radius = StateLayerSize/2); neither official shape is expressible through the view-bounded android.ripple/ink)',
  },
  motion: {
    $comment: 'the hub switch docs define NO motion tokens; the timing lives in the androidx implementation and is transcribed as evidence (androidx-applies rule), with the engine mapping recorded per value.',
    toggle: {
      source: 'androidx SwitchImpl: thumb offset and size animate with MotionSchemeKeyTokens.FastSpatial on a checked change',
      translateSpring: 'fastSpatial',
      sizeSpring: 'fastSpatial',
      applied: 'translateX rides the the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial) AnimatedValue spring (./motion — the transcribed preset, not a redefinition); the 16↔24 size change renders as a width/height CSS transition over the same spring via theme.ts springTransition (AnimatedValue cannot bind width — the documented projection button.tsx uses for its corner morph)',
    },
    press: {
      source: 'androidx ThumbNode: while pressed, offset and size animate with SnapSpec (instant); on release with FastSpatial',
      applied: 'press growth = an instant AnimatedValue scale SET to pressedHandle/handleSize (28/16 = 1.75 off, 28/24 ≈ 1.167 on) — a center-origin scale that lands exactly on the androidx pressed geometry (off 2..30, on 22..50 in track coordinates), springing back with the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial) on release; the pressed handle color swaps with the press (signal-driven — the handle is a child and nsh child styles cannot follow the host\'s native active state)',
    },
    iconCrossfade: {
      source: 'NOT in the hub set nor androidx (thumbContent is static; the hub is silent) — the legacy build\'s resident-layer crossfade, kept',
      applied: 'the on/off glyphs are resident absolute layers in the handle trading places on a the scoped fastEffects spring (md.sys.motion.spring.fast.effects) opacity spring (./motion \'selection pops\' — the segmented-button check precedent); both fade out while disabled or without icons; mounting starts from the rest state (no flash)',
    },
    colorTransitions: 'track/outline/handle color swaps ride backgroundColor/borderColor CSS transitions over the fast-spatial spring projection (springTransition) — the set defines no color-transition token; engineering choice keyed to ./motion, like Button',
  },
  behavior: {
    minTouchTarget: 48,
    minTouchTargetSource: 'hub Measurements \'Target: Size 48dp\' + accessibility.md (density \'lowers their targets below our best practice of 48x48\') = sys.json a11y.minTouchTarget; the 52×32 track lifts via hitSlopForTarget (8 all around)',
    stateLayerTarget: 'hub Measurements \'State layer: Size 40dp\' — see stateLayer.applied for the rendering deviation',
    keyboard: 'hub accessibility.md: Tab focuses the handle, Space/Enter toggles — the nsh press host takes keyboard activation natively',
    immediateEffect: 'guidelines: \'The effects of a switch should start immediately\' — the API is CONTROLLED (onChange reports; the caller owns state), like Button/FabMenu',
    label: 'guidelines: pair the switch with an inline label OUTSIDE the control (\'Don\'t add label text into the switch\') — the component renders no text by design',
    density: 'accessibility.md: never apply density by default (48dp targets) — no density API',
  },
  notExposed: {
    $comment: 'official token rows transcribed for completeness with no slot in the API — exposing them is a separate API decision.',
    deprecatedPriorDesign: {
      source: 'md.comp.switch.(handle.height|handle.width|handle.elevation|handle.shadow-color|disabled.handle.opacity|disabled.handle.elevation) — every row carries the hub note \'The Material Switch component has been updated to a new design. Deprecated tokens are no longer required… The new tokens only correspond to the new design\'',
      handle: '20dp square (superseded by the per-state 16/24/28)',
      handleElevation: 'md.sys.elevation.level1 (superseded — the new design\'s handle is flat; disabled.handle.elevation level0 likewise)',
      whyNotExposed: 'the active design applies the new tokens only; rendering the old 20dp/level-1 handle would mix two generations',
    },
  },
  naming: {
    $comment: 'Multi-word hub ids are camelCased; this block records the path mapping.',
    namespace: 'md.comp.switch.*  →  comp.switch.*',
    segments: {
      'state-layer': 'stateLayer',
      'with-icon': 'withIcon',
    },
    normalized: {},
    extensions: {},
    fallbacks: {
      '$comment': 'Leaves the hub does not print for that exact path, and how they are filled without inventing a spec value.',
      'selected.track.outline.color': 'null — the set has no selected outline row (androidx draws it transparent)',
      'disabled.selected.track.outline.color': 'null — no selected disabled outline row',
      'focus.indicator.thickness': 'null — the hub references md.sys.state.focus-indicator.thickness, whose numeric value is in NEITHER snapshot (sys.json records the same gap); not rendered',
      'focus.indicator.offset': 'null — same sys gap (outer-offset); not rendered',
      'disabled.track.opacity': 'one SHARED row (0.12) applied to the side\'s track color and, per androidx, to the unselected disabled outline',
    },
  },
} satisfies SwitchTokenData
