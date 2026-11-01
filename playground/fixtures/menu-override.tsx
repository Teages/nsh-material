/**
 * Theme-override fixture for tests/components/menu/menu-overrides.test.tsx
 * (the list-override / navigation-rail-override precedent): the Menu family
 * under an app theme that registers `menu` and overrides
 *
 * - ONE column of the label TYPOGRAPHY row (`listItem.labelText.size`), so the
 *   DERIVED `type` aggregate must reach the real label Text span;
 * - a DIRECT override of the OTHER typography aggregate
 *   (`listItem.trailingText.type`), proving a direct aggregate assignment wins
 *   over the derived one (the hub's "a direct override still wins" rule);
 * - one state-layer opacity row (`listItem.hover.stateLayer.opacity`), so the
 *   per-state opacity is live (it feeds the row's hover composite);
 * - the icon-slot CONTENT rows (`withLeadingIcon.leadingIcon.color`,
 *   `selected.withLeadingIcon.trailingIcon.color`), read by the resolver the
 *   component paints the real Icons with;
 * - the deprecated-but-applied cascading-indicator size row;
 * - the focus-indicator numeric rows (`thickness` / `outline.offset`), whose
 *   defaults are unpublished NULLs — an override must WIRE the ring;
 * - the divider height row (the md.comp.divider redirect).
 *
 * A dead aggregate (a literal copied from sys) would keep the 14pt label-large
 * size here; a dead state-layer row would keep 0.08; a dead focus row would
 * keep drawing no ring (undefined outline width).
 */

import type { JSX } from "nsh";
import { mount, Text, View } from "nsh";

import {
  Menu,
  MenuDivider,
  MenuItem,
  MENU_TOKEN_NAME,
  MENU_TOKENS,
  defineMaterialTheme,
  menuFocusIndicator,
  menuItemColors,
  useCompTokens,
  type MenuTokenContract,
} from "../../src";

const app = defineMaterialTheme<{ menu: MenuTokenContract }>({
  comp: { menu: MENU_TOKENS },
});

/** Distinctive values so no assertion can coincide with a default. */
const OVERRIDDEN_LABEL_SIZE = 15;
const OVERRIDDEN_TRAILING_SIZE = 18;
const OVERRIDDEN_HOVER_OPACITY = 0.2;
const OVERRIDDEN_LEADING_ICON = "#00ff00ff";
const OVERRIDDEN_SELECTED_TRAILING_ICON = "#ff00ffff";
const OVERRIDDEN_INDICATOR_SIZE = 20;
const OVERRIDDEN_FOCUS_THICKNESS = 3;
const OVERRIDDEN_FOCUS_OFFSET = 2;
const OVERRIDDEN_DIVIDER_HEIGHT = 2;

/** The probes read the tree in the OVERRIDING scope (a child of Provider) and
 * go through the component's OWN consumers (`menuItemColors` /
 * `menuFocusIndicator`), not raw token reads alone. */
function Probes() {
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS);
  const plain = menuItemColors({}, tokens);
  const hover = menuItemColors({ interaction: "hover" }, tokens);
  const selected = menuItemColors({ selected: true }, tokens);
  const ring = menuFocusIndicator(tokens);
  const line = (testID: string, value: string): JSX.Element => (
    <View testID={testID}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>{value}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: "column", rowGap: 4 }}>
      {/* The derived typography aggregate (column override) and the directly
          overridden trailing aggregate. */}
      {line("mo-label-size", `${tokens.listItem.labelText.type().fontSize}`)}
      {line("mo-trailing-size", `${tokens.listItem.trailingText.type().fontSize}`)}
      {/* The per-state opacity through the component's own hover composite. */}
      {line("mo-hover-bg", hover.hoverBackground)}
      {/* The icon-slot content rows through the resolver. */}
      {line("mo-leading-icon", plain.leadingIcon)}
      {line("mo-trailing-icon", selected.trailingIcon)}
      {/* The deprecated-but-applied indicator size + the divider height. */}
      {line("mo-indicator-size", `${tokens.cascadingMenuIndicator.icon.size()}`)}
      {line("mo-divider-height", `${tokens.divider.height()}`)}
      {/* The focus ring's OWN consumer (a null default would read "none"). */}
      {line(
        "mo-focus-ring",
        `${ring.outlineWidth ?? "none"}/${ring.outlineOffset ?? "none"}`,
      )}
    </View>
  );
}

function Demo() {
  return (
    <app.Provider
      overrides={{
        comp: {
          menu: {
            divider: { height: OVERRIDDEN_DIVIDER_HEIGHT },
            listItem: {
              labelText: { size: OVERRIDDEN_LABEL_SIZE },
              trailingText: { type: { fontSize: OVERRIDDEN_TRAILING_SIZE } },
              hover: { stateLayer: { opacity: OVERRIDDEN_HOVER_OPACITY } },
              withLeadingIcon: { leadingIcon: { color: OVERRIDDEN_LEADING_ICON } },
              selected: {
                withLeadingIcon: { trailingIcon: { color: OVERRIDDEN_SELECTED_TRAILING_ICON } },
              },
            },
            cascadingMenuIndicator: { icon: { size: OVERRIDDEN_INDICATOR_SIZE } },
            focus: {
              indicator: {
                thickness: OVERRIDDEN_FOCUS_THICKNESS,
                outline: { offset: OVERRIDDEN_FOCUS_OFFSET },
              },
            },
          },
        },
      }}
    >
      <View style={{ flexDirection: "column", rowGap: 12, paddingTop: 64 }}>
        <Probes />
        {/* The REAL row: the label/trailing spans carry the overridden
            typography; the selected row draws the check in the overridden
            trailing-icon color and the submenu slot draws the indicator. */}
        <View class="relative">
          <Menu open testID="mo-menu" onDismiss={() => {}}>
            <MenuItem
              label="Override row"
              icon="star"
              trailingText="F2"
              selected
              testID="mo-row"
              submenu={<MenuItem label="Override child" testID="mo-child" />}
            />
            <MenuDivider testID="mo-divider" />
          </Menu>
        </View>
      </View>
    </app.Provider>
  );
}

mount(Demo);
