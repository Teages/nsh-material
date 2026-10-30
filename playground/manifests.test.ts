/**
 * Manifest sync guard — pure data, no app mount.
 *
 * The bundler reads the manifest NEXT TO the opened entry, so the app
 * (playground/nsh.json), the fixtures (playground/fixtures/nsh.json) and
 * the root app (nsh.json) must carry identical theme/tailwind settings —
 * see playground/README.md "Why fixtures/ has its own nsh.json". When they
 * drift, fixtures silently bundle with DEFAULT tokens and fail at runtime
 * with `parseHex` of `undefined`. This test turns that silent drift into
 * a red suite:
 *
 * 1. all three manifests' `tailwind` blocks are byte-identical;
 * 2. every manifest's `theme` is the documented relative path to the ONE
 *    shared root theme.json;
 * 3. that shared theme.json declares both schemes with matching keys.
 */

import { describe, expect, test } from "nsh/test";

import rootManifest from "../nsh.json";
import theme from "../theme.json";
import fixturesManifest from "./fixtures/nsh.json";
import playgroundManifest from "./nsh.json";

const MANIFESTS: [label: string, manifest: typeof rootManifest][] = [
  ["nsh.json (root)", rootManifest],
  ["playground/nsh.json", playgroundManifest],
  ["playground/fixtures/nsh.json", fixturesManifest],
];

describe("manifest sync", () => {
  test("all three manifests share one identical tailwind block", () => {
    const blocks = MANIFESTS.map(([, m]) => JSON.stringify(m.tailwind));
    for (const block of blocks.slice(1)) expect(block).toBe(blocks[0]);
  });

  test("every manifest's theme points at the shared root theme.json", () => {
    const expected = ["theme.json", "../theme.json", "../../theme.json"];
    MANIFESTS.forEach(([label, m], i) => {
      expect(`${label} theme -> ${m.theme}`).toBe(`${label} theme -> ${expected[i]}`);
    });
  });

  test("the shared theme.json declares light/dark cssVars with matching keys", () => {
    const cssVars = (theme as { cssVars: Record<string, Record<string, string | number>> })
      .cssVars;
    expect(cssVars).toBeTruthy();
    // `cssVars.theme` is shadcn's SHARED section (the values both appearances
    // get: the `md-space-*` length scale lives there); the two appearances
    // themselves are the sections that must not drift apart.
    const schemes = ["light", "dark"].filter((name) => cssVars[name] !== undefined);
    expect(schemes).toEqual(["light", "dark"]);
    const [a, ...others] = schemes.map((s) => JSON.stringify(Object.keys(cssVars[s]).sort()));
    for (const s of others) expect(s).toBe(a);
    // A shared token is never also overridden per appearance: that keeps
    // "one scale, both appearances" unambiguous (no `dark:` fallback path).
    for (const name of Object.keys(cssVars.theme ?? {})) {
      const overridden = cssVars.light[name] !== undefined || cssVars.dark[name] !== undefined;
      expect(`${name} overridden per appearance: ${overridden}`).toBe(
        `${name} overridden per appearance: false`,
      );
    }
  });
});
