# playgrounds/

One interactive playground per catalog entry — used by humans (`nsh dev`), embedded by the docs site (`docs/`), and driven by prop-combination tests (`tests/playground.ts`).

```text
playgrounds/
├── nsh.json  nsh.lock  tsconfig.json   # single nsh app manifest shared by all entries
├── App.tsx                             # root launcher listing every playground
├── kit/                                # stage, knob controls, event strip, launch params
├── registry/                           # catalog ordering (group-*.ts -> index.ts)
└── <id>/                               # self-contained entry (never imports sibling entries)
    ├── entry.ts                        # pure data: metadata, knob list, examples (import type only)
    ├── playground.tsx                  # definePlayground(entry, { knobs, render }, stageOpts?)
    ├── App.tsx                         # mountPlayground(playground)
    ├── <id>.test.tsx                   # 2–4 wiring tests (ctx.testID, ctx.emit, knob -> subject)
    ├── page.md                         # optional docs prose
    └── tsconfig.json                   # enables standalone `nsh check`
```

## Adding an Entry

1. **Declare pure metadata in `<id>/entry.ts`** (docs import this in Node, so use `import type { Entry } from '../registry/model'` only):
   - `id`, `section`, `group`, `title`, `description`, `spec`
   - `knobs`: prop names exposed in the knob view (`view=props`)
   - `examples`: each `{ id, title, knob, ... }` renders one instance per value of a single knob side by side
2. **Wire the subject in `<id>/playground.tsx`**:

<!-- eslint-skip -->

```tsx
import { signal } from 'nsh'
import { Switch } from 'nsh-material'
import { definePlayground, toggle } from '../kit'
import { entry } from './entry'

export const playground = definePlayground(entry, {
  knobs: {
    checked: toggle(false, { remount: true }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const checked = signal(props.checked)
    return (
      <Switch
        checked={checked()}
        disabled={props.disabled}
        onChange={(next) => {
          checked.set(next)
          ctx.emit('onChange', next)
        }}
        testID={ctx.testID}
      />
    )
  },
})
```

3. **Mount & register**: add `<id>/App.tsx` calling `mountPlayground(playground)`, add `<id>/<id>.test.tsx`, and register `entry` in `playgrounds/registry/group-*.ts`.

## Knobs, Stage, and Params

- **Knob builders (`kit/spec.ts`)**: `choice(options, initial, opts?)`, `toggle(initial, opts?)`, `optionalToggle(initial?, opts?)`, `text(initial, opts?)`, `number(initial, { min, max, step }, opts?)`.
- **`{ remount: true }`**: required whenever a prop is read once at mount (in a component body or to seed a `signal(props.x)` inside `render`); otherwise keep it live so transitions and internal state persist.
- **`ctx.testID` & `ctx.emit`**: pass `ctx.testID` to the subject (`subject` in knob view, `subject-<value>` in examples) and forward callbacks via `ctx.emit('onPress')` / `ctx.emit('onChange', next)`.
- **Full-width / percent-sized subjects**: pass `{ fill: true }` (or `{ fill: true, cell: 380 }` to raise the 160pt example cell floor) as the third argument to `definePlayground`. Under a declared `stage.height` the subject also takes the stage's height; an example row's cells always share the tallest cell's height, so each subject is centred in the room above its caption and every caption in the row sits on one baseline. An optional `stage: props => ({ height, minHeight, padBottom })` callback sizes the stage per knob combination or across an example's values instead of the entry's static `stage`.
- **Launch parameters**: flat key-value params (`view`, `scheme`, knob names, stage options). Unknown params throw in `kit/launch.ts` so renamed knobs fail loudly.

## Commands

```sh
nsh dev playgrounds/<id>/App.tsx    # run one playground
nsh test playgrounds/<id>           # run one playground's wiring test
pnpm -C playgrounds test            # run all playground suites
```
