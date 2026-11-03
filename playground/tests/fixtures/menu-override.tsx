/**
 * Theme-override fixture for tests/components/menu/menu-overrides.test.tsx:
 * the Menu family under an app theme that registers `list` and `menu`.
 *
 * The deprecated `md.comp.menu.list-item.*` rows are gone; the row content,
 * typography, icons and state rows are the standalone List family's
 * `comp.list.listItem.*` rows. This fixture overrides those real paths and
 * proves they reach the Menu renderer:
 *
 * - one label typography COLUMN (`listItem.labelText.size`) reaches the
 *   derived `type` aggregate AND the real label Text span;
 * - one state-layer opacity (`listItem.hover.stateLayer.opacity`) changes the
 *   row's hover composite;
 * - icon CONTENT rows (`listItem.leadingIcon.color`,
 *   `listItem.selected.trailingIcon.color`) reach the resolver the real Icons
 *   paint from;
 * - the house trailing-text projection (`trailingText.type`) and the focus
 *   numeric rows stay Menu-owned and are read through `menuItemColors` /
 *   `menuFocusIndicator`.
 *
 * A dead redirect (still reading a deleted menu list-item literal) would keep
 * the 16pt body-large label; a dead opacity would keep 0.08.
 */

import type { ListTokenContract, MenuTokenContract } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import { darkSys, defineMaterialTheme, lightSys, LIST_TOKENS, materialRef, Menu, MENU_TOKEN_NAME, MENU_TOKENS, MenuDivider, menuFocusIndicator, MenuItem, menuItemColors, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ list: ListTokenContract, menu: MenuTokenContract }>({
  comp: { list: LIST_TOKENS, menu: MENU_TOKENS },
})

/** Distinctive values so no assertion can coincide with a default. */
const OVERRIDDEN_LABEL_SIZE = 15
const OVERRIDDEN_TRAILING_SIZE = 18
const OVERRIDDEN_HOVER_OPACITY = 0.2
const OVERRIDDEN_LEADING_ICON = '#00ff00ff'
const OVERRIDDEN_SELECTED_TRAILING_ICON = '#ff00ffff'
const OVERRIDDEN_TRAILING_TEXT = '#0000ffff'

/**
 * The probes read both trees in the OVERRIDING scope and go through the
 * component's OWN consumers (`menuItemColors` / `menuFocusIndicator`).
 */
function Probes() {
  const list = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const menu = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const plain = menuItemColors({}, list, menu)
  const hover = menuItemColors({ interaction: 'hover' }, list, menu)
  const selected = menuItemColors({ selected: true }, list, menu)
  const ring = menuFocusIndicator(menu)
  const line = (testID: string, value: string): JSX.Element => (
    <View testID={testID}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{value}</Text>
    </View>
  )
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      {/* The real List-family rows through the Menu resolver. */}
      {line('mo-label-size', `${list.listItem.labelText.type().fontSize}`)}
      {line('mo-trailing-size', `${menu.trailingText.type().fontSize}`)}
      {line('mo-hover-bg', hover.hoverBackground)}
      {line('mo-leading-icon', plain.leadingIcon)}
      {line('mo-trailing-icon', selected.trailingIcon)}
      <View testID="mo-trailing-text">
        <Text style={{ fontSize: 14, lineHeight: 20, color: plain.trailingText }}>trailing</Text>
      </View>
      {/* The focus ring's OWN consumer (a null default would read "none"). */}
      {line(
        'mo-focus-ring',
        `${ring.outlineWidth ?? 'none'}/${ring.outlineOffset ?? 'none'}`,
      )}
    </View>
  )
}

function Demo() {
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        list: {
          listItem: {
            labelText: { size: OVERRIDDEN_LABEL_SIZE },
            hover: {
              stateLayer: { opacity: OVERRIDDEN_HOVER_OPACITY },
            },
            leadingIcon: { color: OVERRIDDEN_LEADING_ICON },
            selected: {
              trailingIcon: { color: OVERRIDDEN_SELECTED_TRAILING_ICON },
            },
          },
        },
        menu: {
          trailingText: {
            color: OVERRIDDEN_TRAILING_TEXT,
            type: { fontSize: OVERRIDDEN_TRAILING_SIZE },
          },
          focus: {
            indicator: {
              thickness: 3,
              outline: { offset: 2 },
            },
          },
        },
      }}
    >
      <View style={{ flexDirection: 'column', rowGap: 12, paddingTop: 64 }}>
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
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
