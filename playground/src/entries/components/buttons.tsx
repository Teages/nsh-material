/**
 * Buttons — catalog entry.
 *
 * The five emphasis variants, both shape configurations, all five
 * Expressive sizes, the icon contract and the toggle rows have working
 * demos. Toggle buttons exist for the four container variants only (the
 * hub has no toggle text button); each demo drives the `Button`'s
 * controlled `selected` state so the color/shape swap is real (B.12).
 */

import type { ButtonTokenContract, ButtonVariant } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import type { Entry } from '../../model'
import {
  Button,
  BUTTON_TOKENS,

  defineMaterialTheme,
  extendComponents,
  typeStyleFrom,
  useMaterialTheme,
  useMaterialThemeSource,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Row(props: { children?: JSX.Element }) {
  return <View class="flex-row flex-wrap items-center gap-3">{props.children}</View>
}

/** One emphasis variant with a press counter. */
function variantDemo(variant: ButtonVariant, label: string, testID: string) {
  return function VariantDemo() {
    const md = useMaterialTheme()
    const pressed = signal(0)
    return (
      <View class="flex-col gap-3">
        <Row>
          <Button
            variant={variant}
            label={label}
            testID={testID}
            onPress={() => pressed.update(n => n + 1)}
          />
        </Row>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Pressed: {pressed()}
        </Text>
      </View>
    )
  }
}

const FilledDemo = variantDemo('filled', 'Filled', 'demo-buttons-filled')
const ElevatedDemo = variantDemo('elevated', 'Elevated', 'demo-buttons-elevated')
const TonalDemo = variantDemo('tonal', 'Tonal', 'demo-buttons-tonal')
const OutlinedDemo = variantDemo('outlined', 'Outlined', 'demo-buttons-outlined')
const TextDemo = variantDemo('text', 'Text', 'demo-buttons-text')

function SquareShapeDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button variant="filled" shape="square" label="Square filled" testID="demo-buttons-square" />
        <Button variant="tonal" shape="square" label="Square tonal" testID="demo-buttons-square-tonal" />
        <Button variant="outlined" shape="square" label="Square outlined" testID="demo-buttons-square-outlined" />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Square uses each size's per-size corner token instead of the resting pill.
      </Text>
    </View>
  )
}

function AnimatedShapeDemo() {
  const md = useMaterialTheme()
  const pressed = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button
          variant="filled"
          size="lg"
          label="Press to morph"
          testID="demo-buttons-animated-shape"
          onPress={() => pressed.update(n => n + 1)}
        />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Pressed: {pressed()} — holding the button morphed its corners to the pressed shape.
      </Text>
    </View>
  )
}

function SizesDemo() {
  const md = useMaterialTheme()
  const last = signal('—')
  const pick = (size: string) => () => last.set(size)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button size="xs" variant="filled" label="XS" testID="demo-buttons-size-xs" onPress={pick('XS')} />
        <Button size="sm" variant="filled" label="S" testID="demo-buttons-size-sm" onPress={pick('S')} />
        <Button size="md" variant="filled" label="M" testID="demo-buttons-size-md" onPress={pick('M')} />
      </Row>
      <Row>
        <Button size="lg" variant="filled" label="L" testID="demo-buttons-size-lg" onPress={pick('L')} />
        <Button size="xl" variant="filled" label="XL" testID="demo-buttons-size-xl" onPress={pick('XL')} />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Last size pressed: {last()}
      </Text>
    </View>
  )
}

function WithIconDemo() {
  const md = useMaterialTheme()
  const pressed = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button
          variant="filled"
          label="Check"
          icon="check"
          testID="demo-buttons-icon-leading"
          onPress={() => pressed.update(n => n + 1)}
        />
        <Button
          variant="tonal"
          label="Continue"
          trailingIcon="arrow-forward"
          testID="demo-buttons-icon-trailing"
          onPress={() => pressed.update(n => n + 1)}
        />
        <Button variant="outlined" label="Disabled" icon="check" disabled />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Icon buttons pressed: {pressed()}
      </Text>
    </View>
  )
}

/**
 * One toggle style: a live controlled toggle plus one resting selected,
 * so both toggle states of the variant are visible at once.
 */
function toggleDemo(variant: Exclude<ButtonVariant, 'text'>, label: string, testID: string) {
  return function ToggleDemo() {
    const md = useMaterialTheme()
    const selected = signal(false)
    const flip = () => selected.update(v => !v)
    return (
      <View class="flex-col gap-3">
        <Row>
          <Button
            variant={variant}
            label={label}
            selected={selected()}
            onPress={flip}
            testID={testID}
          />
          <Button
            variant={variant}
            label={`${label} selected`}
            selected
            testID={`${testID}-selected`}
          />
        </Row>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          The resting selected twin shows the other toggle state.
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {label} toggle: {selected()
            ? 'selected'
            : 'unselected'} — selecting swaps the toggle colors and squares the resting corners.
        </Text>
      </View>
    )
  }
}

const ToggleFilledDemo = toggleDemo('filled', 'Filled', 'demo-buttons-toggle-filled')
const ToggleElevatedDemo = toggleDemo('elevated', 'Elevated', 'demo-buttons-toggle-elevated')
const ToggleTonalDemo = toggleDemo('tonal', 'Tonal', 'demo-buttons-toggle-tonal')
const ToggleOutlinedDemo = toggleDemo('outlined', 'Outlined', 'demo-buttons-toggle-outlined')

function ToggleWithIconDemo() {
  const md = useMaterialTheme()
  const selected = signal(false)
  const flip = () => selected.update(v => !v)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button
          variant="filled"
          label="Save"
          icon="favorite"
          selected={selected()}
          onPress={flip}
          testID="demo-buttons-toggle-icon-filled"
        />
        <Button
          variant="tonal"
          label="Watch"
          icon="bell"
          selected={selected()}
          onPress={flip}
          testID="demo-buttons-toggle-icon-tonal"
        />
        <Button
          variant="outlined"
          label="Star"
          icon="star"
          selected={selected()}
          onPress={flip}
          testID="demo-buttons-toggle-icon-outlined"
        />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        One shared state across the styles: {selected()
          ? 'selected'
          : 'unselected'}.
      </Text>
    </View>
  )
}

function ToggleSizesDemo() {
  const md = useMaterialTheme()
  const selected = signal(false)
  const flip = () => selected.update(v => !v)
  const sizes = [
    ['xs', 'XS'],
    ['sm', 'S'],
    ['md', 'M'],
    ['lg', 'L'],
    ['xl', 'XL'],
  ] as const
  return (
    <View class="flex-col gap-3">
      <Row>
        {sizes.map(([size, name]) => (
          <Button
            variant="filled"
            size={size}
            label={name}
            selected={selected()}
            onPress={flip}
            testID={`demo-buttons-toggle-size-${size}`}
          />
        ))}
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        All five sizes share one state: {selected()
          ? 'selected'
          : 'unselected'} — each morphs to its own selected corner.
      </Text>
    </View>
  )
}

/**
 * The component-token override scope. Registering ONLY the button namespace
 * keeps this nested provider's overrides addressed at `comp.button.*` (the
 * same tree the Button binds in its own body). The catalog's pixel gate
 * samples this demo's two Buttons in ONE screenshot and ONE scheme, so the
 * fill delta is the override — not a scheme change.
 */
const compOverrideTheme = defineMaterialTheme<{ button: ButtonTokenContract }>({
  comp: { button: BUTTON_TOKENS },
})

/**
 * A literal container override (not a sys role) so the sampled fill cannot
 * coincide with the baseline primary/dark values the gate also checks.
 */
const OVERRIDDEN_FILL = '#00696aff'

function CompTokenOverrideDemo() {
  const md = useMaterialTheme()
  const parent = useMaterialThemeSource()
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button variant="filled" label="Baseline" testID="demo-comp-override-control" />
        <compOverrideTheme.Provider
          reference={parent.reference()}
          system={parent.system()}
          components={extendComponents(parent.components(), {
            button: {
              filled: {
                container: { color: OVERRIDDEN_FILL },
                labelText: { color: '#ffffffff' },
              },
            },
          })}
        >
          <Button variant="filled" label="Overridden" testID="demo-comp-override-themed" />
        </compOverrideTheme.Provider>
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Both filled Buttons render in the same scheme; the right one sits in a
        registered provider overriding md.comp.button.filled.container.color
        and label-text.color.
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'buttons',
  section: 'components',
  group: 'Actions',
  title: 'Buttons',
  description: 'Buttons prompt most actions in a UI, with an optional leading icon.',
  spec: 'components/buttons',
  examples: [
    {
      id: 'filled',
      title: 'Filled',
      source: 'catalog',
      Demo: FilledDemo,
    },
    {
      id: 'elevated',
      title: 'Elevated',
      source: 'catalog',
      Demo: ElevatedDemo,
    },
    {
      id: 'tonal',
      title: 'Tonal',
      source: 'catalog',
      Demo: TonalDemo,
    },
    {
      id: 'outlined',
      title: 'Outlined',
      source: 'catalog',
      Demo: OutlinedDemo,
    },
    {
      id: 'text',
      title: 'Text',
      source: 'catalog',
      Demo: TextDemo,
    },
    {
      id: 'square-shape',
      title: 'Square shape',
      source: 'catalog',
      Demo: SquareShapeDemo,
    },
    {
      id: 'animated-shape',
      title: 'Animated shape',
      description: 'The button morphs its corners while pressed.',
      source: 'catalog',
      Demo: AnimatedShapeDemo,
    },
    {
      id: 'sizes',
      title: 'Sizes',
      description: 'XS, S, M, L, XL.',
      source: 'catalog',
      Demo: SizesDemo,
    },
    {
      id: 'with-icon',
      title: 'With icon',
      source: 'catalog',
      Demo: WithIconDemo,
    },
    {
      id: 'toggle-filled',
      title: 'Toggle filled',
      description: 'A filled button that keeps a selected state — unselected it rests surface-container, selected it fills primary.',
      source: 'catalog',
      Demo: ToggleFilledDemo,
    },
    {
      id: 'toggle-elevated',
      title: 'Toggle elevated',
      description: 'An elevated button that keeps a selected state.',
      source: 'catalog',
      Demo: ToggleElevatedDemo,
    },
    {
      id: 'toggle-tonal',
      title: 'Toggle tonal',
      description: 'A tonal button that keeps a selected state — selected it fills secondary.',
      source: 'catalog',
      Demo: ToggleTonalDemo,
    },
    {
      id: 'toggle-outlined',
      title: 'Toggle outlined',
      description: 'An outlined button that keeps a selected state — selected it fills inverse-surface and drops its border.',
      source: 'catalog',
      Demo: ToggleOutlinedDemo,
    },
    {
      id: 'toggle-with-icon',
      title: 'Toggle with icon',
      description: 'Toggle buttons with a leading icon, one per container style.',
      source: 'catalog',
      Demo: ToggleWithIconDemo,
    },
    {
      id: 'toggle-sizes',
      title: 'Toggle sizes',
      description: 'Toggle buttons at XS, S, M, L and XL.',
      source: 'catalog',
      Demo: ToggleSizesDemo,
    },
    {
      id: 'comp-token-override',
      title: 'Component-token override',
      description:
        'The same filled Button with and without a registered md.comp.button.filled override.',
      source: 'catalog',
      Demo: CompTokenOverrideDemo,
    },
  ],
}
