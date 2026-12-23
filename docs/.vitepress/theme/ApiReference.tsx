/**
 * The API reference of one page: what `api-gen.mjs` extracted from
 * `src/index.ts` for the page (`catalog-api-map.mjs` names the exports), read
 * from `generated/api.json` when the component mounts — the JSON is a large
 * document only catalog pages need, so no page loads it before one shows.
 *
 * The section is the page's last: an import bar (the runtime exports and the
 * types they need, with a copy button), then a member table per component
 * (its first parameter's type: name, type, default, JSDoc; required props
 * marked) or per supporting type, a signature per helper or constant, and,
 * where the page documents token trees, one collapsible list per tree of the
 * paths an override can name. Every heading gets an id reserved against the
 * page's own (`reserved`), so the outline and hash anchors reach them.
 *
 * A page without an entry, or whose entry documents nothing, renders nothing.
 * Guide pages embed it the same way: `<ApiReference entryId="/guide/theming" />`.
 */
import type { PropType, VNode } from 'vue'
import { withBase } from 'vitepress'
import { defineComponent, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { uniqueHeadingId } from './site'

/** Where the guide explains overriding a component's token tree. */
const THEMING_LINK = '/guide/theming#component-tokens'

let loading: Promise<NshApiDocument | undefined> | undefined
/** The reference document, fetched once for the session; a failed fetch leaves the references empty. */
function loadApi(): Promise<NshApiDocument | undefined> {
  return loading ??= import('../generated/api.json')
    .then(module => module.default as unknown as NshApiDocument)
    .catch(() => undefined)
}

/** The two statements a page's imports make: the values, and the types they need. */
function importStatements(entry: NshApiEntry): string[] {
  const statements: string[] = []
  if (entry.imports.length > 0)
    statements.push(`import { ${entry.imports.join(', ')} } from 'nsh-material'`)
  if (entry.typeImports.length > 0)
    statements.push(`import type { ${entry.typeImports.join(', ')} } from 'nsh-material'`)
  return statements
}

/** The heading ids of the section, reserved against the page's own. */
function headingIds(entry: NshApiEntry, reserved: string[]): { api: string, tokens: string, members: Map<string, string> } {
  const used = new Set(reserved)
  const api = uniqueHeadingId('api-reference', used)
  const members = new Map<string, string>()
  for (const item of entry.components)
    members.set(item.name, uniqueHeadingId(item.name.toLowerCase(), used))
  const tokens = entry.tokens.length > 0
    ? uniqueHeadingId('component-tokens', used)
    : ''
  return { api, tokens, members }
}

/** Prose as the JSDoc writes it: its `code` spans become inline code. */
function inlineCode(text: string): (string | VNode)[] {
  return text.split(/(`[^`]+`)/g).filter(Boolean).map((part) => {
    const code = /^`([^`]+)`$/.exec(part)
    return code
      ? <code key={part}>{code[1]}</code>
      : part
  })
}

interface KeyNode {
  label: string
  children: KeyNode[]
}

/**
 * The key paths of a token tree as a tree: each path's segments nested, so
 * `{filled,tonal}.container.color` reads as three short lines and a
 * five-variant set shows its shared prefix once.
 */
function keyTree(keys: string[]): KeyNode[] {
  const root: KeyNode = { label: '', children: [] }
  for (const key of keys) {
    let node = root
    for (const label of key.split('.')) {
      let child = node.children.find(candidate => candidate.label === label)
      if (!child) {
        child = { label, children: [] }
        node.children.push(child)
      }
      node = child
    }
  }
  return root.children
}

/** The tree as nested lists: a branch is a line, its children indented under it. */
function renderKeys(nodes: KeyNode[]): VNode {
  return (
    <ul class="api-token__keys">
      {nodes.map(node => (
        <li key={node.label} class={['api-token__key', node.children.length > 0 && 'api-token__key--branch']}>
          <code>{node.label}</code>
          {node.children.length > 0 && renderKeys(node.children)}
        </li>
      ))}
    </ul>
  )
}

export default defineComponent({
  name: 'NshApiReference',
  props: {
    /** The catalog entry id, or the page path of a guide page. */
    entryId: { type: String, required: true },
    /** The heading ids the page already reserved (its markdown and its own sections). */
    reserved: {
      type: Array as PropType<string[]>,
      default: () => [],
    },
  },
  setup(props) {
    const api = shallowRef<NshApiDocument>()
    const copied = ref(false)
    let copiedTimer: ReturnType<typeof setTimeout> | null = null

    onMounted(() => {
      void loadApi().then((loaded) => {
        api.value = loaded
      })
    })
    onBeforeUnmount(() => {
      if (copiedTimer !== null)
        clearTimeout(copiedTimer)
    })

    const entry = () => api.value?.entries[props.entryId]
    const copyable = () => {
      const current = entry()
      return current
        ? importStatements(current).join('\n')
        : ''
    }

    const copy = async () => {
      try {
        await navigator.clipboard.writeText(copyable())
        copied.value = true
        if (copiedTimer !== null)
          clearTimeout(copiedTimer)
        copiedTimer = setTimeout(() => {
          copied.value = false
        }, 2000)
      }
      catch {
        // Without the Clipboard API the snippet stays selectable.
      }
    }

    return () => {
      const current = entry()
      if (!current || (current.components.length === 0 && current.tokens.length === 0 && current.imports.length === 0))
        return null
      const ids = headingIds(current, props.reserved)
      const statements = importStatements(current)
      return (
        <section class="api-reference" aria-labelledby={ids.api}>
          <h2 id={ids.api}>API Reference</h2>
          {statements.length > 0 && (
            <div class="api-import">
              <code class="api-import__code">
                {statements.map((statement, index) => (
                  <span class="api-import__line" key={statement}>{statement}{index < statements.length - 1
                    ? '\n'
                    : ''}
                  </span>
                ))}
              </code>
              <button
                class="api-import__copy mtrl-label-small"
                type="button"
                onClick={copy}
                aria-label={copied.value ? 'Copied' : 'Copy import statement'}
                data-copied={copied.value ? '' : undefined}
              >
                {copied.value ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
          {current.components.map(item => (
            <article class={['api-member', `api-member--${item.kind}`]} key={item.name}>
              <h3 id={ids.members.get(item.name)}>{item.name}</h3>
              {item.signature && (
                <pre class="api-signature">
                  <code>{item.signature}</code>
                </pre>
              )}
              {item.description && <p class="api-member__doc">{inlineCode(item.description)}</p>}
              {item.inherited && item.inherited.length > 0 && (
                <p class="api-member__inherited">
                  Also accepts the members of {item.inherited.map((name, index) => (
                    <>
                      {index > 0 && (index === item.inherited!.length - 1
                        ? ' and '
                        : ', ')}
                      <code key={name}>{name}</code>
                    </>
                  ))}.
                </p>
              )}
              {item.props.length > 0 && (
                <div class="api-table-wrap">
                  <table class="api-table">
                    <thead>
                      <tr>
                        <th scope="col">{item.kind === 'component'
                          ? 'Prop'
                          : 'Member'}
                        </th>
                        <th scope="col">Type</th>
                        <th scope="col">Default</th>
                        <th scope="col">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.props.map(prop => (
                        <tr key={prop.name}>
                          <td class="api-table__name">
                            <code>{prop.name}</code>
                            {prop.required && <span class="api-required mtrl-label-small">required</span>}
                          </td>
                          <td class="api-table__type">
                            <code>{prop.type}</code>
                          </td>
                          <td class="api-table__default">
                            {prop.defaultValue
                              ? <code>{prop.defaultValue}</code>
                              : <span class="api-table__none" aria-hidden="true">—</span>}
                          </td>
                          <td class="api-table__description">{prop.description && inlineCode(prop.description)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          ))}
          {current.tokens.length > 0 && (
            <>
              <h3 id={ids.tokens}>Component Tokens</h3>
              <p class="api-tokens__note">
                The <code>md.comp.*</code> tree each set publishes, as the paths an override names;
                siblings of one shape are grouped. See{' '}
                <a href={withBase(THEMING_LINK)}>Theming &amp; Tokens</a> for overriding them.
              </p>
              {current.tokens.map((token: NshApiToken) => (
                <details class="api-token" key={token.name}>
                  <summary>
                    <code>{token.name}</code>
                    <span class="api-token__count mtrl-label-small">{token.keys.length} paths</span>
                  </summary>
                  {token.description && <p class="api-token__doc">{inlineCode(token.description)}</p>}
                  {renderKeys(keyTree(token.keys))}
                </details>
              ))}
            </>
          )}
        </section>
      )
    }
  },
})
