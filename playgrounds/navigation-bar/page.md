`NavigationBar` is the bottom navigation bar for switching between top-level destinations. `FloatingNavigationBar` is the floating pill form with the same destination contract.

## Usage

The examples import icon constructors from the helper shown in [Icons & Assets](/guide/icons-and-assets).

```tsx
import type { NavigationBarItem } from 'nsh-material'
import { signal } from 'nsh'
import { NavigationBar } from 'nsh-material'
import { homeIcon, mailIcon, personIcon, searchIcon } from './icons'

const items: NavigationBarItem[] = [
  { id: 'home', label: 'Home', icon: homeIcon },
  {
    id: 'mail',
    label: 'Mail',
    icon: mailIcon,
    badgeValue: { count: 3 }
  },
  { id: 'search', label: 'Search', icon: searchIcon },
  { id: 'person', label: 'Profile', icon: personIcon },
]

function BottomBar() {
  const value = signal('home')

  return (
    <NavigationBar
      items={items}
      value={value()}
      onChange={id => value.set(id)}
      variant="expressive"
      arrangement="centered"
    />
  )
}
```

```tsx
import type { NavigationBarItem } from 'nsh-material'
import { signal } from 'nsh'
import { FloatingNavigationBar } from 'nsh-material'
import { homeIcon, mailIcon, searchIcon } from './icons'

const items: NavigationBarItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: homeIcon,
    badgeValue: { count: 3 }
  },
  { id: 'mail', label: 'Mail', icon: mailIcon },
  { id: 'search', label: 'Search', icon: searchIcon },
]

function FloatingBar() {
  const value = signal('home')

  return (
    <FloatingNavigationBar
      items={items}
      value={value()}
      onChange={id => value.set(id)}
    />
  )
}
```

## Behavior

- The default `"expressive"` variant is the short 64dp bar with labels always visible. `variant="baseline"` is the legacy 80dp bar with vertical items only.
- `arrangement="centered"` centers the destination group and gives the extra width to the ends — the medium-window layout, where the horizontal item (`iconPosition: 'start'`) also belongs. `"equalWeight"` is the default.
- Badge values cap at four characters ("999+"). An `unread` badge is hidden and unspoken while its destination is selected. `badgeValue` supports `{ count?, dot?, showZero?, label?, unread? }`; a caller `badge` element wins, and `badgeLabel` supplies its spoken text.
- Items take `icon` and an optional `activeIcon` (falls back to `icon`), `alwaysShowLabel`, `accessibilityLabel` and `disabled`. Disabled items reject presses and dim their content; a selected item keeps its indicator undimmed.
- `FloatingNavigationBar` is one rounded container with a full-content pill indicator enclosing both the icon and label of the selected destination. It takes `items` and either controlled `value` or uncontrolled `defaultValue`; its destinations keep badges, disabled state and labels. `iconPosition: 'start'` puts the icon beside the label inside the pill. `variant` and `arrangement` belong to the standard bar only. `FloatingNavigationBarItem` is exported for custom composition.

## Accessibility

- The bar is a `tablist`; each destination is a `tab` named by `accessibilityLabel` or its `label`, reporting selected and disabled state.
- The floating bar's destinations form one Tab stop: Left/Right move focus, Home/End jump to the ends, and Enter/Space select the focused destination, skipping disabled items.
- Badge values are announced with the destination name (`badgeLabel` or the derived count); an unread badge on the selected destination is omitted so the state is not read twice.
