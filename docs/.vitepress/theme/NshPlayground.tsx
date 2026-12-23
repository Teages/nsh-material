import type { VitePressData } from 'vitepress'
import { useData, withBase } from 'vitepress'
// A playground embedded in a page: the player page in an iframe, opened on the
// state the attributes name. The frame follows the site's appearance and takes
// the height the playground measures. The page embeds every view of its own,
// so the bar's view menu is left out (`menu=hidden`).
//
// Under the frame, a bar (never in a bare preview) links the standalone player
// — which keeps the view menu — and the playground's source.
//
//   <NshPlayground app="buttons" />                 the knob view
//   <NshPlayground app="buttons" view="size" />     one example
//   <NshPlayground app="buttons" bare />            the subject alone, no bar
import { defineComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CODE_ICON, OPEN_IN_NEW_ICON } from './icons'

/** What a frame shows before the playground reports its height, and the least it takes. */
const FIRST_HEIGHT = 160
const MIN_HEIGHT = 80

export default defineComponent({
  name: 'NshPlayground',
  props: {
    /** The playground: its registry entry id. */
    app: { type: String, required: true },
    /** The view that opens: the knob view's `props` or an example's id. */
    view: { type: String, default: undefined },
    /** The frame's height in pixels; without it the frame is sized to what the playground measures. */
    height: { type: Number, default: undefined },
    /** A preview: the playground without its bar and controls (`bare=1`). */
    bare: { type: Boolean, default: false },
  },
  setup(props) {
    const { isDark } = useData() as VitePressData & { isDark: { value: boolean } }
    const theme = () => (isDark.value ? 'dark' : 'light')
    const query = new URLSearchParams()
    query.set('app', props.app)
    if (props.view)
      query.set('view', props.view)
    query.set('menu', 'hidden')
    if (props.bare)
      query.set('bare', '1')
    if (props.height === undefined)
      query.set('stageHeight', 'auto')

    const measured = ref<number>()
    const frame = ref<HTMLIFrameElement>()
    // Only this frame's own reports: a page holds many.
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.value?.contentWindow)
        return
      const message = event.data
      if (message?.source === 'nsh-playground' && message.name === 'playground.height') {
        const height = Number(message.data?.height)
        if (Number.isFinite(height))
          measured.value = Math.max(MIN_HEIGHT, Math.ceil(height))
      }
    }
    // Set on mount: the server does not know the reader's appearance.
    const src = ref<string>()
    const standalone = ref<string>()
    onMounted(() => {
      window.addEventListener('message', onMessage)
      query.set('scheme', theme())
      src.value = `${withBase('/play/index.html')}?${query}`
      const standaloneQuery = new URLSearchParams()
      standaloneQuery.set('app', props.app)
      if (props.view)
        standaloneQuery.set('view', props.view)
      standaloneQuery.set('scheme', theme())
      standalone.value = `${withBase('/play/index.html')}?${standaloneQuery}`
    })
    onBeforeUnmount(() => window.removeEventListener('message', onMessage))
    watch(isDark, () => frame.value?.contentWindow?.postMessage({
      theme: theme(),
    }, '*'))
    return () => (
      <div class="nsh-playground">
        <div class="nsh-playground__frame" style={{ height: `${props.height ?? measured.value ?? FIRST_HEIGHT}px` }}>
          {src.value && <iframe ref={frame} src={src.value} title={`${props.app} ${props.bare ? 'preview' : 'playground'}`} loading="lazy" />}
        </div>
        {!props.bare && standalone.value && (
          <div class="nsh-playground__bar">
            <a class="nsh-playground__link mtrl-label-medium" href={standalone.value} target="_blank" rel="noreferrer">
              <span class="nsh-playground__icon" aria-hidden="true" innerHTML={OPEN_IN_NEW_ICON} />Open standalone
            </a>
            <a class="nsh-playground__link mtrl-label-medium" href={`https://github.com/Teages/nsh-material/blob/main/playgrounds/${props.app}/playground.tsx`} target="_blank" rel="noreferrer">
              <span class="nsh-playground__icon" aria-hidden="true" innerHTML={CODE_ICON} />Playground source
            </a>
          </div>
        )}
      </div>
    )
  },
})
