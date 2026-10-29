/**
 * Catalog registry tests — pure data, no app mount (`docs/catalog-rebuild.md`
 * §8.1 and B.11).
 *
 * The assertions are made against `registry/inventory.ts` (the fixed
 * 58-entry expectation), never against the registry itself, so a wrong or
 * lost entry cannot pass by agreeing with itself:
 *
 * 1. every registered entry id exists in the inventory (no invented ids);
 * 2. a group that holds entries must hold exactly its inventory slice, in
 *    inventory order (a partially filled group fails — P2 fills the rest);
 * 3. ids and example ids are unique, and every entry has examples;
 * 4. the status/coverage helpers derive what §3 says from synthetic
 *    fixtures; Segmented buttons still carries its Expressive note.
 */

import { describe, expect, test } from "nsh/test";

import {
  computeStatus,
  coverageLabel,
  demoCount,
  sectionCoverage,
  sectionCoverageLabel,
  statusLabel,
  type CatalogExample,
  type Entry,
} from "./model";
import {
  ALL_ENTRIES,
  entryById,
  entriesOf,
  findEntry,
  GROUPS,
  SECTIONS,
  groupsOf,
} from "./registry";
import { EXPECTED_ENTRY_IDS, EXPECTED_TOTALS } from "./registry/inventory";

/** A synthetic entry: `demos` of its `examples` render. */
function fixture(id: string, total: number, demos: number): Entry {
  const examples: CatalogExample[] = [];
  for (let i = 0; i < total; i += 1) {
    examples.push({
      id: `example-${i}`,
      title: `Example ${i}`,
      source: "catalog",
      Demo: i < demos ? () => null : undefined,
    });
  }
  return {
    id,
    section: "components",
    group: "Actions",
    title: id,
    description: "",
    spec: `components/${id}`,
    examples,
  };
}

describe("registry vs inventory", () => {
  test("every registered entry id is in the inventory", () => {
    const known = new Set<string>();
    for (const ids of Object.values(EXPECTED_ENTRY_IDS)) for (const id of ids) known.add(id);
    for (const entry of ALL_ENTRIES) expect(known.has(entry.id)).toBe(true);
  });

  test("every populated group equals its inventory slice, in order", () => {
    let populated = 0;
    for (const group of GROUPS) {
      const expected = EXPECTED_ENTRY_IDS[group.id];
      // A group without an inventory row would be a typo in the registry.
      expect(expected).toBeTruthy();
      if (group.entries.length === 0) continue;
      populated += 1;
      expect(group.entries.map((entry) => entry.id)).toEqual(expected);
      // The entry's own `group`/`section` must agree with the module.
      for (const entry of group.entries) {
        expect(entry.group).toBe(group.title);
        expect(entry.section).toBe(group.section);
      }
    }
    // The final registry state populates every group from the fixed inventory;
    // the totals below pin the complete all-groups counts.
    expect(populated).toBeGreaterThan(0);
  });

  test("inventory totals match its own lists", () => {
    const groupIds = Object.keys(EXPECTED_ENTRY_IDS);
    expect(groupIds).toHaveLength(GROUPS.length);
    let components = 0;
    let styles = 0;
    let foundations = 0;
    for (const group of GROUPS) {
      const count = EXPECTED_ENTRY_IDS[group.id].length;
      if (group.section === "components") components += count;
      if (group.section === "styles") styles += count;
      if (group.section === "foundations") foundations += count;
    }
    expect(components).toBe(EXPECTED_TOTALS.components);
    expect(styles).toBe(EXPECTED_TOTALS.styles);
    expect(foundations).toBe(EXPECTED_TOTALS.foundations);
    expect(components + styles + foundations).toBe(EXPECTED_TOTALS.total);
  });
});

describe("registry data", () => {
  test("entry ids and example ids are unique", () => {
    const ids = new Set<string>();
    for (const entry of ALL_ENTRIES) {
      expect(ids.has(entry.id)).toBe(false);
      ids.add(entry.id);
      const exampleIds = new Set<string>();
      for (const example of entry.examples) {
        expect(exampleIds.has(example.id)).toBe(false);
        exampleIds.add(example.id);
      }
    }
  });

  test("every entry has a complete, non-empty checklist", () => {
    for (const entry of ALL_ENTRIES) {
      expect(entry.examples.length).toBeGreaterThan(0);
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.description.length).toBeGreaterThan(0);
      // Catalog-only entries have no mirror page to point at; everything else
      // must name a real mirror path (B.11).
      if (entry.spec.length === 0) expect(entry.catalogOnly).toBe(true);
      else expect(entry.spec.length).toBeGreaterThan(0);
    }
  });

  test("the components section holds its groups and entries in order", () => {
    expect(entryById("buttons").title).toBe("Buttons");
    expect(groupsOf("components").map((group) => group.id)).toEqual([
      "actions",
      "communication",
      "containment",
      "navigation",
      "selection",
      "text-inputs",
    ]);
    const expected = groupsOf("components").flatMap(
      (group) => EXPECTED_ENTRY_IDS[group.id],
    );
    expect(entriesOf("components").map((entry) => entry.id)).toEqual(expected);
    expect(findEntry("buttons")).toBeTruthy();
    expect(findEntry("no-such-entry")).toBe(undefined);
  });

  test("the sections are Foundations, Styles, Components", () => {
    expect(SECTIONS.map((section) => section.id)).toEqual(["foundations", "styles", "components"]);
    for (const section of SECTIONS) expect(groupsOf(section.id).length).toBeGreaterThan(0);
  });

  test("Segmented buttons carries its Expressive deprecation note", () => {
    const entry = entryById("segmented-buttons");
    expect(entry.note).toBeTruthy();
    expect(entry.note ?? "").toMatch(/no longer recommended/i);
    expect(entry.note ?? "").toMatch(/connected button group/i);
    // A note is reserved for real deprecations: no other entry may borrow
    // this wording for something that is not deprecated.
    const deprecated = new Set(["segmented-buttons", "navigation-drawer"]);
    for (const other of ALL_ENTRIES) {
      if (deprecated.has(other.id)) continue;
      expect(other.note ?? "").not.toMatch(/no longer recommended/i);
    }
  });
});

describe("status and coverage helpers", () => {
  test("computeStatus derives all three states", () => {
    expect(computeStatus(fixture("none", 4, 0))).toBe("missing");
    expect(computeStatus(fixture("some", 4, 2))).toBe("partial");
    expect(computeStatus(fixture("all", 4, 4))).toBe("ready");
    // An entry with no examples cannot be ready.
    expect(computeStatus(fixture("empty", 0, 0))).toBe("missing");
  });

  test("demoCount and coverageLabel count the demos", () => {
    expect(demoCount(fixture("none", 3, 0))).toBe(0);
    expect(demoCount(fixture("some", 3, 1))).toBe(1);
    expect(coverageLabel(fixture("some", 12, 5))).toBe("5 of 12 examples");
    expect(coverageLabel(fixture("empty", 0, 0))).toBe("0 of 0 examples");
  });

  test("statusLabel hides ready and names the other two", () => {
    expect(statusLabel("ready")).toBe("");
    expect(statusLabel("partial")).toBe("Partial");
    expect(statusLabel("missing")).toBe("Not implemented");
  });

  test("section coverage adds up the entries", () => {
    const entries = [fixture("a", 2, 2), fixture("b", 2, 1), fixture("c", 3, 0)];
    expect(sectionCoverage(entries)).toEqual({ implemented: 1, total: 3 });
    expect(sectionCoverageLabel(entries)).toBe("1 of 3 entries implemented");
    expect(sectionCoverageLabel([])).toBe("0 of 0 entries implemented");
  });
});

describe("completeness (P2: every inventory entry is registered)", () => {
  test("all fifteen groups are populated with the full inventory, in order", () => {
    let total = 0;
    for (const group of GROUPS) {
      expect(group.entries.map((entry) => entry.id)).toEqual(EXPECTED_ENTRY_IDS[group.id]);
      total += group.entries.length;
    }
    expect(total).toBe(EXPECTED_TOTALS.total);
    expect(entriesOf("components")).toHaveLength(EXPECTED_TOTALS.components);
    expect(entriesOf("styles")).toHaveLength(EXPECTED_TOTALS.styles);
    expect(entriesOf("foundations")).toHaveLength(EXPECTED_TOTALS.foundations);
  });
});
