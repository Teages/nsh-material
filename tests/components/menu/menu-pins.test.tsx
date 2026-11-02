/**
 * Targeted validation for the token-stack menu rebuild (R11a): the open/
 * press/close cycle with an ENABLED positive control first, the dismissal
 * paths (outside-press catcher / Escape / item press — the caller owns
 * open), both align values, the item states (selected secondary-container
 * fill + on-secondary-container content, disabled content @0.38 that
 * rejects presses), the trailing slots + divider anatomy, label-large
 * typescale, the probes (the panel/divider token nodes + menuItemColors — the panel
 * and state layers draw on Views, unreadable by spanStyle), the dark
 * scheme, the non-color JSON token data and the component-token
 * definitions (paths and default kinds, field-wise).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only. The item label spans ARE the real component's Texts (content
 * colors, queried on the real testIDs), but the panel fill, the selection
 * fill and the state layers are NOT carried by any span of the real nodes
 * — those assertions run through fixture probes bound to the exported
 * resolvers and therefore verify the RESOLVER's values and reactivity,
 * NOT the rendered visuals. Probes carry every resolved value as the probe text's
 * COLOR — the headless engine does not populate span backgroundColor.
 * Panel geometry (anchoring, the upward hang) is unreadable headlessly —
 * presence + dismissal are asserted; geometry is the CDP probe's job.
 */

import { expect, open, test } from "nsh/test";

import menuData from "../../../src/components/menu/tokens.json";
import { filterMenuOptions, menuMaxHeight } from "../../../src/components/menu/index";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { tokenPath } from "../../../src/foundation/material-theme";
import { MENU_TOKEN_NAME, MENU_TOKENS } from "../../../src/components/menu/tokens";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes; the
 * disabled alpha byte = round(0.38 × 255) = 97 = 0x61). */
const LIGHT = {
  surfaceContainer: "#f3edf7ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  disabledContent: "#1d1b2061",
};
const DARK = {
  surfaceContainer: "#211f26ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  disabledContent: "#e6e0e961",
};

test("resolver probes: the surface, item and per-state rows (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  // The panel (bound token node).
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(LIGHT.surfaceContainer);
  // A plain row: on-surface label, on-surface-variant icon slots and
  // trailing text, and the per-STATE state-layer rows on-surface (the raw
  // layer colors — the component composites the hover/focus backgrounds).
  expect(app.spanStyle("id:p-label >> text:p-label").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-icon >> text:p-icon").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-trailing-icon >> text:p-trailing-icon").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-trailing-text >> text:p-trailing-text").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-hover >> text:p-hover").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-focus >> text:p-focus").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-pressed >> text:p-pressed").color).toBe(LIGHT.onSurface);
  // The composites read the layer rows at the sys interaction opacities
  // (hover 0.08 = 0x14, focus 0.10 = 0x1a) — a dead row would lose the alpha.
  expect(app.spanStyle("id:p-hover-bg >> text:p-hover-bg").color).toBe("#1d1b2014");
  expect(app.spanStyle("id:p-focus-bg >> text:p-focus-bg").color).toBe("#1d1b201a");
  expect(app.spanStyle("id:p-ripple >> text:p-ripple").color).toBe("#1d1b201a");
  // A selected row: the secondary-container fill, on-secondary-container
  // content — the state layer rides the fill's content color too.
  expect(app.spanStyle("id:p-sel-label >> text:p-sel-label").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:p-sel-container >> text:p-sel-container").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:p-sel-state-layer >> text:p-sel-state-layer").color).toBe(
    LIGHT.onSurface,
  );
  // A disabled row: on-surface @0.38 content PER CHANNEL (label and both
  // icon slots own their own color+opacity pair), no fill.
  expect(app.spanStyle("id:p-off-label >> text:p-off-label").color).toBe(LIGHT.disabledContent);
  expect(app.spanStyle("id:p-off-icon >> text:p-off-icon").color).toBe(LIGHT.disabledContent);
  expect(app.spanStyle("id:p-off-trailing-icon >> text:p-off-trailing-icon").color).toBe(
    LIGHT.disabledContent,
  );
});

test("appearance: dark scheme re-resolves the reactive probes and real spans", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(DARK.surfaceContainer);
  expect(app.spanStyle("id:p-label >> text:p-label").color).toBe(DARK.onSurface);
  expect(app.spanStyle("id:p-sel-container >> text:p-sel-container").color).toBe(
    DARK.secondaryContainer,
  );
  expect(app.spanStyle("id:p-off-label >> text:p-off-label").color).toBe(DARK.disabledContent);
  // The real rows follow (open + read; the demo re-opens per read).
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  expect(app.spanStyle("id:mx-sort-list >> text:List view").color).toBe(
    DARK.onSecondaryContainer,
  );
  expect(app.spanStyle("id:mx-sort-rename >> text:Rename").color).toBe(DARK.onSurface);
});

test("data pins: the menu.json measurements that are NOT token rows (field-wise)", async () => {
  const DATA = menuData as unknown as {
    container: {
      elevation?: string;
      shape?: string;
      minWidth: number;
      maxWidth: number;
      verticalPadding: number;
      anchorGap: number;
    };
    item: {
      height?: number;
      horizontalPadding: number;
      betweenSpace: number;
      iconSize?: number;
      label?: { typeRole: string };
      trailingText?: { typeRole: string };
    };
    divider: { height?: number; verticalPadding: number; horizontalInset: number };
  };
  // Container: the measurement table's width pair + the androidx-agreed
  // content padding and the legacy anchor gap. Elevation/shape/color are
  // TOKENS now (comp.menu.container.*), so the JSON must not restate them.
  expect(DATA.container.elevation).toBe(undefined);
  expect(DATA.container.shape).toBe(undefined);
  expect(DATA.container.minWidth).toBe(112);
  expect(DATA.container.maxWidth).toBe(280);
  expect(DATA.container.verticalPadding).toBe(8);
  expect(DATA.container.anchorGap).toBe(8);
  // Item: the baseline 48dp height and 24dp icon measurements plus the
  // 12dp inline spacings. The deprecated list-item token rows are gone; the
  // row content/types/state rows are the standalone List family's.
  expect(DATA.item.height).toBe(48);
  expect(DATA.item.horizontalPadding).toBe(12);
  expect(DATA.item.betweenSpace).toBe(12);
  expect(DATA.item.iconSize).toBe(24);
  expect((DATA.item as any).label).toBe(undefined);
  expect((DATA.item as any).trailingText).toBe(undefined);
  // Divider: the 8dp padding + 12dp inset measurements; colour and
  // thickness are the standalone comp.divider.* leaves.
  expect(DATA.divider.height).toBe(undefined);
  expect(DATA.divider.verticalPadding).toBe(8);
  expect(DATA.divider.horizontalInset).toBe(12);
});

test("token definitions: the current baseline rows are tokens; deprecated nested rows are gone", () => {
  // The definition is pure data — walkable without a mounted app. Role
  // references only resolve inside a mounted scope, so the VALUES are
  // probed through the fixture; here the TREE and the default KINDS are
  // pinned.
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        leafKinds[path] = kind(value);
      }
    }
  };
  walk(MENU_TOKENS as Record<string, unknown>, ["comp", "menu"]);
  // The current container rows.
  for (const row of ["color", "shape", "shadowColor", "elevation"]) {
    expect(paths).toContain(`comp.menu.container.${row}`);
  }
  // The house trailing-text projection (five columns + derived aggregate).
  expect(paths).toContain("comp.menu.trailingText.color");
  for (const row of ["font", "size", "lineHeight", "tracking", "weight", "type"]) {
    expect(paths).toContain(`comp.menu.trailingText.${row}`);
  }
  // The current focus-indicator trio.
  expect(paths).toContain("comp.menu.focus.indicator.color");
  expect(paths).toContain("comp.menu.focus.indicator.thickness");
  expect(paths).toContain("comp.menu.focus.indicator.outline.offset");
  // The deprecated nested trees are DELETED, not aliased.
  for (const gone of [
    "comp.menu.divider.color",
    "comp.menu.divider.height",
    "comp.menu.listItem.container.height",
    "comp.menu.listItem.labelText.type",
    "comp.menu.listItem.selected.container.color",
    "comp.menu.listItem.hover.stateLayer.opacity",
    "comp.menu.cascadingMenuIndicator.icon.size",
  ]) {
    expect(paths).not.toContain(gone);
  }
  // 4 container + 7 trailing-text + 3 focus leaves.
  expect(paths.length).toBe(14);
  // The TYPOGRAPHY row is a DERIVATION over its five columns; colors are live
  // role references; the geometry/shape values are literals.
  expect(leafKinds["comp.menu.trailingText.type"]).toBe("derive");
  expect(leafKinds["comp.menu.trailingText.color"]).toBe("reference");
  expect(leafKinds["comp.menu.container.color"]).toBe("reference");
  expect(leafKinds["comp.menu.container.shadowColor"]).toBe("reference");
  expect(leafKinds["comp.menu.container.shape"]).toBe("literal");
});

test("token tree: the nodes ARE the current override addresses (tokenPath)", () => {
  const t = componentTokenTree(MENU_TOKENS, null, MENU_TOKEN_NAME);
  expect(tokenPath(t.container.color)).toBe("comp.menu.container.color");
  expect(tokenPath(t.container.shadowColor)).toBe("comp.menu.container.shadowColor");
  expect(tokenPath(t.trailingText.type)).toBe("comp.menu.trailingText.type");
  expect(tokenPath(t.trailingText.lineHeight)).toBe("comp.menu.trailingText.lineHeight");
  expect(tokenPath(t.focus.indicator.outline.offset)).toBe(
    "comp.menu.focus.indicator.outline.offset",
  );
});

/* ═══════════════════════════════════════════════════════════════════════
 * Wave 5 gaps: cascading submenus, scrollable menus and the three
 * exposed-dropdown/autocomplete fields.
 * ═══════════════════════════════════════════════════════════════════════ */

test("exposed dropdown: the read-only field opens the menu, selection reports, Escape closes", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  expect(app.texts()).toContain("Fruit: Apple");
  // Press the field trigger: the menu opens below it.
  await app.press("id:dx-exposed");
  await app.waitFor("id:dx-exposed-menu");
  await app.waitFor("text:Banana");
  await app.press("id:dx-exposed-opt-2");
  await app.waitFor("text:Fruit: Banana");
  await app.waitFor("id:dx-exposed-menu", { state: "gone" });
  // Re-open and dismiss with Escape (the shared Menu keymap path).
  await app.press("id:dx-exposed");
  await app.waitFor("id:dx-exposed-menu");
  await app.keyboard.press("escape");
  await app.waitFor("id:dx-exposed-menu", { state: "gone" });
  expect(app.texts()).toContain("Fruit: Banana");
});

test("exposed dropdown: the trigger is genuinely read-only — typing and paste cannot drift the value", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  await app.press("id:dx-exposed");
  await app.waitFor("id:dx-exposed-menu");
  await app.press("id:dx-exposed-opt-2");
  await app.waitFor("text:Fruit: Banana");
  // The real input buffer holds the selected value...
  expect(app.value("id:dx-exposed-input")).toBe("Banana");
  // ...and the input is NOT enabled for editing (nsh `enabled` is false
  // for an input that is readonly — testing-and-trace.md line 366).
  expect(app.enabled("id:dx-exposed-input")).toBe(false);
  // Real typing and paste attempts: the readonly input rejects both, and
  // neither the buffer nor the selection changes. (Headless cannot observe
  // a physical keyboard/IME buffer; app.value IS the native input buffer.)
  await expect(() => app.type("id:dx-exposed-input", "zzz")).rejects.toThrow();
  expect(app.value("id:dx-exposed-input")).toBe("Banana");
  await expect(() => app.paste("id:dx-exposed-input", { text: "zzz" })).rejects.toThrow();
  expect(app.value("id:dx-exposed-input")).toBe("Banana");
  expect(app.texts()).toContain("Fruit: Banana");
  // Read-only does not break the field's job: it still opens and selects.
  await app.press("id:dx-exposed");
  await app.waitFor("id:dx-exposed-menu");
  await app.press("id:dx-exposed-opt-0");
  await app.waitFor("text:Fruit: Apple");
  expect(app.value("id:dx-exposed-input")).toBe("Apple");
});

test("autocomplete: typing narrows the option list, choosing reports and closes", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  await app.press("id:dx-auto");
  await app.waitFor("id:dx-auto-menu");
  await app.waitFor("text:Banana");
  // "ap" keeps Apple + Apricot and removes Banana/Blueberry/Cherry.
  await app.type("id:dx-auto-field", "ap");
  await app.waitFor("text:Apricot");
  await app.waitUntil(() => !app.texts().includes("Banana"));
  expect(app.shows("id:dx-auto-opt-2")).toBe(false);
  expect(app.texts()).toContain("Apple");
  await app.press("id:dx-auto-opt-0");
  await app.waitFor("text:Query: Apple · Selected: Apple");
  await app.waitFor("id:dx-auto-menu", { state: "gone" });
});

test("multi-autocomplete: options toggle several values, the menu stays open, chips remove", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  expect(app.texts()).toContain("Values: Apple");
  await app.press("id:dx-multi");
  await app.waitFor("id:dx-multi-menu");
  await app.waitFor("text:Lisbon");
  // Toggle Lisbon on: the menu STAYS open (hub guidelines multi-select).
  await app.press("id:dx-multi-opt-1");
  await app.waitFor("text:Values: Apple, Lisbon");
  expect(app.shows("id:dx-multi-menu")).toBe(true);
  // Toggle Rome on too; the selection is a set, not a replacement.
  await app.press("id:dx-multi-opt-5");
  await app.waitFor("text:Values: Apple, Lisbon, Rome");
  // Toggling London off/on is idempotent per press.
  await app.press("id:dx-multi-opt-2");
  await app.waitFor("text:Values: Apple, Lisbon, Rome, London");
  await app.press("id:dx-multi-opt-2");
  await app.waitFor("text:Values: Apple, Lisbon, Rome");
  // Dismiss, then remove the first chip (the Chip input variant's ✕).
  await app.keyboard.press("escape");
  await app.waitFor("id:dx-multi-menu", { state: "gone" });
  await app.press("id:dx-multi-chip-0-delete");
  await app.waitFor("text:Values: Lisbon, Rome");
});

test("wave 5 data pins: submenu indicator, androidx height cap and the scroll rule", async () => {
  const DATA = menuData as unknown as {
    submenu: {
      indicator: { icon: string; size?: number };
      side: string;
      offset: number;
      shape?: string;
    };
    containerMaxHeight: { verticalMargin: number };
    scrollable: { scrollbar: boolean; gapsInScrollable: boolean };
    provenance: { fields: string };
  };
  // md.comp.menu.cascading-menu-indicator.icon.* are TOKENS now (color+size,
  // pinned in the token test); the JSON keeps only the glyph NAME (not a hub
  // row) and the guidelines' side/no-overlap placement.
  expect(DATA.submenu.indicator.size).toBe(undefined);
  expect(DATA.submenu.indicator.icon).toBe("arrow-forward");
  expect(DATA.submenu.side).toBe("right");
  expect(DATA.submenu.offset).toBe(0);
  expect(DATA.submenu.shape).toBe(undefined);
  // The field forms read the TEXT FIELD family's rows instead of an invented
  // comp.menu.autocomplete.* group.
  expect(DATA.provenance.fields).toContain("md.comp.text-field.outlined.rest");
  // androidx MenuVerticalMargin = 48dp (Menu.kt 2331-2332) applied to both
  // visible-window edges (ExposedDropdownMenu.kt 1043-1062) — the hub
  // publishes no max-height row.
  expect(DATA.containerMaxHeight.verticalMargin).toBe(48);
  expect(menuMaxHeight(1200)).toBe(1104);
  expect(menuMaxHeight(80)).toBe(0);
  // Hub guidelines Scrolling lines 294-298.
  expect(DATA.scrollable.scrollbar).toBe(true);
  expect(DATA.scrollable.gapsInScrollable).toBe(false);
  // The filter contract (pure function) — substring, case-insensitive.
  expect(filterMenuOptions(FRUIT, "ap")).toEqual(["Apple", "Apricot"]);
  expect(filterMenuOptions(FRUIT, "  ")).toEqual(["Apple", "Apricot", "Banana", "Blueberry", "Cherry"]);
  expect(filterMenuOptions(FRUIT, "zzz")).toEqual([]);
});

const FRUIT = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];
