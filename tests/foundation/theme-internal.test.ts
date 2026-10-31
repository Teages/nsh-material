/**
 * Negative public-surface check: the internal theme-scope resolvers must NOT
 * leak through the public barrel. They live in `./theme-resolve.ts` (an
 * INTERNAL_FOUNDATION module), and only the `md.*` node tree is the public
 * read path.
 *
 * The type aliases are the compile-time gate: each `@ts-expect-error` fails
 * (TS2578, unused directive) if the symbol becomes exported again. The test
 * body is the runtime gate on the barrel's own namespace object.
 */

import { expect, test } from "nsh/test";

import * as md3 from "../../src/index";

/* eslint-disable @typescript-eslint/no-unused-vars */
// @ts-expect-error roleIn is internal (theme-resolve), not a barrel export
type _RoleIn = typeof md3.roleIn;
// @ts-expect-error roleAtScope is internal (theme-resolve), not a barrel export
type _RoleAtScope = typeof md3.roleAtScope;
// @ts-expect-error refAtScope is internal (theme-resolve), not a barrel export
type _RefAtScope = typeof md3.refAtScope;
// @ts-expect-error cornerAtScope is internal (theme-resolve), not a barrel export
type _CornerAtScope = typeof md3.cornerAtScope;
// @ts-expect-error typeAtScope is internal (theme-resolve), not a barrel export
type _TypeAtScope = typeof md3.typeAtScope;
// @ts-expect-error asColor is internal (theme-resolve), not a barrel export
type _AsColor = typeof md3.asColor;

test("internal theme resolvers are not public barrel exports", () => {
  for (const name of [
    "roleIn",
    "roleAtScope",
    "refAtScope",
    "cornerAtScope",
    "typeAtScope",
    "asColor",
  ]) {
    expect(name in md3).toBe(false);
  }
  // The public read path/inventory stays available.
  expect("useMaterialTheme" in md3).toBe(true);
  expect("MaterialThemeProvider" in md3).toBe(true);
  expect("ROLE_NAMES" in md3).toBe(true);
});
