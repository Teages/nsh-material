/**
 * The ColorSchemeScope context (internal): a subtree may provide an
 * ACCESSOR to its ColorScheme (a signal in the scope, so changing the
 * scheme re-renders consumers). `null` outside any scope — `role()` in
 * ../theme then falls back to the app's static tokens byte-for-byte.
 *
 * Not re-exported from the public barrel; only `../color-scheme` provides
 * it and `../theme` consumes it.
 */

import { context } from "nsh";

import type { ColorScheme } from "../color-scheme";

/** Reads the nearest scope's scheme accessor (or `null`). */
export const schemeContext = context<(() => ColorScheme | null) | null>(null);
