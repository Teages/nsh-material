/**
 * FabMenu design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * Provenance / behavior records for md.comp.fab-menu.*. EVERY applied value (the common geometry, the per-set elevations, the label typescale and all color rows) is a component TOKEN in ./tokens.ts under the hub namespace comp.fabMenu.* — this file records where they come from, what is NOT a hub row, and the motion/behavior/apimapping evidence. It no longer carries the geometry/elevation/color VALUE columns (the former `common`, `closeButtonElevation` and `itemElevation` tables): those were duplicated data next to the token tree and are now the addressable tree itself (see tokenTree.retiredDuplicates). Hub components/fab-menu/{specs,guidelines,accessibility,overview}.md snapshots 2026-05-18, cross-checked against androidx material3 FloatingActionButtonMenu.kt (v_11_0, which supplies the motion scheme the hub tables leave silent). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts's header, never silently merged. NOTE the hub RENAMED the legacy layout: items are 56dp title-medium rows in a *-container color set (the pre-rebuild build drew 48dp label-large neutral surfaceContainer pills — corrected here, delta recorded under legacy).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { SpringToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface FabMenuTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
    definition: string
  }
  tokenTree: {
    namespace: string
    registrationKey: string
    rows: {
      common: string
      closeButtonSets: string
      listItemSets: string
      disabled: string
    }
    elevation: string
  }
  apiMapping: {
    '$comment': string
    'fabVariant.primary': string
    'fabVariant.secondary': string
    'fabVariant.tertiary': string
    'fabVariant.surface': string
    'label (extended anchor)': string
  }
  androidxDelta: {
    $comment: string
    menuItemMinWidth: {
      value: number
      applied: string
      source: string
    }
    containerPadding: string
    itemLayout: string
  }
  shadowColor: {
    source: string
    delta: string
  }
  disabled: {
    source: string
    container: string
    content: string
    disabledSource: string
    androidx: string
  }
  stateLayers: {
    source: string
    hover: string
    focus: string
    pressed: string
    rule: string
    resolution: string
  }
  notExposed: {
    stateContentRows: string
  }
  motion: {
    $comment: string
    stagger: {
      source: string
      countSpring: SpringToken
      itemWidthSpring: SpringToken
      itemAlphaSpring: SpringToken
      applied: string
      rootCause: string
      exit: string
    }
    toggle: {
      source: string
      progressSpring: SpringToken
      applied: string
    }
  }
  behavior: {
    scrim: string
    alignment: string
    itemCount: string
    itemLabels: string
    itemHugging: string
    margins: string
    a11y: {
      anchor: string
      items: string
      minTouchTarget: string
      focusOrder: string
    }
    adaptive: string
  }
}

/** `fab-menu` design data — values transcribed with their sources in the records below. */
export const FAB_MENU_TOKEN_DATA = {
  $comment: 'Provenance / behavior records for md.comp.fab-menu.*. EVERY applied value (the common geometry, the per-set elevations, the label typescale and all color rows) is a component TOKEN in ./tokens.ts under the hub namespace comp.fabMenu.* — this file records where they come from, what is NOT a hub row, and the motion/behavior/apimapping evidence. It no longer carries the geometry/elevation/color VALUE columns (the former `common`, `closeButtonElevation` and `itemElevation` tables): those were duplicated data next to the token tree and are now the addressable tree itself (see tokenTree.retiredDuplicates). Hub components/fab-menu/{specs,guidelines,accessibility,overview}.md snapshots 2026-05-18, cross-checked against androidx material3 FloatingActionButtonMenu.kt (v_11_0, which supplies the motion scheme the hub tables leave silent). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts\'s header, never silently merged. NOTE the hub RENAMED the legacy layout: items are 56dp title-medium rows in a *-container color set (the pre-rebuild build drew 48dp label-large neutral surfaceContainer pills — corrected here, delta recorded under legacy).',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/fab-menu/specs.md — md.comp.fab-menu (common, 15 tokens) + md.comp.fab-menu.(primary|secondary|tertiary).close-button (15 each) + md.comp.fab-menu.(primary-container|secondary-container|tertiary-container) list items (19 each); guidelines.md (color pairing, 2–6 items, extended-FAB ban, appearing/transform, margins); accessibility.md (48dp targets, toggle-menu labeling, focus order)',
    androidx: 'androidx-material3 FloatingActionButtonMenu.kt (FloatingActionButtonMenu, FloatingActionButtonMenuItem, ToggleFloatingActionButton + defaults; MotionSchemeKeyTokens stagger)',
    definition: 'src/components/fab-menu/tokens.ts — FAB_MENU_TOKENS / FAB_MENU_TOKEN_NAME (\'fabMenu\' → comp.fabMenu.*), the single source of every applied row',
  },
  tokenTree: {
    namespace: 'comp.fabMenu',
    registrationKey: 'fabMenu',
    rows: {
      common: 'closeButton.container.{height,width,elevation,shape} + closeButton.icon.size + closeButton.betweenSpace; menuItem.container.{height,elevation,shape} + menuItem.labelText.{font,size,lineHeight,tracking,weight,type} + menuItem.icon.size + menuItem.{leadingSpace,iconLabelSpace,trailingSpace,betweenSpace}',
      closeButtonSets: '<primary|secondary|tertiary>.closeButton.{container.{color,shadowColor}, icon.color, hovered|focused|pressed.{container.elevation, stateLayer.{color,opacity}, icon.color}}',
      listItemSets: '<primaryContainer|secondaryContainer|tertiaryContainer>.listItem.{container.{color,shadowColor}, icon.color, labelText.color, hovered|focused|pressed.{container.elevation, stateLayer.{color,opacity}, icon.color, labelText.color}}',
      disabled: 'disabled.{container,content} (engineering derivation, see `disabled`)',
    },
    elevation: 'the REST rows are the common set\'s whole md.sys.elevation.level* nodes (closeButton.container.elevation = level3, menuItem.container.elevation = level0); the color sets own the interaction elevations (hovered = level4, focused/pressed = level3). Published as ElevationRow values (dp + boxShadow) and consumed through boxShadow, re-tinted with the set\'s container.shadowColor — no level NAME is copied into the renderer.',
  },
  apiMapping: {
    '$comment': 'the component API predates the hub sets; these entries pin what each API value means.',
    'fabVariant.primary': 'close-button color set md.comp.fab-menu.primary.close-button → comp.fabMenu.primary.closeButton + item set md.comp.fab-menu.primary-container → comp.fabMenu.primaryContainer.listItem (guidelines: \'Use the primary FAB menu color set with the primary or primary container FAB color styles\')',
    'fabVariant.secondary': 'comp.fabMenu.secondary.closeButton + comp.fabMenu.secondaryContainer.listItem',
    'fabVariant.tertiary': 'comp.fabMenu.tertiary.closeButton + comp.fabMenu.tertiaryContainer.listItem',
    'fabVariant.surface': 'no surface set exists (the hub ships three color sets, none surface) — maps to the PRIMARY sets, which are also the androidx defaults (containerColor = colorScheme.primaryContainer)',
    'label (extended anchor)': 'hub guidelines: \'Don\'t open a FAB menu from an extended FAB or any other component\' — the prop stays for backward compatibility; while open the anchor collapses to the official 56dp icon-only close button (see motion.toggle)',
  },
  androidxDelta: {
    $comment: 'androidx-only values the hub never publishes — recorded here, applied only where stated.',
    menuItemMinWidth: {
      value: 56,
      applied: 'the row\'s width floor (FAB_MENU_MIN_WIDTH, read from this record by ./index.tsx)',
      source: 'androidx FloatingActionButtonMenu.kt FabMenuItemMinWidth = ListItemContainerHeight (56dp). The hub defines NO min-width token, so this is deliberately NOT a token leaf.',
    },
    containerPadding: 'androidx pads the FAB by a non-token 16dp (24dp total) — recorded, not applied (the hub says the gap between the FAB and the menu \'can vary, but 4dp is recommended\'; the applied 8dp is the closeButton between-space row).',
    itemLayout: 'androidx lays items out with Arrangement.spacedBy(iconLabelSpace, CenterHorizontally) — the hub publishes no row width/alignment token; rows hug their content.',
  },
  shadowColor: {
    source: 'every applied set publishes container.shadow-color = md.sys.color.shadow (close button 3×, list item 3×)',
    delta: 'the leaf references md.sys.color.shadow (neutral tone 0, #000000) and both elements consume it through shadowWithColor(boxShadow, shadowColor), so a themed shadow color repaints the shadow. Same role as ../fab/tokens.json.',
  },
  disabled: {
    source: 'NO disabled rows exist in any md.comp.fab-menu set; the accessibility snapshot does not cover disabled items. Treatment = the md.sys.state defaults (the Button/Fab comp-set precedent).',
    container: 'on-surface @0.12 (derive leaf in ./tokens.ts)',
    content: 'on-surface @0.38 (derive leaf in ./tokens.ts; the same 0.38 is exported as FAB_MENU_DISABLED_CONTENT_OPACITY for element icons, which own their color)',
    disabledSource: 'the anchor additionally drops its shadow (Button/Fab disabledElevation precedent) — an elevation rule, not a color: item rows rest at level0 anyway, so only the anchor\'s shadow needs dropping (./index.tsx disabledStyle)',
    androidx: 'FloatingActionButtonMenuItem has no disabled parameter; itemDisabled is a legacy API affordance kept for callers',
  },
  stateLayers: {
    source: 'md.comp.fab-menu.<set>.<state>.state-layer.{color,opacity} rows of every color set — now token leaves (comp.fabMenu.*.hovered|focused|pressed.stateLayer)',
    hover: 'md.sys.state.hover.state-layer-opacity (0.08) — read as the row\'s own token, not a renderer constant',
    focus: 'md.sys.state.focus.state-layer-opacity (0.1)',
    pressed: 'md.sys.state.pressed.state-layer-opacity (0.1)',
    rule: 'the layer color is the set\'s content color (identical to icon.color and label-text.color in every set)',
    resolution: 'hover/focus render as flat blends on the element (colored with the set\'s hovered/focused state-layer rows); pressed renders as the single ripple — Android native android.ripple at the set\'s pressed row opacity, the ported ink elsewhere',
  },
  notExposed: {
    stateContentRows: 'every set\'s per-state icon.color / label-text.color repeats the enabled content color (hub States rule). The rows are published addressable (a theme may override them) and the pressed/disabled content reaches the label Text and the ink, but the item rows\' hover/focus/pressed are host STATE STYLES, which cannot restyle a child Icon/Text — so the per-state CONTENT rows resolve to the same value the enabled row paints. The per-state ELEVATIONS and STATE-LAYER OPACITIES are consumed (row styles).',
  },
  motion: {
    $comment: 'the hub fab-menu docs specify NO motion tokens; the official stagger lives in the androidx implementation and is transcribed here as evidence (androidx-applies rule), with the engine mapping recorded per value.',
    stagger: {
      source: 'androidx FloatingActionButtonMenu.kt: the visible item COUNT animates with MotionSchemeKeyTokens.SlowEffects (visibilityThreshold 1); each item\'s width factor springs with FastSpatial and its alpha with FastEffects',
      countSpring: 'slowEffects',
      itemWidthSpring: 'fastSpatial',
      itemAlphaSpring: 'fastEffects',
      applied: 'per-item entrance = FastEffects ALPHA SPRING (restored 2026-10-30; an interim ~150ms standard-timing projection was adopted under a now-disproved \'headless springs never resolve\' hypothesis and reverted) + FastSpatial translateY rise (12pt; the width-spring render since AnimatedValue cannot bind width), each delayed index×40ms (STAGGER_MS, the count-spring approximation). The stagger is strictly cosmetic — opacity/translate only, never the rows\' presence.',
      rootCause: 'the item-text test failures were fixture geometry, not motion: upward menus above the first Scroll rows are clipped at the scroll content origin by the headless screen engine (nsh-testing screen.rs shown()) — matching real-platform viewport clipping — fixed by a top spacer in playground/fixtures/fab-menu.tsx; headless springs DO resolve (headless/animation.rs runs the spring graph frame-by-frame)',
      exit: 'not applied — rows unmount instantly on close (legacy behavior; the official springs the count back to 0)',
    },
    toggle: {
      source: 'androidx ToggleFloatingActionButton (progress springs with FastSpatial; content \'typically an Icon that switches from an Add to a Close sign at 50% checked progress\'; containerColor lerps primaryContainer → primary, containerSize/containerCornerRadius/iconSize lerp to the close-button 56dp/full/20dp values) + hub guidelines Behavior/Appearing (\'The FAB should transform into the close button of the FAB menu\', transition originating from the FAB\'s top trailing corner)',
      progressSpring: 'fastSpatial',
      applied: 'discrete endpoints: the anchor is ONE persistent host whose container/content colors and shape swap with the open state, the color/elevation lerp approximated by the fast-effects background/boxShadow/borderRadius transition (theme.ts springTransition — documented approximation, not the spring); the Add→Close swap renders as the close glyph rotating −135°↔0° (the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial) — the legacy 135° add rotation; the two glyphs are the same cross 45° apart, so the rotation is the swap); the icon size swaps discretely 24↔20 (the Canvas size is not animatable); the labeled anchor collapses to the icon-only 56dp close button with an instant width change (the hub marks extended FABs not used with the menu, so this path is a non-recommended usage)',
    },
  },
  behavior: {
    scrim: 'NONE — no scrim token exists in any hub fab-menu set and androidx draws none; taps outside do not close (legacy behavior kept). Escape-to-close is a legacy addition with no hub/androidx counterpart (androidx handles only Tab focus order), kept per the preserve-legacy rule.',
    alignment: 'items right-aligned above the anchor — androidx horizontalAlignment = Alignment.End (default); hub: \'The FAB menu should be aligned to the trailing edge of the window\'',
    itemCount: '2–6 items (guidelines; not enforced by the API)',
    itemLabels: 'items always carry label text; icons optional (\'Only remove the icon if necessary\')',
    itemHugging: 'rows hug their contents — no fixed widths, no truncation (guidelines); the 56dp floor (androidxDelta.menuItemMinWidth) is the only minimum',
    margins: 'hub measurements: the FAB keeps 16dp screen margins; the gap between the FAB and the menu \'can vary, but 4dp is recommended\' (web measurement) — the applied gap is the common set\'s close-button between-space (8dp), the only token; androidx additionally pads the button by a non-token 16dp (total 24dp) — recorded as an androidxDelta, not applied',
    a11y: {
      anchor: 'hub accessibility (Android): the close button is labeled \'Toggle menu\', role button, with an expanded/collapsed state — applied as the anchor\'s default accessibilityLabel (overridable via anchorLabel) + accessibilityState.expanded',
      items: 'each item labeled with its UI text, role menuitem/button semantics',
      minTouchTarget: 'md.sys a11y 48dp (sys.json) — every element is 56dp, no hitSlop needed',
      focusOrder: 'hub: focus lands on the close button, then moves top item → bottom (androidx implements Tab-to-first-item); the engine\'s focus machinery owns tab order — no manual focus wiring applied',
    },
    adaptive: 'guidelines: larger FABs and 24dp margins on large windows; items may scroll behind the close button on short screens — display concerns of the host app; the component renders the static column (no scroll container in the API), recorded not applied',
  },
} satisfies FabMenuTokenData
