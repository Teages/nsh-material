/**
 * The toolbar family's component tokens — the hub's `md.comp.toolbar` sets,
 * namespace `comp.toolbar.*`. BOTH nsh families (DockedToolbar and
 * FloatingToolbar) render this ONE component spec, so the definitions live here
 * ONCE: the floating family imports this module (one-way dependency), and
 * neither family defines a competing `comp.toolbar` tree.
 *
 * The hub ships the toolbar as FIVE sets that compose:
 *
 *   md.comp.toolbar.standard      33 rows — the default color configuration
 *   md.comp.toolbar.vibrant       33 rows — the high-emphasis color configuration
 *   md.comp.toolbar.docked         7 rows — docked geometry
 *   md.comp.toolbar.floating      18 rows — floating geometry/color
 *   md.comp.toolbar.floating.fab  15 rows — the with-FAB geometry/colors
 *
 * The multi-word hub id is camelCased exactly like `carousel-item` /
 * `nav-bar`: `md.comp.toolbar` → `comp.toolbar`, and `TOOLBAR_TOKEN_NAME` is
 * the registration key / override address.
 *
 * The baseline set (`md.comp.bottom-app-bar`, 6 rows) is NOT this component:
 * the hub marks it "not recommended" for Expressive. Its rows stay transcribed
 * (never applied) in ./tokens.json's `deprecated.bottomAppBar`.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   standard.<hovered|focused|pressed>...
 *   standard.<...> — all 33 color rows live under `standard`:
 *   standard.container.{color,shape}
 *   standard.button.container.color
 *   standard.selected.button.container.color
 *   standard.{icon,labelText}.color
 *   standard.selected.{icon,labelText}.color
 *   standard.disabled.{icon,labelText}.{color,opacity}
 *   standard.<hovered|focused|pressed>.stateLayer.{color,opacity}
 *   standard.<hovered|focused|pressed>.{icon,labelText}.color
 *   standard.selected.<hovered|focused|pressed>.stateLayer.color
 *   standard.selected.<hovered|focused|pressed>.{icon,labelText}.color
 *   vibrant.* — the same 33 rows over the vibrant roles
 *
 *   docked.container.{color,height,leadingSpace,trailingSpace,maxSpacing,
 *                     minSpacing,shape}
 *
 *   floating.standard.container.color        (deprecated row, see below)
 *   floating.vibrant.container.color         (deprecated row)
 *   floating.vibrant.button.unselected.{icon,text}.color   (deprecated rows)
 *   floating.vibrant.button.selected.{icon,text,container}.color (deprecated)
 *   floating.container.height                (deprecated row)
 *   floating.horizontal.container.{height,externalSpace}
 *   floating.vertical.container.{width,externalSpace}
 *   floating.container.{leadingSpace,trailingSpace,externalPadding,
 *                       betweenSpace,shape,elevation}
 *   floating.fab.betweenSpace
 *   floating.fab.standard.container.color
 *   floating.fab.standard.icon.color
 *   floating.fab.vibrant.container.color
 *   floating.fab.vibrant.icon.color
 *   floating.fab.container.{height,width,shape,elevation}
 *   floating.fab.icon.size
 *   floating.fab.medium.container.{height,width,shape,elevation}
 *   floating.fab.medium.icon.size
 *
 * (HOUSE EXTENSION) item.labelText.{font,size,lineHeight,tracking,weight,type}
 * — no toolbar set publishes a label TYPOGRAPHY row, and the androidx
 * FloatingToolbar carries no text at all. The pre-rebuild label-md default is
 * kept as an explicit house row so the floating family's expanded labels stay
 * themeable; it is documented as a house extension in both JSON files.
 *
 * Rows that are NOT applied are recorded in ./tokens.json:
 *
 * - the seven `floating.*` rows the hub itself marks "Deprecating this token
 *   here and putting it into the color token set" duplicate the standard /
 *   vibrant rows above → `deprecated.floatingLegacyRows`.
 * - `floating.container.height` and `floating.container.external-padding` are
 *   superseded by the horizontal/vertical variants → `deprecated` (the rows
 *   stay addressable in this file, they are simply not read by a renderer).
 * - `floating.*.container.external-space` is POSITIONING guidance (the host
 *   places a floating toolbar) → `notExposed.floatingExternalSpace`.
 * - most `floating.fab.*` rows belong to the caller's Fab element (the toolbar
 *   API has no FAB slot); the docked renderer reads `betweenSpace` +
 *   `container.width` for its measured FAB reserve → `notExposed.fabRows`.
 * - `docked.container.color` duplicates `standard.container.color` → same
 *   `deprecated` note.
 *
 * ## Where the tables come from
 *
 * Hub `components/toolbars/specs.md` snapshot 2026-05-18 (`md.comp.toolbar.*`),
 * cross-checked against androidx material3 `FloatingToolbar.kt` +
 * `tokens/FloatingToolbarTokens.kt` (v12_0_0). The hub wins on conflicts; the
 * androidx deltas are recorded here and in ./tokens.json.
 *
 * - **standard** (low emphasis): container AND item fill `surfaceContainer`,
 *   selected pill `secondaryContainer`, content `onSurfaceVariant`, selected
 *   content `onSecondaryContainer`, the three interaction state layers riding
 *   those content roles, and the disabled CONTENT `onSurface` @0.38.
 * - **vibrant** (high emphasis): container and item fill `primaryContainer`,
 *   selected pill `surfaceContainer`, content `onPrimaryContainer`, selected
 *   content `onSurface`; the interaction rows ride those roles.
 * - **docked**: 64dp high bar, 16/16 leading/trailing space, 32dp max and 4dp
 *   min between-item spacing, `corner.none` shape. The set's own container
 *   color row is the hub's "Moving this token to the color token set" duplicate
 *   — the renderer fills the bar from `standard`/`vibrant.container.color`.
 * - **floating**: `corner.full`, elevation `level3`, 64dp cross-size
 *   (horizontal height / vertical width), 8/8 leading/trailing space, 4dp
 *   between-space, 16dp horizontal / 24dp vertical external positioning space.
 *   androidx's `FloatingToolbarDefaults` rests at Elevation0 with a "TODO read
 *   from token" comment — the hub's level3 row wins.
 * - **floating.fab**: 56dp corner-large level1 expanded FAB, 80dp
 *   corner-large-increased level2 medium FAB, 8dp toolbar→FAB gap.
 * - **state-layer opacities** are the md.sys state rates, read through the
 *   `md.sys.state.<state>.stateLayerOpacity` rows — never duplicated.
 * - **disabled**: the disabled icon/label-text rows are split into a color row
 *   (`onSurface`) and its own opacity row (0.38); the renderer composes them
 *   with `withAlpha`. There is NO disabled container row — the item keeps its
 *   per-state fill (the androidx `DisabledActiveContainerColor =
 *   SelectedContainerColor` pattern).
 *
 * ## Leaf contracts
 *
 * The bar fill and the two label colors land in animatable View `backgroundColor`
 * / Text `color` slots → `AnimatedColor`. The item fills also feed the
 * hover/focus `stateLayerBackground` composites, the icon rows paint the Icon's
 * Canvas color, and the state-layer rows feed those composites, the ripple ink
 * and the Android `android.ripple` color → `StaticColor`. Geometry rows are
 * plain numbers; shape rows are `CornerToken | "full"` (`full` is
 * container-relative); elevations are `ElevationRow`s.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  ComponentTokenTree,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
  TypescaleRow,
} from "../../foundation/material-theme";
import {
  type CornerToken,
  type RoleName,
  type TypeRole,
  stateLayerBackground,
  typeStyleFrom,
  withAlpha,
} from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's namespace `md.comp.toolbar`. The registration key IS the override
 * address: `md.comp.toolbar.*`. */
export const TOOLBAR_TOKEN_NAME = "toolbar";

/** The standard set's disabled content opacity
 * (disabled.icon/label-text.opacity = 0.38 in BOTH configurations). */
export const TOOLBAR_DISABLED_OPACITY = 0.38;

/** The house label TYPOGRAPHY row: its five columns plus the `type` aggregate
 * the expanded labels receive. */
export interface ToolbarLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One interaction row's state-layer color. The selected group shares the
 * unselected group's opacity row (the hub prints one opacity per state). */
export interface ToolbarStateLayerTokenContract {
  readonly color: StaticColor;
}

/** The unselected interaction row carries the state's own opacity row. */
export interface ToolbarInteractionStateLayerTokenContract
  extends ToolbarStateLayerTokenContract {
  readonly opacity: number;
}

/** One interaction row (`hovered` / `focused` / `pressed`) — unselected. */
export interface ToolbarInteractionTokenContract {
  readonly stateLayer: ToolbarInteractionStateLayerTokenContract;
  /** Static: the Icon Canvas paint. */
  readonly icon: { readonly color: StaticColor };
  /** Static: the hover/focus layers `blend` into the fill. */
  readonly labelText: { readonly color: StaticColor };
}

/** One interaction row under `selected` (the opacity lives on the shared
 * unselected row, so it is absent here). */
export interface ToolbarSelectedInteractionTokenContract {
  readonly stateLayer: ToolbarStateLayerTokenContract;
  readonly icon: { readonly color: StaticColor };
  readonly labelText: { readonly color: StaticColor };
}

/** The selected group of one color configuration. */
export interface ToolbarSelectedTokenContract {
  readonly button: { readonly container: { readonly color: StaticColor } };
  readonly icon: { readonly color: StaticColor };
  readonly labelText: { readonly color: StaticColor };
  readonly hovered: ToolbarSelectedInteractionTokenContract;
  readonly focused: ToolbarSelectedInteractionTokenContract;
  readonly pressed: ToolbarSelectedInteractionTokenContract;
}

/** One color configuration (`md.comp.toolbar.<standard|vibrant>`, 33 rows). */
export interface ToolbarColorSetTokenContract {
  readonly container: {
    /** Animated: the bar View's `backgroundColor`. */
    readonly color: AnimatedColor;
    /** `corner.full` is container-relative. */
    readonly shape: CornerToken | "full";
  };
  /** The unselected item fill. Static: it is the hover/focus blend input. */
  readonly button: { readonly container: { readonly color: StaticColor } };
  readonly icon: { readonly color: StaticColor };
  readonly labelText: { readonly color: StaticColor };
  readonly hovered: ToolbarInteractionTokenContract;
  readonly focused: ToolbarInteractionTokenContract;
  readonly pressed: ToolbarInteractionTokenContract;
  readonly selected: ToolbarSelectedTokenContract;
  readonly disabled: {
    readonly icon: { readonly color: StaticColor; readonly opacity: number };
    readonly labelText: { readonly color: StaticColor; readonly opacity: number };
  };
}

/** `md.comp.toolbar.docked` — 7 rows. */
export interface ToolbarDockedTokenContract {
  readonly container: {
    /** DEPRECATED duplicate of `standard.container.color` (the hub's own
     * "moving this token to the color token set"); kept addressable, not read. */
    readonly color: AnimatedColor;
    readonly height: number;
    readonly leadingSpace: number;
    readonly trailingSpace: number;
    readonly maxSpacing: number;
    readonly minSpacing: number;
    readonly shape: CornerToken | "full";
  };
}

/** `md.comp.toolbar.floating` — 18 rows. */
export interface ToolbarFloatingTokenContract {
  /** DEPRECATED duplicates of `standard.container.color`. */
  readonly standard: { readonly container: { readonly color: AnimatedColor } };
  /** DEPRECATED duplicates of the vibrant color-set rows. */
  readonly vibrant: {
    readonly container: { readonly color: AnimatedColor };
    readonly button: {
      readonly unselected: {
        readonly icon: { readonly color: StaticColor };
        readonly text: { readonly color: StaticColor };
      };
      readonly selected: {
        readonly icon: { readonly color: StaticColor };
        readonly text: { readonly color: StaticColor };
        readonly container: { readonly color: StaticColor };
      };
    };
  };
  /** `floating.horizontal.container.*` — md.comp.toolbar.floating.horizontal.container.*. */
  readonly horizontal: {
    readonly container: { readonly height: number; readonly externalSpace: number };
  };
  /** `floating.vertical.container.*` — md.comp.toolbar.floating.vertical.container.*. */
  readonly vertical: {
    readonly container: { readonly width: number; readonly externalSpace: number };
  };
  readonly container: {
    /** DEPRECATED (superseded by horizontal/vertical.container.*). */
    readonly height: number;
    readonly leadingSpace: number;
    readonly trailingSpace: number;
    /** DEPRECATED (superseded by horizontal/vertical.container.externalSpace). */
    readonly externalPadding: number;
    readonly betweenSpace: number;
    readonly shape: CornerToken | "full";
    readonly elevation: ElevationRow;
  };
  /** `md.comp.toolbar.floating.fab` — 15 rows. */
  readonly fab: {
    readonly betweenSpace: number;
    readonly standard: {
      readonly container: { readonly color: StaticColor };
      readonly icon: { readonly color: StaticColor };
    };
    readonly vibrant: {
      readonly container: { readonly color: StaticColor };
      readonly icon: { readonly color: StaticColor };
    };
    readonly container: {
      readonly height: number;
      readonly width: number;
      readonly shape: CornerToken | "full";
      readonly elevation: ElevationRow;
    };
    readonly icon: { readonly size: number };
    readonly medium: {
      readonly container: {
        readonly height: number;
        readonly width: number;
        readonly shape: CornerToken | "full";
        readonly elevation: ElevationRow;
      };
      readonly icon: { readonly size: number };
    };
  };
}

/** (HOUSE EXTENSION) the expanded labels' typography row. */
export interface ToolbarItemTokenContract {
  readonly labelText: ToolbarLabelTextTokenContract;
}

/** `md.comp.toolbar.*` — the toolbar family's PUBLIC value contract. */
export interface ToolbarTokenContract {
  readonly standard: ToolbarColorSetTokenContract;
  readonly vibrant: ToolbarColorSetTokenContract;
  readonly docked: ToolbarDockedTokenContract;
  readonly floating: ToolbarFloatingTokenContract;
  readonly item: ToolbarItemTokenContract;
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (a View `backgroundColor`, a Text
 * `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: "hover", focused: "focus", pressed: "pressed" } as const;

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. */
function typescaleColumns(
  role: TypeRole,
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

/** The house label row is label-medium (the pre-rebuild continuity default). */
const LABEL_ROLE: TypeRole = "labelMedium";

const ITEM_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { item: { labelText: TypeColumnNodes } }).item.labelText;

/** One color configuration's 33 rows (`md.comp.toolbar.<standard|vibrant>`). */
function colorSet(set: {
  container: RoleName;
  buttonContainer: RoleName;
  selectedButtonContainer: RoleName;
  content: RoleName;
  selectedContent: RoleName;
  stateLayer: RoleName;
  selectedStateLayer: RoleName;
}): ComponentDefaults<ToolbarColorSetTokenContract> {
  /** The unselected interaction row of one state: its own color + opacity. */
  const interaction = (state: keyof typeof STATE_KEY): ComponentDefaults<ToolbarInteractionTokenContract> => ({
    stateLayer: {
      color: colorRef(set.stateLayer),
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    icon: { color: colorRef(set.content) },
    labelText: { color: colorRef(set.content) },
  });
  /** The selected interaction row of one state (the opacity is shared). */
  const selectedInteraction = (
    state: keyof typeof STATE_KEY,
  ): ComponentDefaults<ToolbarSelectedInteractionTokenContract> => ({
    stateLayer: { color: colorRef(set.selectedStateLayer) },
    icon: { color: colorRef(set.selectedContent) },
    labelText: { color: colorRef(set.selectedContent) },
  });
  return {
    container: {
      // Animated: the bar View's backgroundColor.
      color: animatedColorRef(set.container),
      // md.sys.shape.corner.full — container-relative.
      shape: "full",
    },
    // md.comp.toolbar.<set>.button.container.color — the unselected item fill.
    button: { container: { color: colorRef(set.buttonContainer) } },
    // md.comp.toolbar.<set>.icon.color / label-text.color.
    icon: { color: colorRef(set.content) },
    labelText: { color: colorRef(set.content) },
    // md.comp.toolbar.<set>.<state>.state-layer / icon / label-text.
    hovered: interaction("hovered"),
    focused: interaction("focused"),
    pressed: interaction("pressed"),
    selected: {
      // md.comp.toolbar.<set>.selected.button.container.color.
      button: { container: { color: colorRef(set.selectedButtonContainer) } },
      // md.comp.toolbar.<set>.selected.{icon,label-text}.color.
      icon: { color: colorRef(set.selectedContent) },
      labelText: { color: colorRef(set.selectedContent) },
      hovered: selectedInteraction("hovered"),
      focused: selectedInteraction("focused"),
      pressed: selectedInteraction("pressed"),
    },
    disabled: {
      // md.comp.toolbar.<set>.disabled.icon/label-text.{color,opacity} —
      // on-surface @0.38, composed by the resolver with `withAlpha`.
      icon: { color: colorRef("onSurface"), opacity: TOOLBAR_DISABLED_OPACITY },
      labelText: { color: colorRef("onSurface"), opacity: TOOLBAR_DISABLED_OPACITY },
    },
  };
}

/** `md.comp.toolbar.*` — the toolbar family's token definitions, CHECKED
 * against the contract above. */
export const TOOLBAR_TOKENS: ComponentDefaults<ToolbarTokenContract> = {
  // md.comp.toolbar.standard: container/button.container surface-container;
  // selected.button.container secondary-container; icon/label-text
  // on-surface-variant; selected content on-secondary-container; the state
  // layers ride the content roles; disabled on-surface @0.38.
  standard: colorSet({
    container: "surfaceContainer",
    buttonContainer: "surfaceContainer",
    selectedButtonContainer: "secondaryContainer",
    content: "onSurfaceVariant",
    selectedContent: "onSecondaryContainer",
    stateLayer: "onSurfaceVariant",
    selectedStateLayer: "onSecondaryContainer",
  }),
  // md.comp.toolbar.vibrant: container/button.container primary-container;
  // selected.button.container surface-container; content on-primary-container;
  // selected content on-surface; the state layers ride the content roles.
  vibrant: colorSet({
    container: "primaryContainer",
    buttonContainer: "primaryContainer",
    selectedButtonContainer: "surfaceContainer",
    content: "onPrimaryContainer",
    selectedContent: "onSurface",
    stateLayer: "onPrimaryContainer",
    selectedStateLayer: "onSurface",
  }),
  // md.comp.toolbar.docked (7 rows).
  docked: {
    container: {
      // DEPRECATED duplicate of standard.container.color ("Moving this token
      // to the color token set"). Not read; kept addressable.
      color: animatedColorRef("surfaceContainer"),
      height: 64,
      leadingSpace: 16,
      trailingSpace: 16,
      maxSpacing: 32,
      minSpacing: 4,
      shape: "none",
    },
  },
  // md.comp.toolbar.floating (18 rows).
  floating: {
    // DEPRECATED duplicate of standard.container.color.
    standard: { container: { color: animatedColorRef("surfaceContainer") } },
    // DEPRECATED duplicates of the vibrant color-set rows.
    vibrant: {
      container: { color: animatedColorRef("primaryContainer") },
      button: {
        unselected: {
          icon: { color: colorRef("onPrimaryContainer") },
          text: { color: colorRef("onPrimaryContainer") },
        },
        selected: {
          icon: { color: colorRef("onSurface") },
          text: { color: colorRef("onSurface") },
          container: { color: colorRef("surfaceContainer") },
        },
      },
    },
    horizontal: {
      container: {
        height: 64,
        // Positioning guidance (minimum margin from the window edge).
        externalSpace: 16,
      },
    },
    vertical: {
      container: {
        width: 64,
        externalSpace: 24,
      },
    },
    container: {
      // DEPRECATED: superseded by horizontal/vertical.container.height.
      height: 64,
      leadingSpace: 8,
      trailingSpace: 8,
      // DEPRECATED: superseded by horizontal/vertical.container.externalSpace.
      externalPadding: 16,
      betweenSpace: 4,
      shape: "full",
      // md.sys.elevation.level3 — androidx rests at level0 with a
      // "TODO read from token" comment; the hub row wins.
      elevation: (md) => md.sys.elevation.level3,
    },
    // md.comp.toolbar.floating.fab (15 rows).
    fab: {
      betweenSpace: 8,
      standard: {
        container: { color: colorRef("secondaryContainer") },
        icon: { color: colorRef("onSecondaryContainer") },
      },
      vibrant: {
        container: { color: colorRef("tertiaryContainer") },
        icon: { color: colorRef("onTertiaryContainer") },
      },
      container: {
        height: 56,
        width: 56,
        shape: "large",
        elevation: (md) => md.sys.elevation.level1,
      },
      icon: { size: 24 },
      medium: {
        container: {
          height: 80,
          width: 80,
          shape: "largeIncreased",
          elevation: (md) => md.sys.elevation.level2,
        },
        icon: { size: 28 },
      },
    },
  },
  // (HOUSE EXTENSION) the expanded labels' label-medium row.
  item: {
    labelText: typescaleColumns(LABEL_ROLE, ITEM_LABEL_COLUMNS),
  },
};

/** DEPRECATED alias: the pre-migration name of the shared `comp.toolbar` tree. */
export const DOCKED_TOOLBAR_TOKENS = TOOLBAR_TOKENS;

/** DEPRECATED alias of the shared disabled-content opacity row. */
export const DOCKED_TOOLBAR_DISABLED_OPACITY = TOOLBAR_DISABLED_OPACITY;

/** DEPRECATED contract aliases (the pre-migration per-family names now name the
 * one shared `comp.toolbar` contract). */
export type DockedToolbarTokenContract = ToolbarTokenContract;
export type FloatingToolbarTokenContract = ToolbarTokenContract;

/** The interaction a toolbar item resolves its CONTENT rows for. The hub
 * names the rows `hovered`/`focused`/`pressed`; `rest` reads the selection's
 * resting rows. The renderers track hover/focus/press and pass the live one,
 * so an override of e.g. `standard.hovered.labelText.color` reaches the exact
 * Icon/Text that state paints (list/chip precedent). */
export type ToolbarItemInteraction = "rest" | "hovered" | "focused" | "pressed";

/** The resolved colors of one toolbar item row — what a renderer paints and
 * what the headless fixtures probe. */
export interface ToolbarResolvedItemColors {
  /** The item's fill for its selection state (no disabled override). */
  readonly container: string;
  /** The icon paint for the live interaction (disabled: the composed
   * on-surface @0.38). */
  readonly content: string;
  /** The label-text color for the live interaction (disabled: the composed
   * on-surface @0.38). */
  readonly label: string;
  /** The pressed state-layer color (the ripple ink). */
  readonly stateLayer: string;
  readonly hoverBackground: string;
  readonly focusBackground: string;
  /** The pressed layer at its own opacity (the Android ripple color). */
  readonly ripple: string;
}

/** The node subtree of one color configuration. */
export type ToolbarColorSetTree = ComponentTokenTree<ToolbarColorSetTokenContract>;

/** Resolves one color configuration for a selection/disabled state. Exported
 * because the headless tests can only read TEXT spans, so the fixtures bind
 * probe Texts to this same resolver; the renderers consume it too. Pure token
 * reads: call it inside JSX/computed when it must be reactive. */
export function resolveToolbarItemColors(
  set: ToolbarColorSetTree,
  state: {
    selected?: boolean;
    disabled?: boolean;
    /** The live interaction whose content rows paint (default `rest`). */
    interaction?: ToolbarItemInteraction;
  } = {},
): ToolbarResolvedItemColors {
  const selected = state.selected ?? false;
  const interaction = state.interaction ?? "rest";
  // The hub prints the interaction rows PER SELECTION STATE, while each
  // state's OPACITY row is shared (not `selected.`-prefixed), so the color
  // comes from the selection's own row and the alpha from the shared row.
  const layerColor = (row: keyof typeof STATE_KEY) =>
    selected ? set.selected[row].stateLayer.color() : set[row].stateLayer.color();
  const layerOpacity = (row: keyof typeof STATE_KEY) => set[row].stateLayer.opacity();
  const container = selected
    ? set.selected.button.container.color()
    : set.button.container.color();
  // The interaction CONTENT rows: the hub prints icon/label-text color per
  // state for BOTH selection groups (their values equal the resting row's
  // today, so only an explicit override proves the row is live).
  const contentRow =
    interaction === "rest"
      ? null
      : selected
        ? set.selected[interaction]
        : set[interaction];
  const icon = contentRow
    ? contentRow.icon.color()
    : selected
      ? set.selected.icon.color()
      : set.icon.color();
  const label = contentRow
    ? contentRow.labelText.color()
    : selected
      ? set.selected.labelText.color()
      : set.labelText.color();
  const hoverBackground = stateLayerBackground(
    container,
    layerColor("hovered"),
    layerOpacity("hovered"),
  );
  const focusBackground = stateLayerBackground(
    container,
    layerColor("focused"),
    layerOpacity("focused"),
  );
  const pressedColor = layerColor("pressed");
  const ripple = withAlpha(pressedColor, layerOpacity("pressed"));
  if (state.disabled) {
    return {
      container,
      // The disabled rows split color + opacity; compose them here so an
      // override of either leaf reaches the painted value.
      content: withAlpha(set.disabled.icon.color(), set.disabled.icon.opacity()),
      label: withAlpha(set.disabled.labelText.color(), set.disabled.labelText.opacity()),
      stateLayer: pressedColor,
      hoverBackground,
      focusBackground,
      ripple,
    };
  }
  return {
    container,
    content: icon,
    label,
    stateLayer: pressedColor,
    hoverBackground,
    focusBackground,
    ripple,
  };
}
