/**
 * The home page: driven strictly by `docs/index.md` frontmatter. The hero uses
 * a surface-container panel with display typography and Material `MButton`
 * actions; the features grid uses Material `MCard` (filled variant, restyled
 * via `::part()` to surface-container + extra-large corner radius) with the
 * description in the default content slot so multi-line prose never clips.
 */
import type { DefaultTheme } from 'vitepress'
import { MButton, MCard } from 'material/vue'
import { Content, useData, useRouter, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'

interface HeroAction {
  theme?: string
  text: string
  link: string
}

interface Feature {
  title: string
  details?: string
}

/** The M3 button emphasis an action's `theme` asks for. */
function variantOf(actionTheme?: string): 'filled' | 'tonal' | 'outlined' {
  if (actionTheme === 'brand')
    return 'filled'
  if (actionTheme === 'alt')
    return 'tonal'
  return 'outlined'
}

export default defineComponent({
  name: 'NshHome',
  setup() {
    const { frontmatter } = useData<DefaultTheme.Config>()
    const router = useRouter()
    const hero = computed(() => (frontmatter.value.hero ?? {}) as {
      name?: string
      text?: string
      tagline?: string
      actions?: HeroAction[]
    })
    const actions = computed(() => hero.value.actions ?? [])
    const features = computed(() => (frontmatter.value.features ?? []) as Feature[])

    return () => (
      <main id="main" class="nsh-home">
        <header class="nsh-hero">
          <div class="nsh-hero__content">
            {hero.value.name
              ? <h1 class="nsh-hero__name">{hero.value.name}</h1>
              : null}
            {hero.value.text
              ? <p class="nsh-hero__text">{hero.value.text}</p>
              : null}
            {hero.value.tagline
              ? <p class="nsh-hero__tagline mtrl-body-large">{hero.value.tagline}</p>
              : null}
            {actions.value.length > 0
              ? (
                  <div class="nsh-hero__actions">
                    {actions.value.map(action => (
                      <MButton
                        key={action.link}
                        variant={variantOf(action.theme)}
                        size="m"
                        onClick={() => {
                          router.go(withBase(action.link))
                        }}
                      >
                        {action.text}
                      </MButton>
                    ))}
                  </div>
                )
              : null}
          </div>
        </header>
        {features.value.length > 0
          ? (
              <section class="nsh-features" aria-label="Highlights">
                {features.value.map(feature => (
                  <MCard
                    key={feature.title}
                    class="nsh-feature-card"
                    variant="filled"
                    fullWidth
                    headline={feature.title}
                  >
                    {feature.details
                      ? <p class="nsh-feature-card__details mtrl-body-medium">{feature.details}</p>
                      : null}
                  </MCard>
                ))}
              </section>
            )
          : null}
        <div class="nsh-home__content">
          <Content />
        </div>
      </main>
    )
  },
})
