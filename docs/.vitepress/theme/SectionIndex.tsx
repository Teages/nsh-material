import type { SectionId } from '../../../playgrounds/registry'
import { withBase } from 'vitepress'
// A section's index: one list per group, each entry linking to its page.
import { defineComponent } from 'vue'
import { groupsOf } from '../../../playgrounds/registry'

export default defineComponent({
  name: 'SectionIndex',
  props: {
    section: { type: String, required: true },
  },
  setup(props) {
    return () => (
      <div class="catalog-index">
        {groupsOf(props.section as SectionId).map(group => (
          <section key={group.id}>
            <h2>{group.title}</h2>
            <ul>
              {group.entries.map(entry => (
                <li key={entry.id}>
                  <a href={withBase(`/${props.section}/${entry.id}`)}>{entry.title}</a>
                  <p>{entry.description}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    )
  },
})
