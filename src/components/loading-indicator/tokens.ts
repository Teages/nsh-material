/**
 * The Loading indicator's component tokens (`md.comp.loading-indicator.*`).
 *
 * These are the token DEFINITIONS under the hub's own row names:
 *
 *   md.comp.loading-indicator.active-indicator.color
 *   md.comp.loading-indicator.active-indicator.size
 *   md.comp.loading-indicator.container.color             ([Deprecated] — not published)
 *   md.comp.loading-indicator.container.height
 *   md.comp.loading-indicator.container.width
 *   md.comp.loading-indicator.container.shape
 *   md.comp.loading-indicator.contained.container.color
 *   md.comp.loading-indicator.contained.active-indicator.color
 *
 * All 7 NON-DEPRECATED rows are published. `container.color` is deprecated by
 * the hub ("in favor of a distinct variant which uses a different color
 * mapping with, and without container") and already dropped by androidx
 * v_7_0; it stays recorded in ./tokens.json `notExposed.deprecatedContainerColor`.
 * There are no TYPOGRAPHY rows in this family, so no `derive` aggregate is
 * needed.
 *
 * ## Where the tables come from
 *
 * Hub `components/loading-indicator/specs.md` snapshot 2026-05-21
 * (lastmod 2026-02-05), cross-checked against androidx material3
 * `tokens/LoadingIndicatorTokens.kt` v_7_0 + `LoadingIndicator.kt` — the hub
 * wins on conflicts:
 *
 * - plain form: active indicator = `sys.color.primary`, no container;
 * - contained form: container = `sys.color.primaryContainer`, active
 *   indicator = `sys.color.onPrimaryContainer` (the guidelines' container
 *   color-change rule; androidx agrees);
 * - active indicator 38dp inside a 48×48 corner-full container (the
 *   measurements' margin note);
 * - NO track token exists; the legacy 3pt ring remains an opt-in caller
 *   color.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.loading-indicator.activeIndicator.{color,size}
 *   md.comp.loading-indicator.container.{height,width,shape}
 *   md.comp.loading-indicator.contained.container.color
 *   md.comp.loading-indicator.contained.activeIndicator.color
 */
import type {
  AnimatedColor,
  ComponentDefaults,
} from "../../foundation/component-tokens";
import type { CornerToken } from "../../foundation/theme";
import data from "./tokens.json";

/** The geometry rows in ./tokens.json (the single numeric source). */
interface LoadingIndicatorTokenData {
  container: { width: number; height: number; shape: CornerToken | "full" };
  activeIndicator: { size: number };
}

const LOADING = data as unknown as LoadingIndicatorTokenData;

/** A shape row: `md.sys.shape.corner.*`, including the `full` alias. */
export type LoadingIndicatorCorner = CornerToken | "full";

/**
 * The loading indicator's PUBLIC value contract.
 *
 * The colors land in slots nsh can animate (CanvasPaint + View
 * backgroundColor), so they are `AnimatedColor`; the geometry rows are plain
 * numbers / corner tokens.
 */
export interface LoadingIndicatorTokenContract {
  activeIndicator: {
    color: AnimatedColor;
    size: number;
  };
  container: {
    height: number;
    width: number;
    shape: LoadingIndicatorCorner;
  };
  contained: {
    container: { color: AnimatedColor };
    activeIndicator: { color: AnimatedColor };
  };
}

/** `md.comp.loading-indicator.*` — the indicator's token definitions, checked
 * against the contract above. */
export const LOADING_INDICATOR_TOKENS: ComponentDefaults<LoadingIndicatorTokenContract> = {
  activeIndicator: {
    color: (md) => md.sys.color.primary,
    size: LOADING.activeIndicator.size,
  },
  container: {
    height: LOADING.container.height,
    width: LOADING.container.width,
    shape: LOADING.container.shape,
  },
  contained: {
    container: { color: (md) => md.sys.color.primaryContainer },
    activeIndicator: { color: (md) => md.sys.color.onPrimaryContainer },
  },
};
