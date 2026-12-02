# playgrounds/

One playground per catalog entry: the component behind **knobs**, so a person,
a test or an agent observes any combination of its props without writing code.
The docs site embeds them and is the catalog (`docs/`, `pnpm docs:dev`).

```
playgrounds/
├── nsh.json  nsh.lock  tsconfig.json   # ONE manifest for the whole directory
├── App.tsx                               # the manifest's entry: lists every playground
├── kit/                                  # the framework every playground renders through
├── registry/                             # ordering only: sections → groups → entries
└── <entry id>/                           # self-contained; nothing here is shared
    ├── entry.ts                          # the registry entry: metadata, knobs, examples (pure data)
    ├── playground.tsx                    # the declaration: the subject and its knobs
    ├── App.tsx                           # the entry module: mounts the playground
    ├── <entry id>.test.tsx               # what the playground itself adds
    ├── page.md                           # optional prose for the entry's docs page
    └── tsconfig.json                     # lets `nsh check` run on this entry alone
```

## The two things a playground shows

- **Knob view** (the default, `view=props`): ONE instance of the component, every knob live, so variables combine.
- **Examples**: the subject once per value of ONE knob, the others held — the range of a single variable. An example is data, never demo code.

What belongs in neither: the caller's logic (a theme override, an app-owned toggle loop). The component is what is under observation; a press, a change or a dismissal is reported to the **event strip** under the stage instead of being answered.

## Declaring a playground

```tsx
// playgrounds/buttons/playground.tsx
import { choice, definePlayground, optionalToggle, text, toggle } from '../kit'
import { entry } from './entry'

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice([
      'filled',
      'elevated',
      'tonal',
      'outlined',
      'text'
    ], 'filled', { remount: true }),
    size: choice(['xs', 'sm', 'md', 'lg', 'xl'], 'md', { remount: true }),
    label: text('Button'),
    selected: optionalToggle(),
    disabled: toggle(false),
  },
  render: (props, ctx) => (
    <Button
      variant={props.variant}
      label={props.label}
      selected={props.selected}
      disabled={props.disabled}
      onPress={() => ctx.emit('onPress')}
      testID={ctx.testID}
    />
  ),
})
```

```tsx
// playgrounds/buttons/App.tsx
import { mountPlayground } from '../kit'
import { playground } from './playground'

mountPlayground(playground)
```

**Knobs** (`kit/spec.ts`) — one per prop that changes what the component renders or how it behaves. Buttons has ten; that is the scale. Leave out refs, callbacks (wire them to `ctx.emit`), `class`/`style`, `testID`, accessibility-only props.

| Builder | Values | Control |
|---|---|---|
| `choice(options, initial, opts?)` | one of the options | chips |
| `toggle(initial, opts?)` | `false`, `true` | switch |
| `optionalToggle(initial?, opts?)` | `undefined` (the prop left out), `false`, `true` | chips |
| `text(initial, opts?)` | any string | field |
| `number(initial, { min, max, step })` | a number in range | slider |

Options: `label` (the caption; the knob's name without it), `labels` (what a choice's options read as on their chips and captions) and **`remount: true`**. A `number` lands on its step: a parameter off the grid (`level=2.6` for whole levels) is rounded to the nearest one.

**`remount`** — the one rule that needs the component's source. nsh runs a component body once, so a prop the component reads in its body (`const size = props.size`) is fixed at mount; a later change does not reach it. For every knob, grep the component for `props.<name>`: read in the body → `{ remount: true }` (a change mounts the subject again); read in JSX or a `computed` → live (the default), which keeps transitions and internal state.

**`render(props, ctx)`**:

- Read `props.x` in JSX expressions (`variant={props.variant}`); never destructure or copy a prop into a body constant.
- Give the component `ctx.testID` (`subject` in the knob view, `subject-<value>` per instance in an example). A compound subject derives: `${ctx.testID}-input`.
- Report callbacks: `ctx.emit('onPress')`, `ctx.emit('onChange', next)`. The name is the prop's; the detail is what it carried.
- State the component needs from its caller (a controlled value, an open flag) lives in signals created in `render`; they live as long as the view.
- A slot or data preset that holds a JSX element is built inside `render`, per mount: an element built at module scope runs its component outside the theme root and throws *No Material theme*.

A controlled prop the caller owns is the common case (`Switch`'s `checked`, a field's `value`, a dialog's `open`): the state lives in the render, an interaction flips it and reports it, and the knob that sets the starting value remounts:

```tsx
render: (props, ctx) => {
  const checked = signal(props.checked)
  return (
    <Switch
      checked={checked()}
      onChange={(next) => {
        checked.set(next)
        ctx.emit('onChange', next)
      }}
      testID={ctx.testID}
    />
  )
}
```

**Sized in percent** — a component whose own width or height is `100%` (a slider, a linear progress bar, a toolbar) takes the room the stage gives it: pass `{ fill: true }` as `definePlayground`'s third argument. It then spans the stage in the knob view, shares an example's line equally with the other values (wrapping once a cell would fall under 160pt) and, under a declared stage height, takes that height when the render root grows into it (`class="flex-1"`; the stage wraps a filled instance in a column, so a root that only stretches on the cross axis keeps its width but not the height).

`{ fill: true, cell: 380 }` raises that 160pt basis for a subject that clips in a 160pt cell; it needs `fill`. Cells wrap at the width `cell` names, and a cell alone on its line shrinks to the line instead of overflowing a narrow embed (a cell without `cell` never shrinks below its 160pt and overflows instead).

## The registry entry

`<entry id>/entry.ts` is pure data (the docs import it; nothing in it may import `nsh`):

```ts
export const entry = {
  id: 'buttons',
  section: 'components', // 'foundations' | 'styles' | 'components'
  group: 'Actions', // the display title of its group
  title: 'Buttons',
  description: 'Buttons prompt most actions in a UI, with an optional leading icon.',
  spec: 'components/buttons', // the m3.material.io path; '' only for catalog-only entries
  note: 'A remark.', // optional
  knobs: ['variant', 'size', 'label'], // REQUIRED with a playground: the declaration's knobs, in order
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: '…',
      source: 'spec',
      knob: 'variant'
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      source: 'catalog',
      knob: 'icon'
    },
    {
      id: 'label',
      title: 'Label',
      source: 'spec',
      knob: 'label',
      values: ['Button', 'A longer label']
    },
  ],
  stage: { height: 480 }, // optional: a component sized by its viewport declares one
  // docsOnly: true,                // optional: the entry has no playground; its page is prose
} satisfies Entry
```

- **`knobs`** must equal `Object.keys(subject.knobs)` of the declaration, in order. `definePlayground` throws otherwise.
- **`examples`**: each sweeps ONE knob (`knob`). Values default to the knob's domain (its choices; off and on; the ends and middle of a range); a `text` knob must name its `values`. `set` holds other knobs (`set: { selected: true }`). An example id is kebab-case and unique inside the entry; `props` is reserved.
- Which knobs get an example: the ones whose values are worth seeing side by side. Buttons has eight for ten knobs (not `label`'s open domain, not `fullWidth`, which a row cannot show).
- `source` is the m3 checklist's: `'spec'` for a row the m3 page lists, `'catalog'` for one it does not.

`definePlayground` refuses an entry whose examples sweep a knob the subject lacks, name values a knob cannot hold, or hold the knob they sweep.

## Addresses, test ids, what a page is told

Every state is a flat set of parameters — `host.params` in a test, the query of the player page (`/play/index.html?app=buttons&view=size&size=lg&scheme=dark`), the launch of `open()`:

| Parameter | Meaning |
|---|---|
| `view` | `props` (the knob view) or an example id |
| `scheme` | `light` or `dark`; without it the platform's |
| `stageHeight` | `auto`: the stage hugs its content and reports its height to the embedding page |
| `menu` | `hidden`: the bar offers no view menu (a page that embeds every view of its own) |
| a knob's name | its value |
| `stageWidth`, `stageSurface`, `outline` | the stage's own knobs |

Reserved: a subject knob may take none of these names.

| Test id | What |
|---|---|
| `bar`, `reload`, `expand` | the app bar, its reload (a new instance of the subject, log cleared), its panel toggle |
| `view-menu`, `view-list`, `view-<id>` | the view menu (where offered), its list, its items (`view-props`) |
| `panel`, `knobs`, `stage-knobs` | the unfolded panel and its two flows |
| `knob-<name>`, `knob-<name>-<option>` | a knob's control, each option of a choice |
| `env-scheme-light`, `env-scheme-dark`, `env-stageWidth-fill`, … | the stage's knobs |
| `stage`, `subject`, `subject-<value>`, `value-<value>`, `example-<id>`, `events` | the stage, the subject, an example's instances and captions (`off`, `on`, `default` for the booleans), row, event strip |

The app posts to its embedding page: `playground.state` (`{ query }`, the parameters that reproduce the state), `playground.event` (`{ name, detail, instance }`, every callback as it happens — the strip shows only the latest) and, with `stageHeight=auto`, `playground.height` (`{ height }`).

## Commands

```sh
nsh dev playgrounds/<id>/App.tsx                  # natively: the bar, the stage, the view menu
nsh check playgrounds/<id>/App.tsx                 # this entry alone (`nsh check playgrounds`: all)
nsh test playgrounds/<id>                          # this entry's tests (`nsh test playgrounds`: all)
echo 'await app.press("id:expand"); console.log(app.texts())' | nsh test playgrounds/<id>/App.tsx
pnpm play:build && pnpm docs:dev                   # the bundles the docs embed, then the site
```

## Tests

A playground's tests cover what the playground itself adds — the wiring of its `render`: the subject takes `ctx.testID`, a press or a change reaches `ctx.emit` (read it back from the strip, or the whole sequence from the `playground.event` posts: open with `host: { handlers: { 'playground.event': null } }` and read `app.host.posts()`), a knob reaches the subject where the tree shows it (a text, an enabled state, a count). Two to four tests, opened with `openPlayground('./App.tsx', { view, …knobs }, { width, height })` from `kit/testing.ts`; the panel is folded until a test presses `id:expand`.

The component's own behaviour is the library's suite (`tests/`). Its prop combinations are driven through this directory: `tests/components/<family>/<family>-playground.test.tsx` opens a playground with `openPlayground` from `tests/playground.ts` and addresses each combination by the parameters above; what a playground cannot hold stays on the library's fixtures (AGENTS.md, "Playground vs component"). So the addresses — knob names, option values, example ids, caption slugs — are read by the library's suite: renaming one breaks `tests/`, and `pnpm test` is the check. Colours, geometry and token resolution are nobody's probe (AGENTS.md: never test the wiring).

## Styles and foundations

An entry there has a specimen for its subject: a text in the chosen type role, a swatch of the chosen colour role, a shape of the chosen construction, a track playing the chosen easing. Its knobs are the style's variables, and an example is the whole scale in a row.

## Layout notes

The control area is the library's own `TopAppBar` over an unfolded panel; the stage hugs its content when embedded and fills the window natively. See `kit/` — each file's header says what it is.
