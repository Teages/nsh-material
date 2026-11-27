/**
 * Custom brand color — the playground: a brand source colour put through the
 * library's scheme generator, shown inside a real provider scope with real
 * components and role swatches. `variant` and `contrast` are the generator's
 * own options, so the scheme is the official one for that source. A source
 * that is not a colour cannot be generated, so the subject says so instead of
 * handing the generator a bad seed.
 */

import type { JSX } from 'nsh'
import type { ColorSchemeVariant, RoleName } from 'nsh-material'

import { colorScheme, computed, Text, View } from 'nsh'
import {
  Button,
  createColorScheme,
  MaterialThemeProvider,
  schemeTheme,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, number, text } from '../kit'
import { entry } from './entry'

/** The official scheme variants, tonalSpot being Material's default. */
const VARIANTS = [
  'tonalSpot',
  'content',
  'expressive',
  'fidelity',
  'vibrant',
  'neutral',
  'monochrome',
  'rainbow',
  'fruitSalad',
] as const satisfies readonly ColorSchemeVariant[]

/** The roles echoed as swatches inside the brand scope. */
const SWATCHES: readonly RoleName[] = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'secondaryContainer',
  'tertiary',
  'tertiaryContainer',
  'surface',
  'surfaceContainer',
  'outline',
  'inversePrimary',
]

/**
 * A source colour as the generator takes it (`#rgb`, `#rrggbb` or
 * `#aarrggbb`), or null when the knob holds something else.
 */
function normalizeSource(source: string): string | null {
  const text = source.trim()
  const hex = text.startsWith('#')
    ? text.slice(1)
    : text
  return /^(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)
    ? `#${hex}`
    : null
}

/** The brand scope's body: a real button row and the scheme's roles. */
function Preview(props: {
  source: string
  variant: ColorSchemeVariant
  contrast: number
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View class="w-80 flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'titleSmall'),
        color: md.sys.color.onSurface(),
        numberOfLines: 2,
      }}
      >
        {`Source ${props.source} · ${props.variant} · contrast ${props.contrast}`}
      </Text>
      <View class="flex-row flex-wrap gap-2">
        <Button variant="filled" label="Primary" />
        <Button variant="tonal" label="Secondary" />
        <Button variant="outlined" label="Outline" />
      </View>
      <View class="flex-row flex-wrap gap-2">
        {SWATCHES.map(role => (
          <View class="flex-col gap-1" style={{ width: 88 }}>
            <View
              style={{
                height: 36,
                borderRadius: md.sys.shape.corner.small(),
                borderWidth: 1,
                borderColor: md.sys.color.outlineVariant(),
                backgroundColor: md.sys.color[role](),
              }}
            />
            <Text style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
              numberOfLines: 1,
            }}
            >
              {`${role} ${md.sys.color[role]()}`}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

/**
 * The specimen: the generated brand scheme in a provider, or what went wrong
 * with the source. The brand scheme is built from the knobs, never merged into
 * the app's baseline data.
 */
function Brand(props: {
  source: string
  variant: ColorSchemeVariant
  contrast: number
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  const scheme = computed(() => {
    const source = normalizeSource(props.source)
    return source === null
      ? null
      : createColorScheme(source, { variant: props.variant, contrast: props.contrast })
  })
  const appearance = (): 'light' | 'dark' => colorScheme() === 'dark'
    ? 'dark'
    : 'light'
  return (
    <View testID={props.testID} class="flex-col items-center">
      <If when={scheme()}>
        {brand => (
          <MaterialThemeProvider
            reference={schemeTheme(brand(), appearance()).reference}
            system={schemeTheme(brand(), appearance()).system}
          >
            <Preview
              source={brand().source}
              variant={props.variant}
              contrast={props.contrast}
            />
          </MaterialThemeProvider>
        )}
      </If>
      <If when={scheme() === null}>
        {() => (
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.error(),
          }}
          >
            {`Not a source colour: "${props.source}". Use #rgb, #rrggbb or #aarrggbb.`}
          </Text>
        )}
      </If>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    source: text('#0061a4'),
    variant: choice(VARIANTS, 'tonalSpot'),
    contrast: number(0, { min: -1, max: 1, step: 0.25 }),
  },
  render: (props, ctx) => (
    <Brand
      source={props.source}
      variant={props.variant}
      contrast={props.contrast}
      testID={ctx.testID}
    />
  ),
})
