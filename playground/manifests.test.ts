/**
 * Manifest shape + baseline-color guard — pure data, no app mount.
 *
 * The library owns every design token itself (src/foundation/tokens/*.json),
 * so a manifest describes an APP, not a palette, and the token data is the one
 * place a color can live.
 *
 * What this pins:
 * 1. every manifest carries identity only (`name`, `id`, `version`, `build`)
 *    and nothing else. There are three manifests because the bundler reads the
 *    one NEXT TO the opened entry, so a key added to one of them would apply
 *    to some entries and not others — a drift the test turns into a red suite;
 * 2. the baseline scheme data (src/foundation/tokens/color.json) carries the
 *    same roles in both appearances, in the same order, all as hex — the
 *    invariant `RoleName`/`ROLE_NAMES` and the resolver both rely on;
 * 3. that data and `ROLE_NAMES` agree, so the node tree's role inventory is
 *    the data's inventory.
 */

import { describe, expect, test } from "nsh/test";

import { BASELINE_COLOR, ROLE_NAMES } from "../src";
import rootManifest from "../nsh.json";
import fixturesManifest from "./fixtures/nsh.json";
import playgroundManifest from "./nsh.json";

const MANIFESTS: [label: string, manifest: typeof rootManifest][] = [
  ["nsh.json (root)", rootManifest],
  ["playground/nsh.json", playgroundManifest],
  ["playground/fixtures/nsh.json", fixturesManifest],
];

/** The manifest's own keys, whatever its type says. */
const keysOf = (manifest: object): string[] => Object.keys(manifest).sort();

describe("manifests", () => {
  test("carry identity only", () => {
    for (const [label, manifest] of MANIFESTS) {
      expect(`${label}: ${keysOf(manifest).join(",")}`).toBe(
        `${label}: build,id,name,version`,
      );
    }
  });
});

describe("baseline color data", () => {
  test("declares the same roles in both appearances, in one order", () => {
    const light = Object.keys(BASELINE_COLOR.light);
    const dark = Object.keys(BASELINE_COLOR.dark);
    expect(light.join(",")).toBe(dark.join(","));
    expect(light.length).toBe(35);
  });

  test("every value is a 6- or 8-digit hex color", () => {
    for (const scheme of [BASELINE_COLOR.light, BASELINE_COLOR.dark]) {
      for (const [role, value] of Object.entries(scheme)) {
        expect(`${role}: ${/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)}`).toBe(`${role}: true`);
      }
    }
  });

  test("ROLE_NAMES is the data's own key list", () => {
    expect(ROLE_NAMES.join(",")).toBe(Object.keys(BASELINE_COLOR.light).join(","));
  });

  test("the two appearances are distinct (a copied scheme would hide dark-mode bugs)", () => {
    const identical = Object.keys(BASELINE_COLOR.light).filter(
      (role) => BASELINE_COLOR.light[role as keyof typeof BASELINE_COLOR.light] ===
        BASELINE_COLOR.dark[role as keyof typeof BASELINE_COLOR.dark],
    );
    // `scrim` and `shadow` are the two roles the spec paints the same black
    // in both schemes; any OTHER match means one appearance was copied from
    // the other.
    expect(identical.join(",")).toBe("scrim,shadow");
  });
});
