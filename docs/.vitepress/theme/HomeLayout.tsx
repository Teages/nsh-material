/**
 * The home page: the frontmatter's hero and features. The hero's actions are
 * MButtons in the variant the action's theme names. A feature's details are a
 * paragraph, while MCard's subhead is a one-line header subtitle that would
 * cut them off, so a feature tile is a semantic card styled from the tokens.
 */
import type { DefaultTheme } from 'vitepress'
import { MButton } from 'material/vue'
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
function variantOf(actionTheme?: string): 'filled' | 'tonal' | 'text' {
  if (actionTheme === 'brand')
    return 'filled'
  if (actionTheme === 'alt')
    return 'tonal'
  return 'text'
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
        <section class="nsh-hero">
          {hero.value.name
            ? <h1 class="nsh-hero__name mtrl-display-small">{hero.value.name}</h1>
            : null}
          {hero.value.text
            ? <p class="nsh-hero__text mtrl-headline-small">{hero.value.text}</p>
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
        </section>
        {features.value.length > 0
          ? (
              <section class="nsh-features">
                {features.value.map(feature => (
                  <article class="nsh-feature" key={feature.title}>
                    <h2 class="nsh-feature__title mtrl-title-large">{feature.title}</h2>
                    {feature.details
                      ? <p class="nsh-feature__details mtrl-body-medium">{feature.details}</p>
                      : null}
                  </article>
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
