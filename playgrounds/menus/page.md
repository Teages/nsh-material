`Menu` is the anchored panel for a set of actions or choices. The family also ships the section label, grouped container, divider, gap, and the field-backed forms `ExposedDropdown`, `AutocompleteField` and `MultiAutocompleteField`.

## Usage

```tsx
import type { ViewRef } from 'nsh'
import { signal } from 'nsh'
import { Button, Menu, MenuDivider, MenuItem } from 'nsh-material'

function EditMenu() {
  const open = signal(false)
  let trigger: ViewRef | undefined

  return (
    <>
      <Button
        ref={node => (trigger = node)}
        label="Edit"
        onPress={() => open.set(true)}
      />
      <Menu
        open={open()}
        anchor={trigger}
        onDismiss={() => open.set(false)}
        returnFocus={() => trigger?.focus()}
      >
        <MenuItem label="Cut" trailingText="⌘X" onPress={() => pick('cut')} />
        <MenuItem label="Copy" trailingText="⌘C" selected onPress={() => pick('copy')} />
        <MenuDivider />
        <MenuItem label="Delete" onPress={() => pick('delete')} />
      </Menu>
    </>
  )
}
```

```tsx
import { signal } from 'nsh'
import { AutocompleteField, ExposedDropdown, MultiAutocompleteField } from 'nsh-material'

function FieldMenus() {
  const fruit = signal('Apple')
  const query = signal('')
  const places = signal(['Berlin', 'Lisbon'])

  return (
    <>
      <ExposedDropdown
        label="Fruit"
        value={fruit()}
        options={['Apple', 'Banana', 'Cherry']}
        onChange={value => fruit.set(value)}
      />
      <AutocompleteField
        label="Fruit"
        value={query()}
        selected={fruit()}
        options={['Apple', 'Banana', 'Cherry']}
        onChange={next => query.set(next)}
        onSelect={(next) => {
          query.set(next)
          fruit.set(next)
        }}
      />
      <MultiAutocompleteField
        label="Places"
        values={places()}
        options={['Berlin', 'Lisbon', 'Paris', 'Rome']}
        onChange={next => places.set(next)}
      />
    </>
  )
}
```

## Behavior

- A menu hangs from the view that opened it through `anchor` (or the nearest positioned parent when omitted). `align` picks `"bottom"` (default) or `"top"` and `gap` adds space from the trigger edge (default 8dp); placement only positions the panel.
- `MenuItem` supports a leading `icon` (or `leading` slot), trailing `trailingIcon`/`trailing` slot, shortcut `trailingText` and `supportingText`. Passing `selected` (true or false) turns the row into a `menuitemradio` — or `menuitemcheckbox` with `selectMode="multiple"`; true fills the selection and draws the check. `MenuDivider` groups rows; `submenu={() => ...}` opens a cascading panel beside the row, never over it, built lazily while open.
- The Expressive vertical menu is the default (`variant="baseline"` opts into the legacy menu). Expressive menus add `MenuSectionLabel` rows, `color` styles (`"standard"` default, `"vibrant"`), `MenuGroup` containers and `MenuGap` spacers: each group is its own rounded surface with position-aware shapes, separated by a transparent gap.
- A scrollable menu mounts a scroll container with a persistent scrollbar only once its entries overflow its cap; a menu that fits stays unclipped, including its `MenuGroup` shadows. An anchored menu is held to the room reported by its `Overlay` on the trigger's side (further clamped by `maxHeight` when given), while an in-place menu caps at `maxHeight` (default `windowHeight - 96`). `focusOnOpen` defaults to `true`; `dismissOnTab` closes when Tab leaves; `returnFocus` returns focus to the trigger after a keyboard dismissal.
- `ExposedDropdown` shows the committed value in a read-only field, `AutocompleteField` accepts typing and filters options by its current `value`, and `MultiAutocompleteField` collects several choices as input chips in the field while filtering by its query. All three take `variant="outlined"` (default) or `"filled"` and default `appearance` to `"expressive"` (matching sibling `TextField` controls); `ExposedDropdown` and `AutocompleteField` accept `appearance="baseline"` to opt into the baseline select and autocomplete token sets. Field menus default `menu.scrollable` to `true` (`menu={{ scrollable: false }}` opts out).
- Passing `children` replaces the built-in rows with static JSX or a render callback receiving a reactive scope (`query`, `setQuery`, `select`, `toggle`, `close`, …); `open`, `onOpenChange` and `menu` control the panel. `FieldMenuBox` wraps any trigger and menu content with the same scope, measured width and optional token scope (`matchAnchorWidth` defaults to `true`, clamped 112–280dp; `tokenScope` applies `"select"` or `"autocomplete"` tokens).

## Accessibility

- The panel is a `menu` by default (or `group` via `panelRole`) and can be named with `panelLabel`. Rows are `menuitem`, or `menuitemradio`/`menuitemcheckbox` when `selected` is defined, reporting checked and disabled state; submenu rows report expanded state. A row's accessible name composes `label`, `supportingText` and `badgeLabel`.
- Opening moves focus to the first row unless `focusOnOpen={false}`. Up/Down move within the focused panel, Home/End jump to its ends, Right opens or enters a submenu, Left closes a submenu back to its parent row, Enter/Space activate the focused row, Escape dismisses, and letter keys cycle through matching rows. `dismissOnTab` closes when Tab leaves while letting focus continue to the destination.
- Field forms expose their trigger as a `combobox` named by `label` with expanded state; each selected input chip has a remove action named "Remove {value}". Custom `children` and `FieldMenuBox` triggers should provide their own roles and labels.
