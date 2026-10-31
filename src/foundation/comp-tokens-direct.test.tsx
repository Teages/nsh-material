/**
 * Direct `useCompTokens<Contract>(defaults)` — the public API without a
 * definition wrapper.
 *
 * EVIDENCE BOUNDARY: this suite pins the VALUES the direct API resolves
 * (literals, `sys` references, object fields, optional absence), the identity
 * rules (defaults-object identity, per-(scope,defaults,name) cache, app and
 * component trees being the same nodes), the reactive behavior (a nearer
 * override added later re-resolves), and the whole-object reads
 * (`md.sys.color()`, `md.ref.palette()`). It asserts through `app.texts()`,
 * i.e. through the same resolver the renderer runs; the pixel matrix stays with
 * the visual checks. No wall-clock benchmark is claimed here — only the lazy
 * evaluation counts pinned by token-node.test.tsx.
 */

import { describe, expect, open, test } from "nsh/test";
import type { TextStyle } from "nsh";

import { createColorScheme, useCompTokens } from "../index";
import type { BaseTheme, ComponentDefaults, TokenNode, TokenTree } from "../index";

const FIXTURE = "../../playground/fixtures/comp-tokens-direct.tsx";
const INNER = createColorScheme("#ff0000");
const NEXT = createColorScheme("#00ff00");
const OUTER = createColorScheme("#6750a4");

/** The contract used by the fixture; mirrored for the compile-time checks. */
interface CardToken {
  paddingX: number | `${number}%`;
  paddingY: number | `${number}%`;
  backgroundColor: string;
  accent: string;
  title: { fontFamily: string; fontWeight: TextStyle["fontWeight"] };
  maybe?: { label: string };
}

/**
 * Compile-time only (never executed): the original request's form must type
 * without any wrapper, the public value types must survive the contract, and a
 * bad default must still be rejected.
 */
const typeOnly = () => {
  const tree = null as unknown as TokenTree<CardToken>;
  const weight: TextStyle["fontWeight"] = tree.title.fontWeight();
  const passed: TokenNode<CardToken["title"]> = tree.title;
  // @ts-expect-error `nope` is not a token of this contract
  void tree.nope;
  // @ts-expect-error an optional token's read may be absent
  const forced: { label: string } = tree.maybe();

  // The user's original call shape, inline defaults and all.
  const original = useCompTokens<CardToken>({
    paddingX: 8,
    paddingY: 8,
    backgroundColor: "#aaaaaa",
    accent: "#000000",
    title: { fontFamily: "xxx", fontWeight: "500" },
  });
  const pad: number | `${number}%` = original.paddingX();

  // A literal, a reference and a whole-object default all fit the contract.
  const good: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    backgroundColor: "#aaaaaa",
    accent: (md: BaseTheme) => md.sys.color.primary,
    title: { fontFamily: "xxx", fontWeight: "500" },
  };
  const badColor: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    // @ts-expect-error a color default cannot be a number
    backgroundColor: 12,
    accent: "#000000",
    title: { fontFamily: "xxx", fontWeight: "500" },
  };
  const baked: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    backgroundColor: "#aaaaaa",
    // @ts-expect-error a reference returns a NODE; calling the token bakes a value
    accent: (md: BaseTheme) => md.sys.color.primary(),
    title: { fontFamily: "xxx", fontWeight: "500" },
  };
  return [weight, passed, forced, pad, good, badColor, baked] as const;
};

describe("useCompTokens: the direct defaults API", () => {
  test("anonymous defaults resolve literals and sys references in the nearest scope", async () => {
    const app = await open(FIXTURE, { clock: {} });
    // The same anonymous definition renders under two providers; the literal
    // values stay, the reference follows each provider's scheme.
    expect(app.texts()).toContain(`anon 8/12/#aaaaaa/${INNER.light.primary}`);
    expect(app.texts()).toContain(`anon 8/12/#aaaaaa/${NEXT.light.primary}`);
    const titleLine = app.texts().find((text) => text.startsWith("anon title "));
    expect(titleLine?.startsWith("anon title 500/Direct Sans maybe undefined/none path comp.$anon")).toBe(true);
    expect(app.texts()).toContain("anon passed 500/Direct Sans");
  });

  test("the defaults object is the identity: repeated calls share one tree", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(app.texts()).toContain("anon identity true true");
    // An anonymous path is synthetic but stable within its tree.
    const title = app.texts().find((text) => text.startsWith("anon title "));
    expect(
      title !== undefined &&
        title.includes(" path comp.$anon") &&
        title.endsWith(".title"),
    ).toBe(true);
  });

  test("an inline defaults literal is a distinct definition, never aliased", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(app.texts()).toContain("inline 1/2");
    expect(app.texts()).toContain("literal 4/6/700/Literal Sans");
  });

  test("the optional NAME adds the comp.<name> address without changing values", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(app.texts()).toContain(`base 500/${OUTER.light.primary}/500`);
    // The component's own node and the registered theme's node are the SAME
    // cached node.
    expect(app.texts()).toContain("base identity true path comp.card.title");
    // An app override of ONE field merges into the object default.
    expect(app.texts()).toContain(`ov 700/${OUTER.light.primary}/700`);
    expect(app.texts()).toContain("ov identity true path comp.card.title");
  });

  test("a nearer override added later re-resolves the same nodes", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(app.texts()).toContain(`toggle 500/${NEXT.light.primary}/500`);
    await app.press("id:fx-direct-toggle");
    await app.waitFor(`text:toggle 700/${NEXT.light.primary}/700`);
    await app.press("id:fx-direct-toggle");
    await app.waitFor(`text:toggle 500/${NEXT.light.primary}/500`);
  });

  test("whole-object reads aggregate the same effective values", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(app.texts()).toContain("group #123456/#654321/400 true keys true/true");
  });

  test("building and reaching nodes evaluates nothing; a call evaluates once", async () => {
    // A repeatable evaluation-count probe (100 builds + 100 child reaches),
    // not a wall-clock benchmark: this pins laziness, not speed.
    const app = await open(FIXTURE, { clock: {} });
    expect(app.texts()).toContain("lazy pending");
    await app.press("id:fx-direct-lazy");
    await app.waitFor("text:lazy 0/1 true");
  });

  test("the compile-time contract checks are enforced by nsh check", () => {
    expect(typeof typeOnly).toBe("function");
  });
});
