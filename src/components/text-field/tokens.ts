/**
 * The TextField family's component tokens — the hub prints TWO independent
 * component sets, so the family owns TWO namespaces:
 *
 *   md.comp.filled-text-field    → `comp.filledTextField`    (registration key "filledTextField")
 *   md.comp.outlined-text-field  → `comp.outlinedTextField`  (registration key "outlinedTextField")
 *
 * The multi-word hub namespace is camelCased exactly like `nav-bar` →
 * `navBar` / `carousel-item` → `carouselItem`; each set is its own
 * registration/override namespace, NOT one shared `comp.textField` tree.
 *
 * These are the token DEFINITIONS. Every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * field) or a disabled OPACITY row kept separate from its color so the
 * renderer composes `withAlpha(color, opacity)` at the consuming site; every
 * TYPOGRAPHY row publishes the hub's five COLUMN leaves (`font`, `size`,
 * `lineHeight`, `tracking`, `weight`) plus the `type` aggregate DERIVED from
 * exactly those columns; SHAPE rows are `md.sys.shape.corner.*` tokens;
 * LENGTH rows (container height, icon sizes, outline widths, indicator
 * heights) are plain numbers; state-layer opacity references
 * `md.sys.state.<state>.stateLayerOpacity`. No system value is duplicated
 * here.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 * Filled (89 rows):
 *   container.{color,height,shape}
 *   labelText.{color,font,lineHeight,size,weight,tracking,type}
 *   labelText.populated.{lineHeight,size}
 *   leadingIcon.{color,size} / trailingIcon.{color,size}
 *   activeIndicator.{height,color}
 *   supportingText.{type,color,font,lineHeight,size,weight,tracking}
 *   inputText.{color,font,lineHeight,size,weight,tracking,type}
 *   inputText.prefix.color / inputText.suffix.color / inputText.placeholder.color
 *   caret.color
 *   disabled.container.{color,opacity}
 *   disabled.labelText.{color,opacity}
 *   disabled.leadingIcon.{color,opacity} / disabled.trailingIcon.{color,opacity}
 *   disabled.supportingText.{color,opacity}
 *   disabled.inputText.{color,opacity}
 *   disabled.activeIndicator.{height,color,opacity}
 *   hover.labelText.color / hover.stateLayer.{color,opacity}
 *   hover.leadingIcon.color / hover.trailingIcon.color / hover.inputText.color
 *   hover.supportingText.color / hover.activeIndicator.{height,color}
 *   focus.labelText.color / focus.leadingIcon.color / focus.trailingIcon.color
 *   focus.inputText.color / focus.supportingText.color
 *   focus.activeIndicator.{height,color,thickness}
 *   error.activeIndicator.color / error.labelText.color / error.inputText.color
 *   error.supportingText.color / error.leadingIcon.color / error.trailingIcon.color
 *   error.focus.{activeIndicator.color,labelText.color,inputText.color,
 *                supportingText.color,leadingIcon.color,trailingIcon.color,
 *                caret.color}
 *   error.hover.{activeIndicator.color,labelText.color,inputText.color,
 *                supportingText.color,leadingIcon.color,trailingIcon.color,
 *                stateLayer.{color,opacity}}
 *
 * Outlined (84 rows):
 *   container.{height,shape}
 *   outline.{width,color}
 *   labelText.* (same row set as filled)
 *   leadingIcon.{color,size} / trailingIcon.{color,size}
 *   supportingText.* / inputText.* (same row set + prefix/suffix/placeholder)
 *   caret.color
 *   error.focus.caret.color
 *   disabled.labelText.{color,opacity}
 *   disabled.leadingIcon.{color,opacity} / disabled.trailingIcon.{color,opacity}
 *   disabled.outline.{width,color,opacity}
 *   disabled.supportingText.{color,opacity}
 *   disabled.inputText.{color,opacity}
 *   hover.labelText.color / hover.leadingIcon.color / hover.trailingIcon.color
 *   hover.outline.{width,color} / hover.inputText.color / hover.supportingText.color
 *   focus.labelText.color / focus.leadingIcon.color / focus.trailingIcon.color
 *   focus.outline.{width,color} / focus.inputText.color / focus.supportingText.color
 *   error.outline.color / error.labelText.color / error.inputText.color
 *   error.supportingText.color / error.leadingIcon.color / error.trailingIcon.color
 *   error.focus.{outline.color,labelText.color,inputText.color,
 *                supportingText.color,leadingIcon.color,trailingIcon.color}
 *   error.hover.{outline.color,labelText.color,inputText.color,
 *                supportingText.color,leadingIcon.color,trailingIcon.color}
 *
 * The hub's deprecated `focus.indicator.outline.*` rows (secondary/error/
 * thickness, marked "Deprecating - instead use focus outline tokens") are NOT
 * published: the applied redirect is the outlined set's `focus.outline.*`
 * rows. The non-token measurements/behavior notes live in ./tokens.json —
 * never invented here.
 *
 * ## Carried / borrowed rows (recorded, not invented)
 *
 * - The enabled `input-text.prefix/suffix/placeholder` rows are the only ones
 *   the hub publishes. There is no disabled prefix/suffix row, so the
 *   disabled field borrows the `disabled.input-text` color+opacity pair for
 *   both (documented in ./tokens.json notExposed.disabledPrefixSuffix).
 * - No disabled caret row exists; the enabled `caret.color` carries (the
 *   caret never shows while disabled).
 * - The filled set has no `error.container` row and the outlined set has no
 *   container color at all — the enabled fill/transparent container carries.
 * - The outlined set publishes NO state-layer rows; `stateLayer` is null. The
 *   hub's nested `focus.indicator.outline.*` rows are deprecated in favour of
 *   the focus outline rows, which ARE the applied 3dp focus ring
 *   (`focus.outline.width`); those deprecated rows are not published.
 * - `focus.activeIndicator.thickness` references
 *   `md.sys.state.focus-indicator.thickness`, which is `null` in the pinned
 *   sys snapshot; the explicit `focus.activeIndicator.height` row (2dp) is
 *   what the renderer draws. The leaf IS read: a theme assignment (sys row or
 *   the leaf) wins over the height row, so the null default is a value, not a
 *   dead path (recorded in notExposed.focusIndicatorThickness).
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contracts are declared BEFORE the defaults and the defaults
 * are checked as `ComponentDefaults<…>`; no public type ever comes from
 * `typeof`. Colors that feed a View/Text animatable slot are `AnimatedColor`;
 * colors that only feed a Canvas paint, `withAlpha`, or a state-layer blend
 * are `StaticColor`; shape rows are `CornerToken`; lengths/opacities are plain
 * numbers.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode, TypescaleRow } from "../../foundation/material-theme";
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's `md.comp.filled-text-field` registration key / override address
 * (`md.comp.filledTextField.*`). */
export const FILLED_TEXT_FIELD_TOKEN_NAME = "filledTextField";
/** The hub's `md.comp.outlined-text-field` registration key / override
 * address (`md.comp.outlinedTextField.*`). */
export const OUTLINED_TEXT_FIELD_TOKEN_NAME = "outlinedTextField";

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

/** One hub TYPOGRAPHY row: the five COLUMNS over a sys typescale role plus the
 * `type` aggregate derived from exactly those columns. */
export interface TextFieldTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** The hub's `label-text.*` row: the typography columns, the color, and the
 * `populated` size/line-height pair the floated label switches to. */
export interface TextFieldLabelTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor;
  readonly populated: { readonly lineHeight: number; readonly size: number };
}

/** The hub's `input-text.*` row: typography + color + the prefix/suffix/
 * placeholder sub-rows. */
export interface TextFieldInputTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor;
  readonly prefix: { readonly color: AnimatedColor };
  readonly suffix: { readonly color: AnimatedColor };
  readonly placeholder: { readonly color: StaticColor };
}

/** The hub's `supporting-text.*` row. */
export interface TextFieldSupportingTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor;
}

/** One icon slot (`leading-icon.*` / `trailing-icon.*`). */
export interface TextFieldIconTokenContract {
  /** Static: the Icon Canvas paint. */
  readonly color: StaticColor;
  readonly size: number;
}

/** One disabled color + opacity pair (the renderer composes
 * `withAlpha(color, opacity)`; both leaves stay overridable). */
export interface TextFieldDisabledColorTokenContract {
  readonly color: StaticColor;
  readonly opacity: number;
}

/** The filled active indicator: the enabled row plus its focus thickness. */
export interface FilledActiveIndicatorTokenContract {
  readonly height: number;
  readonly color: AnimatedColor;
}

/** `md.comp.filledTextField.*` — the Filled text field's PUBLIC value
 * contract. */
export interface FilledTextFieldTokenContract {
  readonly container: {
    readonly color: StaticColor;
    readonly height: number;
    readonly shape: CornerToken;
  };
  readonly labelText: TextFieldLabelTextTokenContract;
  readonly leadingIcon: TextFieldIconTokenContract;
  readonly trailingIcon: TextFieldIconTokenContract;
  readonly activeIndicator: FilledActiveIndicatorTokenContract;
  readonly supportingText: TextFieldSupportingTextTokenContract;
  readonly inputText: TextFieldInputTextTokenContract;
  readonly caret: { readonly color: StaticColor };
  readonly disabled: {
    readonly container: TextFieldDisabledColorTokenContract;
    readonly labelText: TextFieldDisabledColorTokenContract;
    readonly leadingIcon: TextFieldDisabledColorTokenContract;
    readonly trailingIcon: TextFieldDisabledColorTokenContract;
    readonly supportingText: TextFieldDisabledColorTokenContract;
    readonly inputText: TextFieldDisabledColorTokenContract;
    readonly activeIndicator: {
      readonly height: number;
      readonly color: StaticColor;
      readonly opacity: number;
    };
  };
  readonly hover: {
    readonly labelText: { readonly color: AnimatedColor };
    readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
    readonly inputText: { readonly color: AnimatedColor };
    readonly supportingText: { readonly color: AnimatedColor };
    readonly activeIndicator: FilledActiveIndicatorTokenContract;
  };
  readonly focus: {
    readonly labelText: { readonly color: AnimatedColor };
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
    readonly inputText: { readonly color: AnimatedColor };
    readonly supportingText: { readonly color: AnimatedColor };
    readonly activeIndicator: FilledActiveIndicatorTokenContract & {
      /** `md.sys.state.focus-indicator.thickness` — null in the pinned
       * snapshot (the 2dp height row is what is drawn). */
      readonly thickness: number | null;
    };
  };
  readonly error: {
    readonly activeIndicator: { readonly color: AnimatedColor };
    readonly labelText: { readonly color: AnimatedColor };
    readonly inputText: { readonly color: AnimatedColor };
    readonly supportingText: { readonly color: AnimatedColor };
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
    readonly focus: {
      readonly activeIndicator: { readonly color: AnimatedColor };
      readonly labelText: { readonly color: AnimatedColor };
      readonly inputText: { readonly color: AnimatedColor };
      readonly supportingText: { readonly color: AnimatedColor };
      readonly leadingIcon: { readonly color: StaticColor };
      readonly trailingIcon: { readonly color: StaticColor };
      readonly caret: { readonly color: StaticColor };
    };
    readonly hover: {
      readonly activeIndicator: { readonly color: AnimatedColor };
      readonly labelText: { readonly color: AnimatedColor };
      readonly inputText: { readonly color: AnimatedColor };
      readonly supportingText: { readonly color: AnimatedColor };
      readonly leadingIcon: { readonly color: StaticColor };
      readonly trailingIcon: { readonly color: StaticColor };
      readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
    };
  };
}

/** `md.comp.outlinedTextField.*` — the Outlined text field's PUBLIC value
 * contract. */
export interface OutlinedTextFieldTokenContract {
  readonly container: {
    readonly height: number;
    readonly shape: CornerToken;
  };
  readonly outline: {
    readonly width: number;
    /** Static: the Canvas `strokeStyle` (and the disabled `withAlpha` input). */
    readonly color: StaticColor;
  };
  readonly labelText: TextFieldLabelTextTokenContract;
  readonly leadingIcon: TextFieldIconTokenContract;
  readonly trailingIcon: TextFieldIconTokenContract;
  readonly supportingText: TextFieldSupportingTextTokenContract;
  readonly inputText: TextFieldInputTextTokenContract;
  readonly caret: { readonly color: StaticColor };
  readonly disabled: {
    readonly labelText: TextFieldDisabledColorTokenContract;
    readonly leadingIcon: TextFieldDisabledColorTokenContract;
    readonly trailingIcon: TextFieldDisabledColorTokenContract;
    readonly outline: {
      readonly width: number;
      readonly color: StaticColor;
      readonly opacity: number;
    };
    readonly supportingText: TextFieldDisabledColorTokenContract;
    readonly inputText: TextFieldDisabledColorTokenContract;
  };
  readonly hover: {
    readonly labelText: { readonly color: AnimatedColor };
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
    readonly outline: { readonly width: number; readonly color: StaticColor };
    readonly inputText: { readonly color: AnimatedColor };
    readonly supportingText: { readonly color: AnimatedColor };
  };
  readonly focus: {
    readonly labelText: { readonly color: AnimatedColor };
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
    readonly outline: { readonly width: number; readonly color: StaticColor };
    readonly inputText: { readonly color: AnimatedColor };
    readonly supportingText: { readonly color: AnimatedColor };
  };
  readonly error: {
    readonly outline: { readonly color: StaticColor };
    readonly labelText: { readonly color: AnimatedColor };
    readonly inputText: { readonly color: AnimatedColor };
    readonly supportingText: { readonly color: AnimatedColor };
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
    readonly focus: {
      readonly outline: { readonly color: StaticColor };
      readonly labelText: { readonly color: AnimatedColor };
      readonly inputText: { readonly color: AnimatedColor };
      readonly supportingText: { readonly color: AnimatedColor };
      readonly leadingIcon: { readonly color: StaticColor };
      readonly trailingIcon: { readonly color: StaticColor };
      readonly caret: { readonly color: StaticColor };
    };
    readonly hover: {
      readonly outline: { readonly color: StaticColor };
      readonly labelText: { readonly color: AnimatedColor };
      readonly inputText: { readonly color: AnimatedColor };
      readonly supportingText: { readonly color: AnimatedColor };
      readonly leadingIcon: { readonly color: StaticColor };
      readonly trailingIcon: { readonly color: StaticColor };
    };
  };
}

/** The sys interaction rate row (`hovered` → `hover`). */
const STATE_KEY = { hover: "hover", focus: "focus" } as const;

/** The sys state-layer opacity row for one interaction. */
function stateOpacity(state: keyof typeof STATE_KEY) {
  return (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity;
}

/** The hub's typography columns over one sys typescale role, with the `type`
 * aggregate derived from exactly those columns of the component's own tree. */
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

const FILLED_LABEL = (comp: ComponentTokenNode) =>
  (comp as unknown as { labelText: TypeColumnNodes }).labelText;
const FILLED_INPUT = (comp: ComponentTokenNode) =>
  (comp as unknown as { inputText: TypeColumnNodes }).inputText;
const FILLED_SUPPORTING = (comp: ComponentTokenNode) =>
  (comp as unknown as { supportingText: TypeColumnNodes }).supportingText;
const OUTLINED_LABEL = (comp: ComponentTokenNode) =>
  (comp as unknown as { labelText: TypeColumnNodes }).labelText;
const OUTLINED_INPUT = (comp: ComponentTokenNode) =>
  (comp as unknown as { inputText: TypeColumnNodes }).inputText;
const OUTLINED_SUPPORTING = (comp: ComponentTokenNode) =>
  (comp as unknown as { supportingText: TypeColumnNodes }).supportingText;

/** `label-text.*` — body-large columns, on-surface-variant, plus the
 * populated body-small size/line-height. */
function labelTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldLabelTextTokenContract> {
  return {
    color: animatedColorRef("onSurfaceVariant"),
    ...typescaleColumns("bodyLarge", pick),
    populated: {
      lineHeight: (md) => typescaleRow(md, "bodySmall").lineHeight,
      size: (md) => typescaleRow(md, "bodySmall").size,
    },
  };
}

/** `input-text.*` — body-large columns, on-surface, and the three
 * on-surface-variant carried sub-rows. */
function inputTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldInputTextTokenContract> {
  return {
    color: animatedColorRef("onSurface"),
    ...typescaleColumns("bodyLarge", pick),
    prefix: { color: animatedColorRef("onSurfaceVariant") },
    suffix: { color: animatedColorRef("onSurfaceVariant") },
    placeholder: { color: colorRef("onSurfaceVariant") },
  };
}

/** `supporting-text.*` — body-small columns plus the on-surface-variant
 * color. */
function supportingTextDefaults(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<TextFieldSupportingTextTokenContract> {
  return {
    color: animatedColorRef("onSurfaceVariant"),
    ...typescaleColumns("bodySmall", pick),
  };
}

/** One disabled content pair: on-surface at the hub's opacity row. */
function disabledPair(opacity: number): ComponentDefaults<TextFieldDisabledColorTokenContract> {
  return { color: colorRef("onSurface"), opacity };
}

/** `md.comp.filledTextField.*` — the Filled text field's token definitions,
 * CHECKED against its public contract above. */
export const FILLED_TEXT_FIELD_TOKENS: ComponentDefaults<FilledTextFieldTokenContract> = {
  container: {
    color: colorRef("surfaceContainerHighest"),
    height: 56,
    // md.sys.shape.corner.extra-small.top — the pinned sys tree models
    // `extraSmall`; the renderer squares the bottom corners for filled.
    shape: "extraSmall",
  },
  labelText: labelTextDefaults(FILLED_LABEL),
  leadingIcon: { color: colorRef("onSurfaceVariant"), size: 24 },
  trailingIcon: { color: colorRef("onSurfaceVariant"), size: 24 },
  activeIndicator: { height: 1, color: animatedColorRef("onSurfaceVariant") },
  supportingText: supportingTextDefaults(FILLED_SUPPORTING),
  inputText: inputTextDefaults(FILLED_INPUT),
  caret: { color: colorRef("primary") },
  disabled: {
    container: { color: colorRef("onSurface"), opacity: 0.04 },
    labelText: disabledPair(0.38),
    leadingIcon: disabledPair(0.38),
    trailingIcon: disabledPair(0.38),
    supportingText: disabledPair(0.38),
    inputText: disabledPair(0.38),
    activeIndicator: { height: 1, color: colorRef("onSurface"), opacity: 0.38 },
  },
  hover: {
    labelText: { color: animatedColorRef("onSurfaceVariant") },
    stateLayer: { color: colorRef("onSurface"), opacity: stateOpacity("hover") },
    leadingIcon: { color: colorRef("onSurfaceVariant") },
    trailingIcon: { color: colorRef("onSurfaceVariant") },
    inputText: { color: animatedColorRef("onSurface") },
    supportingText: { color: animatedColorRef("onSurfaceVariant") },
    activeIndicator: { height: 1, color: animatedColorRef("onSurface") },
  },
  focus: {
    labelText: { color: animatedColorRef("primary") },
    leadingIcon: { color: colorRef("onSurfaceVariant") },
    trailingIcon: { color: colorRef("onSurfaceVariant") },
    inputText: { color: animatedColorRef("onSurface") },
    supportingText: { color: animatedColorRef("onSurfaceVariant") },
    activeIndicator: {
      height: 2,
      color: animatedColorRef("primary"),
      thickness: (md) => md.sys.state.focusIndicator.thickness,
    },
  },
  error: {
    activeIndicator: { color: animatedColorRef("error") },
    labelText: { color: animatedColorRef("error") },
    inputText: { color: animatedColorRef("onSurface") },
    supportingText: { color: animatedColorRef("error") },
    leadingIcon: { color: colorRef("onSurfaceVariant") },
    trailingIcon: { color: colorRef("error") },
    focus: {
      activeIndicator: { color: animatedColorRef("error") },
      labelText: { color: animatedColorRef("error") },
      inputText: { color: animatedColorRef("onSurface") },
      supportingText: { color: animatedColorRef("error") },
      leadingIcon: { color: colorRef("onSurfaceVariant") },
      trailingIcon: { color: colorRef("error") },
      caret: { color: colorRef("error") },
    },
    hover: {
      activeIndicator: { color: animatedColorRef("onErrorContainer") },
      labelText: { color: animatedColorRef("onErrorContainer") },
      inputText: { color: animatedColorRef("onSurface") },
      supportingText: { color: animatedColorRef("error") },
      leadingIcon: { color: colorRef("onSurfaceVariant") },
      trailingIcon: { color: colorRef("onErrorContainer") },
      stateLayer: { color: colorRef("onSurface"), opacity: stateOpacity("hover") },
    },
  },
};

/** `md.comp.outlinedTextField.*` — the Outlined text field's token
 * definitions, CHECKED against its public contract above. */
export const OUTLINED_TEXT_FIELD_TOKENS: ComponentDefaults<OutlinedTextFieldTokenContract> = {
  container: {
    height: 56,
    // md.sys.shape.corner.extra-small (all four corners).
    shape: "extraSmall",
  },
  outline: { width: 1, color: colorRef("outline") },
  labelText: labelTextDefaults(OUTLINED_LABEL),
  leadingIcon: { color: colorRef("onSurfaceVariant"), size: 24 },
  trailingIcon: { color: colorRef("onSurfaceVariant"), size: 24 },
  supportingText: supportingTextDefaults(OUTLINED_SUPPORTING),
  inputText: inputTextDefaults(OUTLINED_INPUT),
  caret: { color: colorRef("primary") },
  disabled: {
    labelText: disabledPair(0.38),
    leadingIcon: disabledPair(0.38),
    trailingIcon: disabledPair(0.38),
    outline: { width: 1, color: colorRef("onSurface"), opacity: 0.12 },
    supportingText: disabledPair(0.38),
    inputText: disabledPair(0.38),
  },
  hover: {
    labelText: { color: animatedColorRef("onSurface") },
    leadingIcon: { color: colorRef("onSurfaceVariant") },
    trailingIcon: { color: colorRef("onSurfaceVariant") },
    outline: { width: 1, color: colorRef("onSurface") },
    inputText: { color: animatedColorRef("onSurface") },
    supportingText: { color: animatedColorRef("onSurfaceVariant") },
  },
  focus: {
    labelText: { color: animatedColorRef("primary") },
    leadingIcon: { color: colorRef("onSurfaceVariant") },
    trailingIcon: { color: colorRef("onSurfaceVariant") },
    outline: { width: 3, color: colorRef("primary") },
    inputText: { color: animatedColorRef("onSurface") },
    supportingText: { color: animatedColorRef("onSurfaceVariant") },
  },
  error: {
    outline: { color: colorRef("error") },
    labelText: { color: animatedColorRef("error") },
    inputText: { color: animatedColorRef("onSurface") },
    supportingText: { color: animatedColorRef("error") },
    leadingIcon: { color: colorRef("onSurfaceVariant") },
    trailingIcon: { color: colorRef("error") },
    focus: {
      outline: { color: colorRef("error") },
      labelText: { color: animatedColorRef("error") },
      inputText: { color: animatedColorRef("onSurface") },
      supportingText: { color: animatedColorRef("error") },
      leadingIcon: { color: colorRef("onSurfaceVariant") },
      trailingIcon: { color: colorRef("error") },
      caret: { color: colorRef("error") },
    },
    hover: {
      outline: { color: colorRef("onErrorContainer") },
      labelText: { color: animatedColorRef("onErrorContainer") },
      inputText: { color: animatedColorRef("onSurface") },
      supportingText: { color: animatedColorRef("error") },
      leadingIcon: { color: colorRef("onSurfaceVariant") },
      trailingIcon: { color: colorRef("onErrorContainer") },
    },
  },
};
