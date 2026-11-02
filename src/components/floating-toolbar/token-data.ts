/**
 * FloatingToolbar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * The floating toolbar's NON-TOKEN data. The hub ships docked and floating toolbars as ONE component (`md.comp.toolbar`), so every hub ROW (the standard/vibrant color sets, floating geometry/elevation, the with-FAB set) is a component TOKEN in the owning family's ../docked-toolbar/tokens.ts (namespace comp.toolbar.*, registration key "toolbar") and is re-exported by ./tokens.ts. This file keeps only the androidx/house MEASUREMENTS that are not hub rows (the symmetric ContentPadding, the item cell/icon sizes, the expanded-label metrics) plus the motion/overflow techniques. The pre-migration color-table and notExposed transcriptions (vibrant colorway, with-FAB set) moved into the shared token tree / the owner's JSON.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, SpringToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface FloatingToolbarTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'expanded': string
    'direction.horizontal': string
    'direction.vertical': string
    'value/onChange/onItemPress': string
    'icon': string
    'disabledIds': string
    'class/style': string
  }
  measurements: {
    $comment: string
    contentPadding: number
    contentPaddingSource: string
    items: {
      iconSize: number
      cell: number
      shape: CornerToken | 'full'
      source: string
      expandedIconLabelSpace: number
      expandedPadding: number
      expandedStackSpace: number
      sourceNote: string
    }
  }
  motion: {
    expandMorph: {
      source: string
      spring: SpringToken
      springDamping: number
      springDurationMs: number
      labelFade: {
        property: string
        status: string
      }
      appliedNote: string
    }
    scrollBehavior: {
      androidx: string
      status: string
    }
    touchExploration: string
  }
  overflow: {
    $comment: string
    source: string
    menu: string
    scroll: string
    capacity: string
    evidence: string
  }
}

/** `floating-toolbar` design data — values transcribed with their sources in the records below. */
export const FLOATING_TOOLBAR_TOKEN_DATA = {
  $comment: 'The floating toolbar\'s NON-TOKEN data. The hub ships docked and floating toolbars as ONE component (`md.comp.toolbar`), so every hub ROW (the standard/vibrant color sets, floating geometry/elevation, the with-FAB set) is a component TOKEN in the owning family\'s ../docked-toolbar/tokens.ts (namespace comp.toolbar.*, registration key "toolbar") and is re-exported by ./tokens.ts. This file keeps only the androidx/house MEASUREMENTS that are not hub rows (the symmetric ContentPadding, the item cell/icon sizes, the expanded-label metrics) plus the motion/overflow techniques. The pre-migration color-table and notExposed transcriptions (vibrant colorway, with-FAB set) moved into the shared token tree / the owner\'s JSON.',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/toolbars/(specs|guidelines|overview|accessibility).md — md.comp.toolbar.floating (18 tokens) + md.comp.toolbar.standard (33 tokens); guidelines Measurements/Position & orientation; accessibility touch/a11y rows',
    androidx: 'androidx-material3 FloatingToolbar.kt (both composables, FloatingToolbarDefaults: ContainerSize, ContainerExpandedElevation, ContentPadding, ScreenOffset, animationSpec, horizontal/vertical enter/exit transitions, ToolbarToFabGap) + tokens/FloatingToolbarTokens.kt (v12_0_0)',
  },
  apiMapping: {
    '$comment': 'the legacy API (kept verbatim per the rebuild contract) predates the hub\'s expansion/collapse reading: in androidx, expanded shows the leading/trailing slots while the main content is always visible; here expanded reveals the items\' labels. The API names and semantics are unchanged — these entries pin what each value means in hub terms.',
    'expanded': 'androidx HorizontalFloatingToolbar(expanded) — the controlled flag whose flip slides content in/out; here it reveals the items\' labels and grows the container along its main axis (one LayoutAnimation spring, see motion). androidx\'s scrollBehavior/exitAlwaysScrollBehavior is approximated as CALLER-controlled expanded (wire a scroll-direction signal); no internal scroll detection',
    'direction.horizontal': 'HorizontalFloatingToolbar — container.height 64dp (md.comp.toolbar.floating.horizontal.container.height); the row hugs its items\' width',
    'direction.vertical': 'VerticalFloatingToolbar — container.width 64dp (md.comp.toolbar.floating.vertical.container.width); the column hugs its items\' height; guidelines: \'Vertical toolbars aren\'t recommended for compact windows\'',
    'value/onChange/onItemPress': 'the hub defines no selection contract for toolbars (\'The toolbar has no interactions by default. All interactions are with the elements placed inside\' — accessibility.md); the legacy selected-item pill + action reporting rides md.comp.toolbar.standard.selected.button.* rows (the standard set\'s selected button treatment) and is kept verbatim',
    'icon': 'the item\'s icon slot upgrades to the Button precedent (icon NAME | element); the standard set\'s icon-size evidence (androidx ContentPadding doc: \'default size (24dp) icons\') applies to names — elements are the documented escape hatch that owns size and color',
    'disabledIds': 'md.comp.toolbar.standard.disabled.icon/label-text.{color,opacity} (on-surface @0.38) — the legacy prop name kept; the rebuild applies the rows to the CONTENT (icon + label), no longer fading the whole cell (prior-build delta)',
    'class/style': 'layout-only passthrough + structured-style override, per the L4 conventions (CONVENTIONS.md)',
  },
  measurements: {
    $comment: 'not hub token rows. The hub publishes the leading/trailing content spaces (8dp) but no symmetric vertical padding; androidx FloatingToolbarDefaults.ContentPadding = 8 on all four sides, so the renderer uses the published leading/trailing rows horizontally and this measured 8dp vertically.',
    contentPadding: 8,
    contentPaddingSource: 'androidx FloatingToolbarDefaults.ContentPadding = PaddingValues(8, 8, 8, 8) from ContainerLeadingSpace/ContainerTrailingSpace — the hub names only the leading/trailing rows; the androidx top/bottom 8dp is applied as the vertical content padding so the 48dp items center in the 64dp container. md.comp.toolbar.floating.container.{leading,trailing}-space supply the horizontal paddings.',
    items: {
      iconSize: 24,
      cell: 48,
      shape: 'full',
      source: 'androidx FloatingToolbarDefaults.ContentPadding kdoc (24dp icons in 48dp-min-target IconButtons); hub accessibility.md min 48x48 target + no-square-buttons guidance (\'Avoid using square icon buttons in floating toolbars\' → corner-full)',
      expandedIconLabelSpace: 8,
      expandedPadding: 8,
      expandedStackSpace: 4,
      sourceNote: 'expandedIconLabelSpace/expandedPadding: hub-silent for labeled floating items; 8dp matches the container leading/trailing space rows and every sibling set\'s icon-label gap (extended FAB 8, buttons 8). expandedStackSpace (vertical expanded: label under icon) projects the container between-space row (4dp) — engineering choices, recorded so tests pin them. Vertical expanded cells stay 48 wide (the 64dp vertical.container.width minus the 8dp paddings) with minHeight 48; a long label may wrap and grow the cell along the main axis (the container hugs). prior-build delta: the pre-rebuild expanded cells were 64×64 icon-over-label with a separate 32×56 inner pill — replaced by hub geometry (48dp cells whose own container IS the selected pill; selected.button.container.color). The label TYPOGRAPHY row is the house token comp.toolbar.item.labelText in the owner\'s tokens.ts.',
    },
  },
  motion: {
    expandMorph: {
      source: 'androidx FloatingToolbarDefaults.animationSpec() = MotionSchemeKeyTokens.FastSpatial (the expand/collapse animationSpec kdoc); the enter/exit transitions (horizontalEnter/ExitTransition = expandHorizontally/shrinkHorizontally, vertical equivalents) animate on the same spec; md.sys.motion.spring.fast.spatial.* (sys.json: stiffness 1400, damping 0.9 expressive)',
      spring: 'fastSpatial',
      springDamping: 0.9,
      springDurationMs: 250,
      labelFade: {
        property: 'opacity',
        status: 'applied — the config\'s create/delete phases fade the labels entering/leaving (the androidx transitions slide the content; the LayoutAnimation knob expresses appear/disappear as an opacity phase)',
      },
      appliedNote: 'nsh projection (the button-group pressExpand appliedNote pattern): AnimatedValue cannot bind width/height and LayoutAnimation expresses springs as a damping fraction + duration, so the fastSpatial spring is projected onto ONE LayoutAnimation config — springDamping 0.9 (the fast-spatial damping fraction; motion.ts\'s the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial) preset cannot be spread into a LayoutAnimationConfig), springDurationMs 250 ≈ medium1. The controlled `expanded` flip announces the config in an effect BEFORE the caller\'s commit lands (nsh layout-animation commands lead the batch); ONE config serves both directions of the morph.',
    },
    scrollBehavior: {
      androidx: 'FloatingToolbarScrollBehavior / exitAlwaysScrollBehavior(exitDirection: FloatingToolbarExitDirection Start|End|Top|Bottom, snapAnimationSpec = DefaultEffects, flingAnimationSpec = spline decay) — hides/shows the toolbar on content scroll',
      status: 'notExposed — approximated by the caller-controlled `expanded` prop (wire a scroll-direction signal); no internal scroll detection, matching the pre-rebuild header\'s recorded approximation',
    },
    touchExploration: 'androidx keeps the toolbar expanded when a touch-exploration service is active (TalkBack) — platform assistive-tech detection is outside nsh\'s surface, notExposed; the controlled prop stays the single source',
  },
  overflow: {
    $comment: 'The hub overflow treatment for toolbars. The hub never defines content scrolling as a toolbar behaviour: it mandates an overflow menu when actions do not fit. \'scrollable\' is the androidx implementation technique (the with-FAB layouts put their toolbar Row/Column in horizontalScroll/verticalScroll) and is exposed as an opt-in mode, not the default.',
    source: 'guidelines.md § Anatomy/Container: \'The floating toolbar’s container should be fully visible on screen. If more actions are needed, use an overflow menu.\' (§173); § Resizing/Floating: \'If there’s not enough space for all items, put them in an overflow menu in the trailing slot. As the window size expands, more actions can be revealed.\' (§326); § Presentation: \'Actions at the trailing edge of the toolbar can collapse into an overflow menu at smaller window sizes, and become visible again at larger sizes.\' (§364). androidx FloatingToolbar.kt with-FAB layouts scroll their content (horizontalScroll line 1591, verticalScroll line 1815) — the Scrollable…FloatingToolbarSample behaviour.',
    menu: 'the hub default; hidden trailing actions move into a trailing overflow menu (a MoreVert trigger opening the existing Menu)',
    scroll: 'opt-in: androidx\'s toolbar-content scroll technique; when actions exceed the measured container along the toolbar axis the items ride a native Scroll (no overflow menu). Precedence: the hub\'s overflow rule wins whenever a mode is not explicitly chosen — \'overflow\' defaults to none for backward compatibility, and the catalog\'s overflowing examples use overflow:menu while the scrollable examples opt into overflow:scroll.',
    capacity: 'overflow:menu computes the visible count from the toolbar\'s measured main-axis size (onLayout), the 48dp item / 4dp between-space / 8dp padding rows; the trailing overflow trigger keeps its 48dp touch target. The last hidden action remains reachable through the menu.',
    evidence: 'Headless tests observe the measured root frame via onLayout captions and the hidden/visible count through onOverflowChange; the menu\'s action press is driven with app.press.',
  },
} satisfies FloatingToolbarTokenData
