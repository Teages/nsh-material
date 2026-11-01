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
import { MENU_TOKENS } from "../../../src/components/menu/tokens";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes; the
 * disabled alpha byte = round(0.38 × 255) = 97 = 0x61). */
const LIGHT = {
  surfaceContainer: "#f3edf7ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  outlineVariant: "#cac4d0ff",
  disabledContent: "#1d1b2061",
};
const DARK = {
  surfaceContainer: "#211f26ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  outlineVariant: "#49454fff",
  disabledContent: "#e6e0e961",
};

test("resolver probes: the surface, item and state-layer rows (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  // The panel + divider (bound token nodes).
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(LIGHT.surfaceContainer);
  expect(app.spanStyle("id:p-divider >> text:p-divider").color).toBe(LIGHT.outlineVariant);
  // A plain row: on-surface label, on-surface-variant icons + trailing
  // text, on-surface state layers (the raw layer colors — the component
  // composites them over the row).
  expect(app.spanStyle("id:p-label >> text:p-label").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-icon >> text:p-icon").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-trailing-text >> text:p-trailing-text").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:p-hover >> text:p-hover").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-focus >> text:p-focus").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-pressed >> text:p-pressed").color).toBe(LIGHT.onSurface);
  // A selected row: the secondary-container fill, on-secondary-container
  // content — the state layer rides the fill's content color too.
  expect(app.spanStyle("id:p-sel-label >> text:p-sel-label").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:p-sel-container >> text:p-sel-container").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:p-sel-state-layer >> text:p-sel-state-layer").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // A disabled row: on-surface @0.38 content, no fill.
  expect(app.spanStyle("id:p-off-label >> text:p-off-label").color).toBe(LIGHT.disabledContent);
  expect(app.spanStyle("id:p-off-icon >> text:p-off-icon").color).toBe(LIGHT.disabledContent);
});

test("appearance: dark scheme re-resolves the reactive probes and real spans", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:p-container >> text:p-container").color).toBe(DARK.surfaceContainer);
  expect(app.spanStyle("id:p-divider >> text:p-divider").color).toBe(DARK.outlineVariant);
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

test("data pins: the non-color menu.json rows the renderer consumes (field-wise)", async () => {
  const DATA = menuData as unknown as {
    container: {
      elevation: string;
      shape: string;
      minWidth: number;
      maxWidth: number;
      verticalPadding: number;
      anchorGap: number;
    };
    item: {
      height: number;
      horizontalPadding: number;
      betweenSpace: number;
      iconSize: number;
      label: { typeRole: string };
      trailingText: { typeRole: string };
    };
    divider: { height: number; verticalPadding: number; horizontalInset: number };
  };
  // Container: level2, extra-small, 112–280 (the brief's verify-vs-sources
  // rows; androidx MenuTokens agrees). The surface color is the token
  // md.comp.menu.container now.
  expect(DATA.container.elevation).toBe("level2");
  expect(DATA.container.shape).toBe("extraSmall");
  expect(DATA.container.minWidth).toBe(112);
  expect(DATA.container.maxWidth).toBe(280);
  expect(DATA.container.verticalPadding).toBe(8);
  expect(DATA.container.anchorGap).toBe(8);
  // Item: 48dp rows, 12/12 paddings, 24dp icons, label-large label and
  // trailing text (colors are md.comp.menu.item.* tokens now).
  expect(DATA.item.height).toBe(48);
  expect(DATA.item.horizontalPadding).toBe(12);
  expect(DATA.item.betweenSpace).toBe(12);
  expect(DATA.item.iconSize).toBe(24);
  expect(DATA.item.label.typeRole).toBe("labelLarge");
  expect(DATA.item.trailingText.typeRole).toBe("labelLarge");
  // Divider: 1dp (the replacement), 8dp vertical, 12 inset; its color is
  // the md.comp.menu.divider token.
  expect(DATA.divider.height).toBe(1);
  expect(DATA.divider.verticalPadding).toBe(8);
  expect(DATA.divider.horizontalInset).toBe(12);
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx / checkbox.test.tsx pattern). Role references
  // only resolve inside a mounted scope, so the VALUES are probed through
  // the fixture; here the TREE and the default KINDS are pinned.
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
  // The applied rows: panel surface + divider, the plain/selected/disabled
  // item rows, the explicit per-state layer group and the cascading
  // indicator. The focus indicator color is recorded, not applied.
  expect(paths).toContain("comp.menu.container");
  expect(paths).toContain("comp.menu.divider");
  expect(paths).toContain("comp.menu.focusIndicator");
  expect(paths).toContain("comp.menu.submenu.indicator");
  expect(paths).toContain("comp.menu.item.label");
  expect(paths).toContain("comp.menu.item.icon");
  expect(paths).toContain("comp.menu.item.trailingText");
  expect(paths).toContain("comp.menu.item.stateLayer.hover");
  expect(paths).toContain("comp.menu.item.stateLayer.focus");
  expect(paths).toContain("comp.menu.item.stateLayer.pressed");
  expect(paths).toContain("comp.menu.item.selected.container");
  expect(paths).toContain("comp.menu.item.selected.content");
  expect(paths).toContain("comp.menu.item.disabled.content");
  // 13 menu leaves + the 6 exposed-dropdown field leaves
  // (md.comp.menu.autocomplete.*), which the field previously hard-coded.
  expect(paths).toContain("comp.menu.autocomplete.container");
  expect(paths).toContain("comp.menu.autocomplete.selection");
  expect(paths.length).toBe(19);
  // Only the disabled content is a derivation (on-surface @0.38); every
  // other leaf is a live role reference, and there are no literals.
  expect(leafKinds["comp.menu.item.disabled.content"]).toBe("derive");
  expect(leafKinds["comp.menu.container"]).toBe("reference");
  expect(leafKinds["comp.menu.item.selected.container"]).toBe("reference");
  expect(Object.values(leafKinds).filter((value) => value === "literal")).toEqual([]);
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
      indicator: { icon: string; size: number };
      side: string;
      offset: number;
      shape: string;
    };
    containerMaxHeight: { verticalMargin: number };
    scrollable: { scrollbar: boolean; gapsInScrollable: boolean };
    fields: Record<string, unknown>;
  };
  // md.comp.menu.cascading-menu-indicator.icon.size (the deprecated row,
  // specs.md line 414) + the guidelines side/no-overlap rule; the color is
  // the md.comp.menu.submenu.indicator token (pinned in the token test).
  expect(DATA.submenu.indicator.size).toBe(24);
  expect(DATA.submenu.indicator.icon).toBe("arrow-forward");
  expect(DATA.submenu.side).toBe("right");
  expect(DATA.submenu.offset).toBe(0);
  expect(DATA.submenu.shape).toBe("extraSmall");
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
