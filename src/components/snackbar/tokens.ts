/**
 * The Snackbar's component tokens (md.comp.snackbar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("inverseSurface")` → `sys.color.inverse-surface`, resolved in
 * the scope that reads the snackbar). Nothing here is literal or derived — all
 * 40 hub rows that this family applies are single-role references, and the
 * state-layer ALPHAS stay where they always were (the `sys.state` opacities,
 * applied by ./snackbar's resolver and by the hover/focus styles), so no
 * derivation is needed. Leaf contracts: `SnackbarTokenContract` below
 * (declared BEFORE the defaults) is the per-leaf slot classification —
 * only the two pure Text slots are animatable (`supportingText.color`, the
 * message, and `action.labelText.color`, the action) because their every
 * consumer is a Text `color`; everything else feeds a static consumer (the
 * pill fill is the `blend` input of the action/icon hover-focus composites,
 * `stateLayerBackground`; the state-layer leaves run through
 * `withAlpha`/`ripple.ink`/the Android ripple; the close affordance is the
 * static `Icon` paint). Geometry (48/68 heights, the 14 padding derivation,
 * the 8 gap), the elevation/shape rows, the typescale rows, the durations and
 * the behavior/API mapping stay in ./tokens.json; the color columns
 * are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 snackbar token set (hub
 * `components/snackbar/specs.md` snapshot 2026-05-18 — 'Token sets |
 * Snackbars | md.comp.snackbar | COMPONENT | 40' rows), cross-checked against
 * androidx material3 `Snackbar.kt` + `SnackbarHost.kt` +
 * `tokens/SnackbarTokens.kt` (v0_103, snapshot
 * fee45fa42fcd938da8c54fc9252e6a5af6709746). The hub wins on conflicts;
 * deltas are recorded here (and in the JSON's androidxDelta/deprecated
 * blocks), never silently merged:
 *
 * - **container**: `inverse-surface`, opaque (hub guidelines §Container
 *   "completely opaque, so that text labels remain legible" — no alpha).
 *   androidx `SnackbarTokens.ContainerColor` agrees.
 * - **supporting text**: `inverse-on-surface` (= androidx
 *   `SupportingTextColor`, agree).
 * - **action label**: `inverse-primary`, and the per-state rows
 *   (`action.hover|focus|pressed.state-layer.color`) are ALL
 *   `inverse-primary` too (= androidx `ActionLabelTextColor`,
 *   `ActionHoverLabelTextColor`, `ActionFocusLabelTextColor`,
 *   `ActionPressedLabelTextColor`, agree — the label never changes color
 *   across states). legacyDelta: the pre-rebuild action drew an OVERLAY CHILD
 *   tinted `inverse-on-surface` at 8/12/12 — both the color and the mechanism
 *   were wrong; the rebuilt action layers inverse-PRIMARY on its own frame.
 * - **icon (the close affordance)**: `icon.color` is `inverse-on-surface` and
 *   the six `icon.(hover|focus|pressed).state-layer.color` rows are all
 *   `inverse-on-surface` as well (= androidx `IconColor`, agree). The hub
 *   ships icon rows ONLY for this optional close affordance — there is no
 *   leading decorative icon slot (recorded under notExposed.leadingIcon in
 *   the JSON).
 * - **androidxDelta**: androidx renders only the pressed ripple (its
 *   `SnackbarTokens.kt` publishes no hover/focus state-layer rows); the hub's
 *   hover/focus rows are applied per the hub-wins rule. The pressed ink uses
 *   the repo's single ripple strategy (native Android ripple / ported
 *   ./ripple ink elsewhere), which androidx agrees with.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.snackbar.container.color
 *   md.comp.snackbar.supportingText.color
 *   md.comp.snackbar.action.labelText.color
 *   md.comp.snackbar.action.<hover|focus|pressed>.stateLayer.color
 *   md.comp.snackbar.icon.color
 *   md.comp.snackbar.icon.<hover|focus|pressed>.stateLayer.color
 *
 * The per-state groups are kept explicit even though all three rows agree
 * today: each stays independently overridable (a theme may give the pressed
 * layer its own role without touching hover/focus).
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * the pill fill is the hover/focus blend input, the state layers run the
 * ripple/withAlpha machinery, and the close affordance paints on the static
 * `Icon`. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is a Text `color` — nsh animates it, so
 * the node passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** `md.comp.snackbar.*` — the Snackbar's public value contract, declared
 * BEFORE its defaults (the Card pilot's pattern). Each leaf names the nsh
 * slot that consumes it, not the literal a default happens to use. */

/** One interaction row's state layer (`action`/`icon` × hover/focus/pressed)
 * — static: `stateLayerBackground(...)` composites, `withAlpha` ripple and
 * the ported ink. */
export interface SnackbarStateLayerTokenContract {
  stateLayer: { color: StaticColor };
}

/** `md.comp.snackbar.*` — the Snackbar's token contract. */
export interface SnackbarTokenContract {
  container: {
    /** Static: the hover/focus composites blend the state layers INTO this
     * fill (`stateLayerBackground`), so it cannot animate. */
    color: StaticColor;
  };
  supportingText: {
    /** The message Text's `color` (animated). */
    color: AnimatedColor;
  };
  action: {
    labelText: {
      /** The action Text's `color` (animated). */
      color: AnimatedColor;
    };
    hover: SnackbarStateLayerTokenContract;
    focus: SnackbarStateLayerTokenContract;
    pressed: SnackbarStateLayerTokenContract;
  };
  icon: {
    /** Static: the close affordance paints through the `Icon`'s Canvas
     * color. */
    color: StaticColor;
    hover: SnackbarStateLayerTokenContract;
    focus: SnackbarStateLayerTokenContract;
    pressed: SnackbarStateLayerTokenContract;
  };
}

/** `md.comp.snackbar.*` — the Snackbar's token definitions, CHECKED against
 * the contract above (the annotation fixes the public value type without
 * changing a single design value). */
export const SNACKBAR_TOKENS: ComponentDefaults<SnackbarTokenContract> = {
  container: {
    // STATIC: the hover/focus composites blend the state layers INTO this
    // fill (stateLayerBackground), so it cannot animate.
    color: color("inverseSurface"),
  },
  supportingText: {
    // The message Text's color (animatable).
    color: animatedColor("inverseOnSurface"),
  },
  action: {
    labelText: {
      // The action Text's color (animatable).
      color: animatedColor("inversePrimary"),
    },
    // md.comp.snackbar.action.hover.state-layer.color — STATIC: withAlpha /
    // blend / the ink.
    hover: {
      stateLayer: {
        color: color("inversePrimary"),
      },
    },
    focus: {
      stateLayer: {
        color: color("inversePrimary"),
      },
    },
    pressed: {
      stateLayer: {
        color: color("inversePrimary"),
      },
    },
  },
  icon: {
    // STATIC: the Icon paint takes a ColorValue.
    color: color("inverseOnSurface"),
    // md.comp.snackbar.icon.hover.state-layer.color — the close affordance's
    // own layers (all six rows are inverse-on-surface) — STATIC:
    // withAlpha/blend/ink.
    hover: {
      stateLayer: {
        color: color("inverseOnSurface"),
      },
    },
    focus: {
      stateLayer: {
        color: color("inverseOnSurface"),
      },
    },
    pressed: {
      stateLayer: {
        color: color("inverseOnSurface"),
      },
    },
  },
};

/** The Snackbar token tree's type (what ./snackbar's color resolver reads) —
 * from the explicit contract, never inferred from the defaults. */
export type SnackbarTokenTree = ComponentTokenTree<SnackbarTokenContract>;
