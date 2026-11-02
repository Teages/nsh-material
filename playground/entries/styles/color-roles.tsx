/**
 * Color roles — catalog entry.
 *
 * §6 requires the roles in the light AND dark scheme side by side, so the
 * demo does not read the live appearance: each column is an explicit
 * `MaterialThemeProvider` whose `sys.color` assignments are the baseline
 * scheme's literal light / dark values. The library's own baseline data
 * (`BASELINE_COLOR`, from src/foundation/tokens/color.json) is the source of
 * those fixed values; every swatch, label and the selection readout is read
 * through `md.sys.color` from the column's own scope, so the two columns
 * cannot drift from the token system or from each other.
 */

import type { RoleName } from '../../../src'

import type { Entry } from '../../model'
import { signal, Text, View } from 'nsh'
import {
  BASELINE_COLOR,
  MaterialThemeProvider,
  ROLE_NAMES,

  typeStyleFrom,
  useMaterialTheme,
} from '../../../src'

/** The two appearances the baseline data carries. */
type Scheme = 'light' | 'dark'

/** One rendered role: the `md.sys.color` name and its display token path. */
interface Swatch { role: RoleName, token: string }

/** A swatch row for one role (`onPrimaryContainer` → `md.sys.color.onPrimaryContainer`). */
const swatch = (role: RoleName): Swatch => ({ role, token: `md.sys.color.${role}` })

/** The two schemes, always rendered together. */
const SCHEMES: { id: Scheme, label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

const PRIMARY: Swatch[] = [
  swatch('primary'),
  swatch('onPrimary'),
  swatch('primaryContainer'),
  swatch('onPrimaryContainer'),
]

const SECONDARY: Swatch[] = [
  swatch('secondary'),
  swatch('onSecondary'),
  swatch('secondaryContainer'),
  swatch('onSecondaryContainer'),
]

const TERTIARY: Swatch[] = [
  swatch('tertiary'),
  swatch('onTertiary'),
  swatch('tertiaryContainer'),
  swatch('onTertiaryContainer'),
]

const ERROR: Swatch[] = [
  swatch('error'),
  swatch('onError'),
  swatch('errorContainer'),
  swatch('onErrorContainer'),
]

const SURFACE_CONTAINERS: Swatch[] = [
  swatch('surface'),
  swatch('surfaceContainerLowest'),
  swatch('surfaceContainerLow'),
  swatch('surfaceContainer'),
  swatch('surfaceContainerHigh'),
  swatch('surfaceContainerHighest'),
]

const INVERSE: Swatch[] = [
  swatch('inverseSurface'),
  swatch('inverseOnSurface'),
  swatch('inversePrimary'),
]

const OUTLINE: Swatch[] = [
  swatch('outline'),
  swatch('outlineVariant'),
]

/**
 * The fixed baseline assignment of one scheme: all 35 roles, from the
 * library's pinned baseline data (src/foundation/tokens/color.json). This is
 * the DATA the fixed comparison renders; consumers below read it only through
 * `md.sys.color`, never from the JSON.
 */
function baselineOverrides(scheme: Scheme) {
  const color: Record<string, string> = {}
  for (const role of ROLE_NAMES) color[role] = BASELINE_COLOR[scheme][role]
  return {
    sys: { color },
  }
}

/** Stable override objects: a provider's effect sees the same identity. */
const BASELINE = {
  light: baselineOverrides('light'),
  dark: baselineOverrides('dark'),
} as const

interface Selected { scheme: Scheme, swatch: Swatch, value: string }

/** One column's body: every color/type value comes from its provider scope. */
function SchemeColumnBody(props: {
  testID: string
  scheme: { id: Scheme, label: string }
  tokens: Swatch[]
  selected: () => Selected | null
  onSelect: (selected: Selected) => void
}) {
  const md = useMaterialTheme()
  return (
    <View class="flex-1 flex-col gap-2">
      <View class="flex-col">
        <Text style={{
          ...typeStyleFrom(md, 'titleSmall'),
          color: md.sys.color.onSurface(),
        }}
        >
          {props.scheme.label}
        </Text>
        <Text
          style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
            opacity: 0.6,
          }}
        >
          {`${props.scheme.id} scheme`}
        </Text>
      </View>
      <Each of={props.tokens} key={swatch => swatch.token}>
        {(swatch) => {
          const isSelected
            = props.selected()?.scheme === props.scheme.id
              && props.selected()?.swatch.token === swatch().token
          return (
            <View
              role="button"
              testID={`${props.testID}-${props.scheme.id}-${swatch().role}`}
              onPress={() =>
                props.onSelect({
                  scheme: props.scheme.id,
                  swatch: swatch(),
                  value: md.sys.color[swatch().role](),
                })}
              class="flex-row items-center gap-2 p-1"
              style={{
                borderRadius: md.sys.shape.corner.small(),
                backgroundColor: isSelected
                  ? md.sys.color.secondaryContainer()
                  : 'transparent',
              }}
            >
              <View
                class="h-8 w-8 shrink-0"
                style={{
                  borderRadius: md.sys.shape.corner.small(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                  backgroundColor: md.sys.color[swatch().role](),
                }}
              />
              <View class="flex-1 flex-col">
                <Text
                  style={{
                    ...typeStyleFrom(md, 'labelSmall'),
                    color: md.sys.color.onSurface(),
                  }}
                  numberOfLines={1}
                >
                  {swatch().token}
                </Text>
                <Text
                  style={{
                    ...typeStyleFrom(md, 'labelSmall'),
                    color: md.sys.color.onSurfaceVariant(),
                    opacity: 0.6,
                  }}
                  numberOfLines={1}
                >
                  {`role: ${swatch().role}`}
                </Text>
                <Text
                  style={{
                    ...typeStyleFrom(md, 'labelSmall'),
                    color: md.sys.color.onSurfaceVariant(),
                    opacity: 0.6,
                  }}
                  numberOfLines={1}
                >
                  {md.sys.color[swatch().role]()}
                </Text>
              </View>
            </View>
          )
        }}
      </Each>
    </View>
  )
}

/** Two labeled scheme columns plus the last swatch pressed. */
function RoleSwatches(props: { tokens: Swatch[], testID: string }) {
  const selected = signal<Selected | null>(null)
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row items-start gap-4">
        <Each of={SCHEMES} key={scheme => scheme.id}>
          {scheme => (
            <MaterialThemeProvider overrides={BASELINE[scheme().id]}>
              <SchemeColumnBody
                testID={props.testID}
                scheme={scheme()}
                tokens={props.tokens}
                selected={selected}
                onSelect={value => selected.set(value)}
              />
            </MaterialThemeProvider>
          )}
        </Each>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {selected() === null
          ? 'Press a swatch to report its baseline scheme value. Both columns are explicit light/dark theme scopes fed by the library\'s fixed baseline data, so they stay fixed when the system appearance flips.'
          : `Selected: ${selected()!.swatch.token} · ${selected()!.scheme} ${selected()!.value}`}
      </Text>
    </View>
  )
}

function demo(tokens: Swatch[], testID: string) {
  return function RoleFamilyDemo() {
    return <RoleSwatches tokens={tokens} testID={testID} />
  }
}

const PrimaryDemo = demo(PRIMARY, 'demo-color-primary')
const SecondaryDemo = demo(SECONDARY, 'demo-color-secondary')
const TertiaryDemo = demo(TERTIARY, 'demo-color-tertiary')
const ErrorDemo = demo(ERROR, 'demo-color-error')
const SurfaceContainersDemo = demo(SURFACE_CONTAINERS, 'demo-color-surface')
const InverseDemo = demo(INVERSE, 'demo-color-inverse')
const OutlineDemo = demo(OUTLINE, 'demo-color-outline')

export const entry: Entry = {
  id: 'color-roles',
  section: 'styles',
  group: 'Color',
  title: 'Color roles',
  description:
    'Color roles map a scheme\'s named colors to surfaces, text and interactive elements, and every role has a light and a dark value.',
  spec: 'styles/color/roles',
  examples: [
    {
      id: 'primary',
      title: 'Primary',
      description: 'Primary, on primary, primary container and on primary container.',
      source: 'spec',
      Demo: PrimaryDemo,
    },
    {
      id: 'secondary',
      title: 'Secondary',
      description: 'Secondary, on secondary, secondary container and on secondary container.',
      source: 'spec',
      Demo: SecondaryDemo,
    },
    {
      id: 'tertiary',
      title: 'Tertiary',
      description: 'Tertiary, on tertiary, tertiary container and on tertiary container.',
      source: 'spec',
      Demo: TertiaryDemo,
    },
    {
      id: 'error',
      title: 'Error',
      description: 'Error, on error, error container and on error container.',
      source: 'spec',
      Demo: ErrorDemo,
    },
    {
      id: 'surface-containers',
      title: 'Surface containers',
      description: 'Surface and the five surface container levels, from lowest to highest.',
      source: 'spec',
      Demo: SurfaceContainersDemo,
    },
    {
      id: 'inverse',
      title: 'Inverse',
      description: 'Inverse surface, inverse on surface and inverse primary.',
      source: 'spec',
      Demo: InverseDemo,
    },
    {
      id: 'outline',
      title: 'Outline',
      description: 'Outline and outline variant.',
      source: 'spec',
      Demo: OutlineDemo,
    },
  ],
}
