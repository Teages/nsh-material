/**
 * ButtonGroup design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.button-group.* — PROVENANCE and the non-token columns of the M3 Expressive connected button group. The hub's geometry / shape / state rows are COMPONENT TOKENS now (src/components/button-group/tokens.ts: connected.{small,medium}.container.{height,shape}, between-space, inner-corner / pressed.inner-corner / selected.inner-corner, and the standard sets' pressed.item.width rows). This file keeps: the source citations, the deprecated / notExposed / prior-build delta records, the cross-set CONTENT metrics the button-groups page defers to the button sets (md.comp.button.small / medium — NOT button-group token rows), the hub Measurements' minimum width, and the non-token LayoutAnimation duration projection. The hub's Color section: 'Button groups have no color properties. They can use the default button or toggle button color styles, like filled, tonal, and outlined' — the applied color rows are a PROJECTION of the replaced segmented-button set, defined in tokens.ts (never a button-group hub token). No deprecated button-group sets exist in the snapshot; the related deprecation runs the other way — the hub deprecates the SEGMENTED BUTTON in favor of this component (recorded under deprecation).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface ButtonGroupTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    'size.sm': string
    'size.md': string
    'sizes.xs-lg': string
    'selection': string
    'icon': string
    'layout': string
    'namespace': string
  }
  deprecation: {
    status: string
    designNote: string
  }
  contentMetrics: {
    source: string
    sm: {
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      iconSize: number
      typeRole: TypeRole
      minSegmentWidth: number
    }
    md: {
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      iconSize: number
      typeRole: TypeRole
      minSegmentWidth: number
    }
    minSegmentWidthSource: string
    androidxDelta: string
  }
  notExposed: {
    otherSizes: string
    standardGeometry: string
    focusIndicator: string
    overflow: string
    density: string
    adaptive: string
  }
  stateLayerOpacity: string
  behavior: {
    minTouchTarget: number
    minTouchTargetSource: string
    focusOrder: string
    overflow: string
    density: string
    adaptive: string
  }
  motion: {
    pressExpand: {
      source: string
      springProjection: {
        durationMs: number
        status: string
      }
      widthMultiplier: {
        status: string
      }
      hubVariantDelta: string
    }
    shapeMorph: {
      source: string
      status: string
    }
    containerColor: string
  }
}

/** `button-group` design data — values transcribed with their sources in the records below. */
export const BUTTON_GROUP_TOKEN_DATA = {
  $comment: 'md.comp.button-group.* — PROVENANCE and the non-token columns of the M3 Expressive connected button group. The hub\'s geometry / shape / state rows are COMPONENT TOKENS now (src/components/button-group/tokens.ts: connected.{small,medium}.container.{height,shape}, between-space, inner-corner / pressed.inner-corner / selected.inner-corner, and the standard sets\' pressed.item.width rows). This file keeps: the source citations, the deprecated / notExposed / prior-build delta records, the cross-set CONTENT metrics the button-groups page defers to the button sets (md.comp.button.small / medium — NOT button-group token rows), the hub Measurements\' minimum width, and the non-token LayoutAnimation duration projection. The hub\'s Color section: \'Button groups have no color properties. They can use the default button or toggle button color styles, like filled, tonal, and outlined\' — the applied color rows are a PROJECTION of the replaced segmented-button set, defined in tokens.ts (never a button-group hub token). No deprecated button-group sets exist in the snapshot; the related deprecation runs the other way — the hub deprecates the SEGMENTED BUTTON in favor of this component (recorded under deprecation).',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/button-groups/specs.md (snapshot 2026-05-18) — md.comp.button-group.connected.(xsmall|small|medium|large|xlarge) 6 rows each + md.comp.button-group.standard.(xsmall|small|medium|large|xlarge) 5 rows each; Measurements / States / Anatomy / Behavior tables; content metrics deferred to md.comp.button.(small|medium). Local path: .agents/skills/material-3/references/md3-reference-hub/docs/components/button-groups/specs.md',
    androidx: 'androidx material3 ButtonGroup.kt (one composable backing both variants; ButtonGroupDefaults.ExpandedRatio = 0.15f + MotionSchemeKeyTokens.FastSpatial; connected{Leading,Middle,Trailing}Button{,Press,Checked}Shape + ConnectedButtonGroupSmallTokens) + OutlinedSegmentedButtonTokens.kt v0_11_0 (the projected color rows). Local path: .agents/skills/material-3/references/androidx-material3',
  },
  apiMapping: {
    'size.sm': 'md.comp.button-group.connected.small.container.height = 40dp; content metrics from md.comp.button.small (label-large, 20dp icon, 16dp side padding) via the page\'s deferral to the button specs',
    'size.md': 'md.comp.button-group.connected.medium.container.height = 56dp — the API default; content metrics from md.comp.button.medium (title-medium, 24dp icon, 24dp side padding) via the same deferral',
    'sizes.xs-lg': 'the hub ships five connected sets (32/40/56/96/136); the public API keeps its legacy sm/md pair for backward compatibility — xs/lg/xl are additive future slots, not exposed (see notExposed.otherSizes)',
    'selection': 'hub guidelines frame connected groups as single-/multi-select toggle patterns; the legacy API reports ACTIONS through value/onChange (a press re-fires the action and reports it; selected segments keep their icon, no check) — kept verbatim for backward compatibility (persistent selection belongs to SegmentedButton)',
    'icon': 'the option\'s icon slot upgrades to the Button precedent (icon NAME | element); the sizes\' icon-size rows apply to names — elements are the documented escape hatch that owns size and color',
    'layout': 'the hub\'s connected geometry IS separate rounded segments: the row lays them with the 2dp between-space (columnGap); every segment takes the inner-corner tokens on its facing edges and the full radius on the group\'s outer silhouette (first segment\'s start corners, last segment\'s end corners — the androidx connectedLeading/Trailing/MiddleButtonShapes). The PRE-REBUILD joined pill (one overflow-hidden outline+dividers+surface-fill frame) was a pre-spec approximation and is REMOVED — recorded under prior-build delta',
    'namespace': 'md.comp.button-group → comp.buttonGroup (multi-word namespace camelCased); the registration key / override address is BUTTON_GROUP_TOKEN_NAME = \'buttonGroup\'',
  },
  deprecation: {
    status: 'no deprecated md.comp.button-group.* sets in the hub snapshot. The connected set is ACTIVE. Related status recorded, not applied here: hub components/segmented-buttons (2026-05-18) marks segmented buttons \'no longer recommended … use the connected button group instead, which has mostly the same functionality but with an updated visual design\'',
    designNote: 'this connected set is the active design data for the component; where the hub\'s button-group page is silent (it defers colors/typescale to the button specs) the replaced segmented-button set / button sets are the recorded evidence',
  },
  contentMetrics: {
    source: 'CROSS-SET DATA, not button-group token rows: the hub button-groups page says \'Go to the button and icon button pages to view their tokens\'; these values are md.comp.button.small / md.comp.button.medium rows consumed as the segment content metrics. They stay here because this family owns no such hub paths and a button-group token must never be invented. md.comp.button.medium supersedes the legacy label-large / 18dp icon / 16dp side-padding md row.',
    sm: {
      leadingSpace: 16,
      trailingSpace: 16,
      iconLabelSpace: 8,
      iconSize: 20,
      typeRole: 'labelLarge',
      minSegmentWidth: 48,
    },
    md: {
      leadingSpace: 24,
      trailingSpace: 24,
      iconLabelSpace: 8,
      iconSize: 24,
      typeRole: 'titleMedium',
      minSegmentWidth: 58,
    },
    minSegmentWidthSource: 'sm: hub Measurements \'Extra small and small connected button groups have 48dp target areas and a minimum width of 48dp\'. md: androidx ButtonDefaults.MinWidth = 58dp per segment (the hub\'s 48dp rule names only XS/S; the hub is silent for M — recorded androidxDelta).',
    androidxDelta: 'androidx ButtonGroup.kt pins no per-size content metrics for the segments (between-space + shapes only; its OverflowIndicator is a filled icon button) — the hub button rows are the content evidence, applied per the source hierarchy',
  },
  notExposed: {
    otherSizes: 'md.comp.button-group.connected.{xsmall,large,xlarge} and md.comp.button-group.standard.{xsmall,large,xlarge}: the hub ships five sizes per variant (connected heights 32/40/56/96/136; inner corners 8/8/8/16/20 and pressed corners 4/4/4/12/16). The public API keeps its legacy sm/md pair; the other sets are additive future slots with no renderer path, so they are recorded, not published as tokens.',
    standardGeometry: 'md.comp.button-group.standard.<size>.container.height and md.comp.button-group.standard.<size>.between-space belong to the STANDARD variant (32/40/56/96/136 and 18/12/8/8/8dp). This renderer is the CONNECTED look; only the standard sets\' pressed.item.width rows are applied (expandOnPress). Publishing the standard container rows would give a connected component a second, unused height row.',
    focusIndicator: 'the hub\'s focus-indicator color/thickness/outer-offset rows are not published numerically in either snapshot (sys.json focusIndicator note); nsh renders the focus STATE LAYER only. Recorded, not applied.',
    overflow: 'androidx ButtonGroup takes an overflowIndicator slot (trailing buttons collapse into a dropdown menu; the default indicator is a filled icon button). notImplemented — the legacy API has no overflow slot and the hub button-groups page lists it only as presentation guidance; SplitButton + Menu cover the action+menu need (recorded delta, matching the pre-rebuild note).',
    density: 'hub: \'Button groups adapt to density of the buttons inside\' (they inherit the inner buttons\' height including density steps) — no density API on this component, notExposed.',
    adaptive: 'hub guidelines: connected groups span their container\'s width (\'The connected button group should span the width of the page or surface it\'s placed on, increasing the button widths inside\') and may need a max width on large windows; fixed/flexible resizing is content/layout guidance — notExposed as tokens (expandOnPress mode stretches to the parent).',
  },
  stateLayerOpacity: 'hover/focus/pressed reference md.sys.state.* — resolved through ./theme STATE_LAYER_OPACITY (sys.json), never duplicated here. Quirk carried over from the segmented set: the hub\'s pressed.state-layer.opacity token cites md.sys.state.focus.state-layer-opacity (0.1), numerically equal to pressed (0.1) — STATE_LAYER_OPACITY.pressed is used either way',
  behavior: {
    minTouchTarget: 48,
    minTouchTargetSource: 'hub accessibility.md: \'Each button in a group should have a minimum 48x48dp target\' = sys.json a11y.minTouchTarget; the 40dp sm container lifts with VERTICAL-ONLY hitSlop (4pt top/bottom) — horizontal slop would overlap the adjacent segment\'s touch target across the 2dp gap',
    focusOrder: 'hub accessibility.md: the group container is not focusable; initial focus lands on the first button, Tab moves through the buttons, Space/Enter activates — the per-segment role=button (no group role) matches; recorded, nothing to change',
    overflow: 'see notExposed.overflow',
    density: 'see notExposed.density',
    adaptive: 'see notExposed.adaptive',
  },
  motion: {
    pressExpand: {
      source: 'md.comp.button-group.standard.(xsmall…xlarge).pressed.item.width.multiplier = 15 percent + pressed.item.width.motion.spring.(stiffness|dampening) = md.sys.motion.spring.standard.fast.spatial.*; androidx ButtonGroupDefaults.ExpandedRatio = 0.15f animated on MotionSchemeKeyTokens.FastSpatial. The multiplier and spring are COMPONENT TOKENS (tokens.ts: standard.<size>.pressed.item.width.*); this file keeps only the non-token projection note.',
      springProjection: {
        durationMs: 250,
        status: 'NON-TOKEN engineering mapping: nsh\'s LayoutAnimation expresses a spring as a damping fraction + duration; the damping fraction is the standard fast-spatial token (0.9) read live from tokens.ts, and 250ms is the medium1 duration projection (≈ medium1). The spring\'s stiffness row is consumed by `springTransition` for the corner morph; neither number is a second spec copy. The expand and the release commit share one config.',
      },
      widthMultiplier: {
        status: 'APPLIED — weighted-share model over padding-free shells: in expand mode each segment is wrapped in a layout shell that carries flexBasis 0 + the flex weights (resting weight 1 per segment, the pressed segment 1+ratio, each neighbor 1−ratio/(count−1)); the visual segment fills its shell at width 100%. The shell must carry the weights because the layout engine floors every flex item\'s flex basis at its padding+border sum — weights on the padded segment itself would redistribute only the pool left over after the side paddings (measured ≈3.7%–8.3% instead of 15% on the packaged web build (2026-10-28); root cause taffy flexbox.rs flex_basis.max(padding_border_sum)), while the shell\'s basis 0 survives the floor and the weights share the full (inner − gaps) width. The pressed segment therefore gains exactly `ratio` (15%) of its resting share, funded proportionally by the neighbors.',
      },
      hubVariantDelta: 'the hub gives the WIDTH interaction to the STANDARD button group (\'Standard button groups add interaction between adjacent buttons\'; \'Connected button groups don\'t add any interaction between buttons when selected or activated. They only affect the shape of the button being selected or activated\'). androidx implements both variants on ONE ButtonGroup composable whose animateWidth expand/compress is this mechanism, gated per child. This API\'s ConnectedButtonGroup keeps the legacy expandOnPress prop (default false — the resting connected look matches the hub; opting in adds the standard group\'s width behavior on top of the connected look).',
    },
    shapeMorph: {
      source: 'the size sets\' inner-corner (rest small) / pressed.inner-corner (extra-small) / selected.inner-corner (50 percent = full) rows + hub Behavior/States: in a connected group only the pressed/selected button\'s shape changes',
      status: 'APPLIED — the segment\'s facing-edge corners morph rest 8 → 4 while pressed (activeStyle) and → full when selected; the outer silhouette corners stay at the full radius throughout. The morph rides the borderRadius transition group approximating the standard fast-spatial spring (springTransition; the split-button deviation note applies — if the engine maps the group to the uniform radius only, the morph snaps: visual-only degradation).',
    },
    containerColor: 'the segment backgroundColor (+ borderRadius, the shape morph) transitions with the standard press spring projection (springTransition); the hub set defines no container-color duration token',
  },
} satisfies ButtonGroupTokenData
