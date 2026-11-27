/**
 * Dynamic color — the playground: a scheme derived from a source, either one a
 * person chooses or one extracted from the pixels of content. `cover` switches
 * the content path on (its own pixels are both drawn and fed to the library's
 * quantizer, so the source is real content); the text source stands in for a
 * chosen colour. `variant` is the scheme generator's own option, and the
 * preview is a real provider scope with real components.
 */

import type { JSX } from 'nsh'
import type { ColorSchemeVariant, RoleName } from 'nsh-material'

import { colorScheme, computed, Text, View } from 'nsh'
import {
  Button,
  createColorScheme,
  MaterialThemeProvider,
  schemeTheme,
  sourceColorFromPixels,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, text } from '../kit'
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

/** What the content knob holds: no content, or one of the two covers. */
const COVERS = ['none', 'lagoon', 'orchard'] as const

/** One opaque content pixel. */
type Pixel = readonly [number, number, number]

interface Cover {
  readonly name: string
  readonly rows: readonly (readonly Pixel[])[]
}

/**
 * Two deterministic covers. These colours are CONTENT data — the pixels of the
 * artwork, which the scheme is derived from — never theme values.
 */
const COVER_DATA: Readonly<Record<'lagoon' | 'orchard', Cover>> = {
  lagoon: {
    name: 'Lagoon',
    rows: [
      [
        [18, 58, 116],
        [18, 58, 116],
        [18, 58, 116],
        [52, 148, 176],
      ],
      [
        [18, 58, 116],
        [52, 148, 176],
        [52, 148, 176],
        [236, 96, 64],
      ],
      [
        [28, 92, 140],
        [52, 148, 176],
        [242, 194, 72],
        [242, 194, 72],
      ],
    ],
  },
  orchard: {
    name: 'Orchard',
    rows: [
      [
        [88, 148, 44],
        [88, 148, 44],
        [126, 172, 52],
        [236, 188, 60],
      ],
      [
        [52, 108, 40],
        [88, 148, 44],
        [236, 188, 60],
        [236, 188, 60],
      ],
      [
        [146, 78, 32],
        [52, 108, 40],
        [126, 172, 52],
        [88, 148, 44],
      ],
    ],
  },
}

/** The roles echoed as swatches inside the derived scope. */
const SWATCHES: readonly RoleName[] = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'secondaryContainer',
  'tertiary',
  'surface',
]

function coverOf(id: string): Cover | null {
  return id === 'lagoon' || id === 'orchard'
    ? COVER_DATA[id]
    : null
}

/** The cover's pixels as an opaque RGBA buffer, the shape the extractor takes. */
function rgba(cover: Cover): number[] {
  const out: number[] = []
  for (const row of cover.rows) {
    for (const [r, g, b] of row) out.push(r, g, b, 255)
  }
  return out
}

/** `#rrggbb` for one content pixel (drawing the artwork, not a theme colour). */
function pixelHex(pixel: Pixel): string {
  return `#${pixel
    .map(value => Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0'))
    .join('')}`
}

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

/** The content itself: the cover's pixels, drawn from the same data the source came from. */
function CoverArt(props: { cover: Cover, testID: string }): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View
      testID={props.testID}
      class="flex-col"
      style={{
        borderRadius: md.sys.shape.corner.small(),
        overflow: 'hidden',
      }}
    >
      {props.cover.rows.map(row => (
        <View class="flex-row">
          {row.map(pixel => (
            <View style={{
              width: 24,
              height: 24,
              backgroundColor: pixelHex(pixel),
            }}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

/** The derived scope's body: the source caption, real buttons and the roles. */
function Preview(props: {
  cover: Cover | null
  source: string
  variant: ColorSchemeVariant
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View class="w-80 flex-col gap-3">
      <View class="flex-row items-center gap-3">
        <If when={props.cover}>
          {cover => <CoverArt cover={cover()} testID={`${props.testID}-cover`} />}
        </If>
        <View class="flex-1 flex-col gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'titleSmall'),
            color: md.sys.color.onSurface(),
            numberOfLines: 2,
          }}
          >
            {`Source ${props.source} · ${props.variant}`}
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
            numberOfLines: 2,
          }}
          >
            {props.cover === null
              ? 'A source colour a person chose.'
              : `Derived from the ${props.cover.name} cover's pixels.`}
          </Text>
        </View>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Button variant="filled" label="Primary action" />
        <Button variant="tonal" label="Tonal" />
        <Button variant="outlined" label="Outlined" />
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
 * The specimen: the source the knobs name (a cover's extracted dominant colour,
 * or the chosen colour), then the scheme generated from it in a provider scope.
 */
function DynamicScheme(props: {
  cover: string
  source: string
  variant: ColorSchemeVariant
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  const content = computed(() => coverOf(props.cover))
  const derived = computed(() => {
    const cover = content()
    if (cover === null)
      return normalizeSource(props.source)
    return sourceColorFromPixels(rgba(cover)) ?? null
  })
  const scheme = computed(() => {
    const source = derived()
    return source === null
      ? null
      : createColorScheme(source, { variant: props.variant })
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
              cover={content()}
              source={brand().source}
              variant={props.variant}
              testID={props.testID}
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
    cover: choice(COVERS, 'none', { label: 'Content' }),
    source: text('#6750a4'),
    variant: choice(VARIANTS, 'tonalSpot'),
  },
  render: (props, ctx) => (
    <DynamicScheme
      cover={props.cover}
      source={props.source}
      variant={props.variant}
      testID={ctx.testID}
    />
  ),
})
