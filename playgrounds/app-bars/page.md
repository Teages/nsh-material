App bars place navigation, a title, actions and search at the top of a screen. `TopAppBar` covers the small, medium and large bar sizes; `AppBarWithSearch` is the integrated search app bar.

## Usage

The examples import icon constructors from the helper shown in [Icons & Assets](/guide/icons-and-assets).

```tsx
import { TopAppBar } from 'nsh-material'
import { menuIcon, moreIcon, searchIcon } from './icons'

function Header() {
  return (
    <TopAppBar
      title="Library"
      leading={menuIcon}
      leadingAccessibilityLabel="Open navigation"
      actions={[searchIcon, moreIcon]}
      actionLabels={['Search', 'More options']}
      adaptiveActions
      scrollBehavior="exitUntilCollapsed"
      scrollOffset={0}
      onLeadingPress={() => toggleNavigation()}
      onActionPress={index => handleAction(index)}
    />
  )
}
```

```tsx
import { signal } from 'nsh'
import { AppBarWithSearch } from 'nsh-material'
import { moreIcon } from './icons'

function SearchHeader() {
  const query = signal('')

  return (
    <AppBarWithSearch
      value={query()}
      onChange={event => query.set(event.value)}
      placeholder="Search messages"
      leadingAccessibilityLabel="Open navigation"
      actions={[moreIcon]}
      actionLabels={['More options']}
      searchBarAlignment="center"
      searchBarWidth="bounded"
      onActionPress={index => handleAction(index)}
      onSubmit={next => runSearch(next)}
    />
  )
}
```

## Behavior

### Top app bar

- `size` is `"small"` (default), `"medium"` or `"large"`. `title` accepts a string (the page header in the size's type scale) or an element placed as is, such as a search field or segmented row; the bar keeps its token height and leaves the remaining width to an element title. `subtitle` sits under the title and `secondRow` adds a custom row below the chrome.
- Trailing `actions` entries are icon slots or descriptors shaped `{ icon, accessibilityLabel?, onPress?, badge?, badgeLabel?, disabled?, testID? }`. `actionLabels` names icon-slot actions by index and `onActionPress(index)` reports their presses.
- `adaptiveActions` measures the row and moves actions that no longer fit into an overflow menu at the bar's end; `maxVisibleActions` caps the visible row outright.
- Scroll behaviors read `scrollOffset`: `"none"` changes nothing, `"pinned"` changes the bar's fill and keeps it in place, `"enterAlways"` also gives up height, and `"exitUntilCollapsed"` collapses a medium or large bar continuously with the offset and keeps it pinned at the small chrome height. `collapseOnScroll` collapses a medium or large bar to the small phase once the offset passes its expanded title row.
- `centerAligned` centers the title.

### App bar with search

- `AppBarWithSearch` pairs the bar's navigation slot, trailing actions, safe-area insets and scroll behavior with an embedded contained `SearchBar`.
- `searchBarAlignment` places the field at the `"start"`, `"center"` or `"end"` of the free span between navigation and actions.
- `searchBarWidth` takes `"bounded"` (fills the span up to 720dp) or `"adaptive"` (fills up to 312dp, holds, then takes half the span), optionally capped by `searchBarMaxWidth`.
- The bar pads top and horizontal system bar insets by default; `insets="none"` leaves that to the caller.
- Its scroll behaviors reuse the top app bar's chrome: `"enterAlways"` gives up height with the offset, `"exitUntilCollapsed"` keeps the pinned single-row height, and `"none"` or `"pinned"` leave the row alone.
- Pair it with `SearchView` on the same controlled query and open state. `SearchView`'s `returnFocus` can return focus to the bar's field through its `inputRef`.

## Accessibility

- A string `title` renders as a `header` text in the size's type scale; an element title is placed as the caller's own content. A leading icon constructor renders a button named `leadingAccessibilityLabel` (default "Navigation"); plain icon-slot actions use `actionLabels[index]` (falling back to `"Action N"`), and descriptors use their own `accessibilityLabel`.
- Overflowed actions live in a menu behind a "More options" button. A descriptor's badge is hidden from assistive tech and its spoken text comes from `badgeLabel`.
- The search field is exposed as a search control named by `accessibilityLabel`; actions and navigation keep their own accessible names around it.
