# nsh-material

Material Design 3 **Expressive** component library and reactive token system for [nsh](https://github.com/longbridge/nsh) TSX apps.

[Live Docs & Playgrounds](https://nsh-material.teages.dev) · [Developer Guide](https://nsh-material.teages.dev/guide/) · [MIT License](./LICENSE)

- **Pure TSX `nshm`** — no build step, zero runtime dependencies, no bundled fonts or assets, and no `capabilities` required.
- **Tree-shakeable** — side-effect-free modules, so apps bundle only the components and tokens they import.
- **Reactive `md.*` tokens & dynamic color** — full `md.ref` / `md.sys` / `md.comp` tree, HCT/CAM16 dynamic schemes (`createColorScheme` + pixel extraction), contrast levels, baseline and emphasized typescale roles, and morphable shapes.
- **Full M3 Expressive catalog** — controlled components backed by interactive browser playgrounds.

## Install

Requires nsh CLI `>=0.11.0`.

```sh
nsh add github:Teages/nsh-material          # latest tag
nsh add github:Teages/nsh-material@^0.1     # version range
```

Import everything from the single public specifier:

```tsx
import { Button, Card, Dialog, SPRING_FAST_SPATIAL } from 'nsh-material'
```

## Quick start

All components are controlled and read the nearest `MaterialThemeProvider`.

```tsx
import { colorScheme, mount, signal, Text, View } from 'nsh'
import {
  Button,
  Card,
  darkSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  Switch,
  TextField,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'

function Content() {
  const md = useMaterialTheme()
  const name = signal('')
  const subscribed = signal(false)

  return (
    <View
      class="flex-1 justify-center gap-4 p-6 pt-[env(safe-area-inset-top)]"
      style={{
        backgroundColor: md.sys.color.surface()
      }}
    >
      <Card variant="outlined" class="flex-col gap-4">
        <TextField
          label="Name"
          value={name()}
          onChange={e => name.set(e.value)}
          supportingText={name() === ''
            ? 'Your display name'
            : `Hello, ${name()}!`}
        />
        <View class="flex-row items-center justify-between">
          <Text style={{
            ...typeStyleFrom(md, 'bodyLarge'),
            color: md.sys.color.onSurface()
          }}
          >
            Notifications
          </Text>
          <Switch checked={subscribed()} onChange={next => subscribed.set(next)} />
        </View>
        <Button
          variant="filled"
          fullWidth
          label={subscribed()
            ? `Subscribe as ${name() || '…'}`
            : 'Save'}
          onPress={() => {}}
        />
      </Card>
    </View>
  )
}

function App() {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
    >
      <Content />
    </MaterialThemeProvider>
  )
}

mount(App)
```

## Theming

Every leaf in `md.ref.*`, `md.sys.*`, and `md.comp.*` is a reactive accessor. Generate dynamic schemes at runtime from any seed color, extend system layers, or register typed component-level overrides:

```tsx
import {
  BUTTON_TOKENS,
  createColorScheme,
  defineMaterialTheme,
  schemeTheme,
} from 'nsh-material'

const scheme = createColorScheme('#006874', { variant: 'expressive', contrast: 0 })
const theme = schemeTheme(scheme, 'light')
const app = defineMaterialTheme({
  comp: { button: BUTTON_TOKENS }
})

// <app.Provider reference={theme.reference} system={theme.system}
//   components={{ button: { filled: { container: { color: '#B00020' } } } }} />
```

See the [Getting Started & Theming guides](https://nsh-material.teages.dev/guide/) and the [Styles](https://nsh-material.teages.dev/styles/) and [Foundations](https://nsh-material.teages.dev/foundations/) sections in the live docs for color roles, contrast layers, typography, shapes, elevation, motion springs, and spacing.

## What's included

Explore every component interactively at **[nsh-material.teages.dev](https://nsh-material.teages.dev)**:

| Category | Highlights | Docs |
| --- | --- | --- |
| **Actions** | `Button`, `IconButton`, `Fab`, `AnimatedFab`, `FabMenu`, `SplitButton`, `ConnectedButtonGroup`, `SegmentedButton` | [Components](https://nsh-material.teages.dev/components/) |
| **Selection & inputs** | `Checkbox`, `Radio`, `Switch`, `Slider`, `TextField`, `SearchBar`, `SearchView`, `DatePicker`, `DateRangePicker`, `TimePicker`, `TimeScroll`, `ScrollField`, `AutocompleteField`, `ExposedDropdown`, `MultiAutocompleteField` | [Components](https://nsh-material.teages.dev/components/) |
| **Containment & overlays** | `Card`, `Carousel`, `Chip`, `List`, `Divider`, `Dialog`, `BottomSheet`, `SideSheet`, `Menu`, `FieldMenuBox`, `Tooltip`, `RichTooltip`, `Scrollbar`, `PullToRefresh` | [Components](https://nsh-material.teages.dev/components/) |
| **Navigation & communication** | `TopAppBar`, `AppBarWithSearch`, `NavigationBar`, `FloatingNavigationBar`, `NavigationRail`, `NavigationDrawer`, `NavigationSuite`, `FloatingToolbar`, `DockedToolbar`, `ToolbarFab`, `Tabs`, `Badge`, `Snackbar`, `SnackbarHost`, `LoadingIndicator`, `WavyLinearProgress`, `CircularWavyProgress` | [Components](https://nsh-material.teages.dev/components/) |
| **Styles** | Color roles, HCT dynamic schemes, baseline & emphasized typescale roles, morphable shapes, expressive springs, spacing tokens, `IconSlot` contract for `nsh-icon` or custom elements (no bundled icon set) | [Styles](https://nsh-material.teages.dev/styles/) |
| **Foundations** | `ModalSurface`, `rovingFocus`, `FocusTrapSentinel`, `createRipple`, `useWindowSizeClass`, reduced-motion helpers, transitions | [Foundations](https://nsh-material.teages.dev/foundations/) |

## Development

```sh
pnpm lint        # ESLint + custom architecture rule tests (pnpm fmt to autofix)
pnpm typecheck   # manifest check + nsh check across library, playgrounds, example, screenshots, and the docs site (tsc)
pnpm test        # library and playground nsh test suites
pnpm -C docs dev # build playgrounds and start VitePress docs locally
```

## License

MIT — see [LICENSE](./LICENSE). Third-party Apache-2.0 components (`src/color/` from Material Color Utilities and `src/foundation/shape*.ts` from AndroidX `androidx.graphics.shapes`) keep their original licenses; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
