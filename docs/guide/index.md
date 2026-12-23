---
layout: doc
title: Getting Started
description: Install nsh-material and build your first Material 3 Expressive screen in an nsh TSX app.
---

## Requirements

- nsh CLI `>=0.11.0` (`nsh.json` declares the module contract against `nsh: ">=0.11.0"`).
- An nsh TSX app with a root entry mounted with `mount(...)`.

`nsh-material` is a pure TSX `nshm` module: no build step, zero runtime dependencies, no bundled fonts or assets, and no `capabilities` required. Its modules are side-effect-free and tree-shakeable, so an app bundles only the components and tokens it imports.

## Install

```sh
nsh add github:Teages/nsh-material          # latest tag
nsh add github:Teages/nsh-material@^0.1     # version range
```

Import everything from the single public specifier `nsh-material`:

```tsx
import { Button, Card, Dialog, SPRING_FAST_SPATIAL } from 'nsh-material'
```

The module exports one entry (`src/index.ts` via the repository root `nsh.json`): component families, shared foundation primitives, baseline theme layers, dynamic color utilities, and token readers all come from that one specifier.

## Quick Start

All components are controlled and read the nearest `MaterialThemeProvider`. The provider takes complete layers and does not merge with an enclosing provider; choose the baseline system layer for the host appearance:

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
        backgroundColor: md.sys.color.surface(),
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
          <Text
            style={{
              ...typeStyleFrom(md, 'bodyLarge'),
              color: md.sys.color.onSurface(),
            }}
          >
            Notifications
          </Text>
          <Switch
            checked={subscribed()}
            onChange={next => subscribed.set(next)}
            accessibilityLabel="Notifications"
          />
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

The app owns its state in `signal(...)` and passes current values plus change handlers to components. Token reads happen in JSX expressions (`md.sys.color.surface()`) so they follow theme and appearance changes.

See `examples/todo/App.tsx` for a complete multi-screen consumer built from `nsh-material` and the nsh core API, and every section of the live playgrounds for interactive component states.

## Next Steps

- [Theming & Tokens](/guide/theming) — baseline layers, dynamic color schemes, partial layer overrides, and component token registration.
- [Controlled State & Styling](/guide/controlled-state) — the controlled component contract, reactive props, Tailwind plus token styles, and theme-aware readers.
- [Icons & Assets](/guide/icons-and-assets) — the `IconSlot` contract, wrapping `nsh-icon`, and direct elements.
- [Layout, Overlays & Accessibility](/guide/layout-and-overlays) — window size classes, app-root overlays, focus primitives, and reduced motion.
- [Components](/components/) — the full component catalog with live playgrounds.
