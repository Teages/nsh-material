/**
 * The site search: a modal `<dialog>` in the browser's top layer over the
 * generated index (`api-gen.mjs`), opened by Cmd/Ctrl+K, by `/` outside a text
 * field, or from the search buttons of the rail and the app bar.
 *
 * A native modal dialog gives the focus trap, the Escape, the backdrop and
 * the inert page behind it without a component: the modal only styles it from
 * the tokens, keeps the keyboard on the input (ArrowUp/ArrowDown move the
 * active option, Enter opens it, the combobox pattern announces it through
 * `aria-activedescendant`) and closes a backdrop click. The index is fetched
 * the first time the dialog opens, so no page pays for it before then.
 *
 * Opening resets the query; closing returns the focus to the control that
 * opened it unless a result was chosen (the page then changes).
 *
 * The dialog stops the keydown events it handles: the layout listens for
 * Escape on the window to close its section flyout, and one Escape should
 * close the one thing that is on top.
 */
import type { SearchResult } from './search'
import { useRouter, withBase } from 'vitepress'
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { SEARCH_ICON } from './icons'
import { searchDocs } from './search'
import { searchShortcut } from './site'

type SearchIndex = NshSearchItem[]

/** The keys that open the search when the focus is not in a text field. */
const SHORTCUT = 'k'
const INLINE_SHORTCUT = '/'

function isTextTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (
    target.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
  )
}

/** What the modal hands the layout through its template ref. */
export interface SearchModalApi {
  open: () => void
  close: () => void
}

export default defineComponent({
  name: 'NshSearchModal',
  setup(_props, { expose }) {
    const router = useRouter()
    const dialog = ref<HTMLDialogElement>()
    const input = ref<HTMLInputElement>()
    const query = ref('')
    const active = ref(0)
    const index = shallowRef<SearchIndex>()
    const unavailable = ref(false)
    const shortcutLabel = ref('Ctrl K')

    const isOpen = () => dialog.value?.open ?? false

    let loading: Promise<SearchIndex> | undefined
    /** The index, fetched once; a failed fetch leaves the search empty, not broken. */
    const ensureIndex = (): Promise<SearchIndex> => (
      loading ??= import('../generated/search-index.json')
        .then(module => module.default as unknown as SearchIndex)
        .catch(() => {
          unavailable.value = true
          return []
        })
    )

    const results = computed(() => (index.value
      ? searchDocs(index.value, query.value)
      : []))

    let opener: HTMLElement | null = null
    const open = () => {
      if (!dialog.value || isOpen())
        return
      opener = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
      query.value = ''
      active.value = 0
      dialog.value.showModal()
      void ensureIndex().then((loaded) => {
        index.value = loaded
      })
      nextTick(() => input.value?.focus())
    }
    const close = () => {
      dialog.value?.close()
    }
    expose({ open, close })

    const goTo = (result: SearchResult) => {
      opener = null
      close()
      router.go(withBase(result.item.link) + (result.heading
        ? `#${result.heading.anchor}`
        : ''))
    }

    const move = (step: number) => {
      if (results.value.length === 0)
        return
      const count = results.value.length
      active.value = (active.value + step + count) % count
    }

    const onInputKeydown = (event: KeyboardEvent) => {
      if (event.isComposing)
        return
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          move(1)
          break
        case 'ArrowUp':
          event.preventDefault()
          move(-1)
          break
        case 'Enter': {
          const result = results.value[active.value]
          if (result) {
            event.preventDefault()
            goTo(result)
          }
          break
        }
        case 'Escape':
          // The dialog closes itself on Escape; the page behind must not act on it too.
          event.stopPropagation()
          break
      }
    }

    const onWindowKeydown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === SHORTCUT && (event.metaKey || event.ctrlKey) && !event.altKey) {
        event.preventDefault()
        if (isOpen())
          close()
        else
          open()
        return
      }
      if (event.key === INLINE_SHORTCUT && !event.metaKey && !event.ctrlKey && !event.altKey && !isTextTarget(event.target)) {
        event.preventDefault()
        open()
      }
    }

    /** A click whose target is the dialog itself landed on the backdrop. */
    const onDialogClick = (event: MouseEvent) => {
      if (event.target === dialog.value)
        close()
    }

    const onDialogClose = () => {
      if (opener && opener.isConnected)
        opener.focus()
      opener = null
    }

    const optionId = (position: number) => `nsh-search-option-${position}`

    // The active option follows the keyboard into the list's visible area.
    watch(active, () => {
      void nextTick(() => {
        dialog.value?.querySelector(`#${optionId(active.value)}`)?.scrollIntoView({ block: 'nearest' })
      })
    })
    watch(results, () => {
      active.value = 0
    })

    if (typeof window !== 'undefined') {
      onMounted(() => {
        shortcutLabel.value = searchShortcut()
        window.addEventListener('keydown', onWindowKeydown)
      })
      onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))
    }

    const status = computed(() => {
      const trimmed = query.value.trim()
      if (!trimmed)
        return ''
      if (unavailable.value)
        return 'Search is unavailable: the index could not be loaded.'
      if (index.value === undefined)
        return 'Searching…'
      const count = results.value.length
      return count === 0
        ? `No results for “${trimmed}”.`
        : `${count} result${count === 1
          ? ''
          : 's'} for “${trimmed}”.`
    })

    return () => (
      <dialog
        ref={dialog}
        class="nsh-search-dialog"
        aria-label="Search documentation"
        onClick={onDialogClick}
        onClose={onDialogClose}
      >
        <div class="nsh-search-dialog__field">
          <span class="nsh-search-dialog__glyph" aria-hidden="true" innerHTML={SEARCH_ICON} />
          <input
            ref={input}
            class="nsh-search-dialog__input mtrl-body-large"
            type="text"
            role="combobox"
            aria-label="Search documentation"
            placeholder="Search the guide, the catalog and every exported symbol"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            aria-autocomplete="list"
            aria-expanded={results.value.length > 0
              ? 'true'
              : 'false'}
            aria-controls={results.value.length > 0
              ? 'nsh-search-results'
              : undefined}
            aria-activedescendant={results.value.length > 0
              ? optionId(active.value)
              : undefined}
            value={query.value}
            onInput={(event) => {
              query.value = (event.target as HTMLInputElement).value
            }}
            onKeydown={onInputKeydown}
          />
          <kbd class="nsh-search-dialog__kbd mtrl-label-small">esc</kbd>
        </div>
        <p class="nsh-search__status mtrl-body-small" role="status" aria-live="polite">{status.value}</p>
        {query.value.trim() === ''
          ? (
              <div class="nsh-search-dialog__hint mtrl-body-medium">
                <p>
                  Type to search. Every page lists the symbols it documents, so a component
                  (<code>SnackbarHost</code>), a token tree (<code>BUTTON_TOKENS</code>) or a helper
                  (<code>createColorScheme</code>) finds its page.
                </p>
                <p class="nsh-search-dialog__keys">
                  <kbd class="nsh-search-dialog__kbd mtrl-label-small">{shortcutLabel.value}</kbd>
                  {' '}or{' '}
                  <kbd class="nsh-search-dialog__kbd mtrl-label-small">/</kbd>
                  {' '}opens this search anywhere.
                </p>
              </div>
            )
          : results.value.length > 0
            ? (
                <ul class="nsh-search-dialog__list" id="nsh-search-results" role="listbox" aria-label="Results">
                  {results.value.map((result, position) => {
                    const { item } = result
                    const badge = item.group
                      ? `${item.section} · ${item.group}`
                      : item.section
                    return (
                      <li
                        key={item.id}
                        id={optionId(position)}
                        class={['nsh-search-result', position === active.value && 'nsh-search-result--active']}
                        role="option"
                        aria-selected={position === active.value
                          ? 'true'
                          : 'false'}
                        onPointermove={() => {
                          if (active.value !== position)
                            active.value = position
                        }}
                        onClick={() => goTo(result)}
                      >
                        <span class="nsh-search-result__heading">
                          <span class="nsh-search-result__title mtrl-title-small">{item.title}</span>
                          <span class="nsh-search-result__badge mtrl-label-small">{badge}</span>
                        </span>
                        {result.symbols.length > 0 && (
                          <span class="nsh-search-result__symbols">
                            {result.symbols.slice(0, 3).map(symbol => (
                              <code class="nsh-search-result__symbol mtrl-label-medium" key={symbol}>{symbol}</code>
                            ))}
                            {result.symbols.length > 3 && (
                              <span class="nsh-search-result__more mtrl-label-medium">+{result.symbols.length - 3}</span>
                            )}
                          </span>
                        )}
                        <span class="nsh-search-result__snippet mtrl-body-small">
                          {result.heading
                            ? (
                                <>
                                  <span class="nsh-search-result__section" aria-hidden="true">§ </span>
                                  {result.heading.text}
                                </>
                              )
                            : item.description}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )
            : null}
        <footer class="nsh-search-dialog__footer mtrl-label-small">
          <span><kbd class="nsh-search-dialog__kbd">↑</kbd><kbd class="nsh-search-dialog__kbd">↓</kbd> to navigate</span>
          <span><kbd class="nsh-search-dialog__kbd">↵</kbd> to open</span>
          <span><kbd class="nsh-search-dialog__kbd">esc</kbd> to close</span>
        </footer>
      </dialog>
    )
  },
})
