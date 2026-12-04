/**
 * The 404 page: the code, the configured message and the way home. VitePress
 * renders it when `useData().page.isNotFound` is set.
 */
import type { DefaultTheme } from 'vitepress'
import { useData, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'

export default defineComponent({
  name: 'NshNotFound',
  setup() {
    const { theme } = useData<DefaultTheme.Config>()
    const options = computed(() => theme.value.notFound ?? {})

    return () => (
      <main id="main" class="nsh-not-found">
        <p class="nsh-not-found__code mtrl-display-large">404</p>
        <h1 class="nsh-not-found__title mtrl-headline-medium">{options.value.title ?? 'PAGE NOT FOUND'}</h1>
        <p class="nsh-not-found__quote mtrl-body-large">
          {options.value.quote ?? 'But if you don\'t change your direction, and if you keep looking, you may end up where you are heading.'}
        </p>
        <a
          class="nsh-not-found__link mtrl-label-large"
          href={withBase(options.value.link ?? '/')}
          aria-label={options.value.linkLabel ?? 'go to home'}
        >
          {options.value.linkText ?? 'Take me home'}
        </a>
      </main>
    )
  },
})
