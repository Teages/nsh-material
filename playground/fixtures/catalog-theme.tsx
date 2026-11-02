/**
 * Fixture for `playground/catalog-theme.test.tsx` — local theme scopes around
 * REAL catalog UI and library components.
 *
 * Covers:
 * - a `MaterialThemeProvider` scheme + explicit `sys.color` override feeding
 *   the public catalog helpers (`DemoPanel`, `StatusChip`) and real Buttons;
 * - `sys.typescale` override on a public-UI Text (bodySmall weight/size) and the
 *   `sys.shape.corner` node value;
 * - a NEAR provider whose `overrides` prop is added and removed at runtime;
 * - appearance switching (the test calls `app.setColorScheme`) so scoped
 *   scheme roles and the public UI's colors re-resolve instead of freezing.
 *
 * EVIDENCE BOUNDARY: `nsh/test` reads text spans only. View/Canvas pixels
 * (container fills, Icon stroke, corner radii) cannot be asserted headlessly;
 * the shape probe renders the resolved node value as text instead.
 */

import { mount, signal, Text, View } from 'nsh'

import {
  Button,
  createColorScheme,
  MaterialThemeProvider,
  typeStyleFrom,
  useMaterialTheme,
} from '../../src'
import { DemoPanel } from '../ui/demo-panel'
import { StatusChip } from '../ui/status-chip'

const OUTER = createColorScheme('#6750a4')
const OVERRIDE_PRIMARY = '#b00020'

/** A near-scope assignment the test adds and removes. */
const NEAR = {
  sys: {
    color: { primary: '#00ff00' },
  },
} as const

function Probe(props: { prefix: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col">
      <Text
        testID={`fx-${props.prefix}-primary`}
        style={{
          color: md.sys.color.primary(),
        }}
      >
        {`${props.prefix} ${md.sys.color.primary()}`}
      </Text>
      <Button testID={`fx-${props.prefix}-button`} label={`${props.prefix} button`} />
    </View>
  )
}

/**
 * The public demo body: rendered by DemoPanel's `demo` slot, inside the
 * same scoped surface as the panel frame.
 */
function PublicProbeBody() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-2">
      <StatusChip status="partial" />
      <Text
        testID="fx-public-primary"
        style={{
          color: md.sys.color.primary(),
        }}
      >
        public primary
      </Text>
      <Text
        testID="fx-public-type"
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurface(),
        }}
      >
        public type
      </Text>
      <Text testID="fx-public-corner">{`corner ${md.sys.shape.corner.medium()}`}</Text>
      <Button testID="fx-public-button" label="Scoped action" />
    </View>
  )
}

/** The public catalog UI under the static override scope. */
function PublicUi() {
  return (
    <DemoPanel
      title="Theme scope probe"
      description="Public body small under a scoped override"
      testID="fx-public-panel"
      demo={PublicProbeBody}
    />
  )
}

const STATIC_OVERRIDES = {
  sys: {
    color: { primary: OVERRIDE_PRIMARY },
    typescale: {
      bodySmall: { size: 17, weight: 700 },
    },
    shape: {
      corner: { medium: 3 },
    },
  },
} as const

function App() {
  const near = signal<typeof NEAR | null>(null)
  return (
    <View class="flex-col gap-3">
      <MaterialThemeProvider scheme={OUTER}>
        <Probe prefix="outer" />

        <MaterialThemeProvider overrides={near() ?? undefined}>
          <Probe prefix="near" />
        </MaterialThemeProvider>

        <Button
          testID="fx-near-toggle"
          label="toggle near"
          onPress={() => near.update(value => (value === null
            ? NEAR
            : null))}
        />

        <MaterialThemeProvider scheme={OUTER} overrides={STATIC_OVERRIDES}>
          <PublicUi />
        </MaterialThemeProvider>
      </MaterialThemeProvider>
    </View>
  )
}

mount(App)
