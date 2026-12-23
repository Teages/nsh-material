Search pairs the query pill of `SearchBar` with the focused surface opened by `SearchView`.

## Usage

```tsx
import { signal } from 'nsh'
import { SearchBar } from 'nsh-material'

function PlanetSearch() {
  const query = signal('')
  return (
    <SearchBar
      value={query()}
      placeholder="Search planets"
      onChange={event => query.set(event.value)}
      onSubmit={next => console.log('search', next)}
    />
  )
}
```

```tsx
import { signal } from 'nsh'
import { Button, SearchView } from 'nsh-material'

function SearchOverlay() {
  const open = signal(false)
  const query = signal('')
  return (
    <>
      <Button label="Open search" onPress={() => open.set(true)} />
      <SearchView
        open={open()}
        query={query()}
        placeholder="Search planets"
        resultItems={[
          {
            id: 'earth',
            label: 'Earth',
            onPress: () => console.log('Earth'),
          },
        ]}
        onOpenChange={next => open.set(next)}
        onChange={event => query.set(event.value)}
      />
    </>
  )
}
```

## Behavior

- **SearchBar basics**: `value` is controlled. The leading slot defaults to the search glyph; pass `leadingIcon={null}` to hide it. The trailing slot defaults to auto-clear that grows on a nonempty query; pass `trailingIcon={null}` to suppress it, or supply a constructor and handle `onTrailingIconPress`. `trailingActions` adds optional icon buttons, and `avatar` adds an optional avatar.
- **SearchBar variants**: `variant="divided"` swaps the contained pill's morphing focus margins for a flat bar. `density="compact"` gives the smaller 40dp embedded pill with no elevation, no focus margin and no morph. `constrainWidth` clamps the pill to 360–720dp unless the host sizes it. `focusOnClear` (default `true`) returns focus to the input after clear.
- **SearchView layouts**: `SearchView` opens as `fullScreen` (filling the window) or `docked` (a popup over a scrim). Both own the open flag: back, a scrim press and Escape request `onOpenChange(false)`, while `onSubmit` reports the query without closing. `returnFocus` returns focus to the trigger after the view finishes closing.
- **Results**: supply caller-rendered results through `results`, or use built-in `resultItems`. Built-in rows form one Tab stop with arrow and Home/End navigation, and Enter or Space activates the focused row. `resultsAnnouncement` sets the polite update message (default `"Search results updated"`).
- **Disabled and blur**: `disabled` blocks query edits and trailing presses and dims text and icons. Blurring the query field leaves the view open.

## Accessibility

- The query input is named by `accessibilityLabel`, defaulting to `placeholder`. Each entry in `trailingActions` requires an `accessibilityLabel` because the action has no visible text; the default trailing action is named by `trailingIconLabel` (default `"Search action"`), and the auto-clear action announces `"Clear search"`.
- Built-in result rows are a list of buttons with one Tab stop; arrow keys and Home/End move focus, and Enter/Space activates a row. Changes to the results or query are announced politely.
- When the view closes, use `returnFocus` to restore keyboard focus to the trigger control.
