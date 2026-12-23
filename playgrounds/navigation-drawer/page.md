`NavigationDrawer` shows a modal drawer, a permanent standard dock, or a dismissible dock over the page. Its destinations are driven by `items` or a composed `children` body.

## Usage

The example imports icon constructors from the helper shown in [Icons & Assets](/guide/icons-and-assets).

```tsx
import type { NavigationDrawerEntry } from 'nsh-material'
import { signal } from 'nsh'
import { Button, NavigationDrawer } from 'nsh-material'
import { homeIcon, mailIcon, settingsIcon } from './icons'

const items: NavigationDrawerEntry[] = [
  { id: 'home', label: 'Home', icon: homeIcon },
  { kind: 'sectionLabel', label: 'Mail' },
  {
    id: 'inbox',
    label: 'Inbox',
    icon: mailIcon,
    badgeLabel: '3 unread'
  },
  { kind: 'divider' },
  { id: 'settings', label: 'Settings', icon: settingsIcon },
]

function MailDrawer() {
  const open = signal(false)
  const destination = signal('home')

  return (
    <>
      <Button label="Open navigation" onPress={() => open.set(true)} />
      <NavigationDrawer
        open={open()}
        variant="modal"
        items={items}
        value={destination()}
        onChange={id => destination.set(id)}
        onDismiss={() => open.set(false)}
        headline="Mail"
      />
    </>
  )
}
```

## Behavior

- `variant="modal"` covers the page with a scrim; `"standard"` is a permanent dock beside the content; `"dismissible"` is that dock while its `open` flag is true.
- The sheet is 360dp wide by default, clamped to 240–360dp and shrunk to its host when narrower. A docked drawer takes the height its host gives it.
- A destination press reports its `id` only: the caller owns `open` and decides whether a selection closes the sheet.
- The modal drawer reports dismissal on the scrim, Escape, system back and a dismissing drag. Without `onDismiss`, every dismissal attempt is refused.
- `items` can interleave destination rows with `{ kind: 'divider' }` and `{ kind: 'sectionLabel', label }` entries. Destinations support optional `icon`, `activeIcon`, `badge` with `badgeLabel`, `accessibilityLabel` and `disabled`.
- Alternatively omit `items` and pass a `children` body (with `scrollable`, default `true`). `header`, `headline` and `footer` slots sit around the destinations; `label` names the navigation region (default "Navigation menu") and `dismissLabel` names the modal scrim control (default "Dismiss navigation drawer").

## Accessibility

- The drawer is a `navigation` region named by `label`. Destination rows are `tab`s named by `accessibilityLabel` or `label`, reporting selected and disabled state.
- Destinations form one Tab stop: Up/Down move focus without wrapping and skip disabled rows; Enter/Space press the focused row.
- On open, the modal drawer moves focus to the active destination (or `initialFocus`), traps Tab inside the sheet, and keeps the scrim out of the Tab order. The scrim carries a dismiss button name when `onDismiss` is provided.
- Escape closes the modal drawer only when `onDismiss` is set.
