<script setup lang="ts">
// The owner's reference: every part of a full invitation, one tab each, with what the couple needs to send,
// the step that sets it, and the part itself on the sample invitation (the phone skips the envelope and
// scrolls to it; the sample is on this site, so its page is reachable)
definePageMeta({ layout: 'admin', middleware: 'admin' })
const { t } = useI18n()
const localePath = useLocalePath()

// target: where the part sits on the invitation ('' = top of the page, null = leave the envelope closed)
const ELEMENTS = [
  { key: 'envelope', icon: 'envelope', step: 'share', target: null },
  { key: 'cover', icon: 'rings', step: 'couple', target: '' },
  { key: 'countdown', icon: 'hourglass', step: 'couple', target: '.countdown' },
  { key: 'location', icon: 'pin', step: 'couple', target: '#location' },
  { key: 'schedule', icon: 'calendar', step: 'schedule', target: '#schedule' },
  { key: 'words', icon: 'heart', step: 'words', target: '.story' },
  { key: 'gallery', icon: 'camera', step: 'photos', target: '#gallery' },
  { key: 'rsvp', icon: 'guests', step: 'replies', target: '#rsvp' },
  { key: 'gift', icon: 'gift', step: 'replies', target: '#gift' },
  { key: 'music', icon: 'music', step: 'words', target: '' },
  { key: 'design', icon: 'dress', step: 'look', target: '' },
] as const
const current = ref(0)
const el = computed(() => ELEMENTS[current.value]!)
const stepOf = (key: string) => ADMIN_STEPS.findIndex(s => s.key === key) + 1
const stepN = computed(() => stepOf(el.value.step))
const view = ref<'grid' | 'detail'>('grid')
function openDetail(i: number) {
  current.value = i
  view.value = 'detail'
  // The phone loads afresh, so it covers the envelope again until the part is in view
  loading.value = true
  scrollTo({ top: 0 })
}

// Everything each part can be or hold, from the same lists the invitation and the admin use
type Option = { text: string, icon?: EventIcon, font?: string, lang?: string, swatch?: string[] }
const { locale } = useI18n()
const o = (key: string, params?: Record<string, unknown>) => t(`admin.elements.opts.${key}`, params ?? {})
const words = (...keys: string[]): Option[] => keys.map(k => ({ text: k.includes('.') ? t(k) : o(k) }))
const styles = (): Option[] => INVITE_STYLES.map(s => ({ text: t(`home.styles.${s.key}.title`), swatch: [s.dot] }))
const MOTIFS = ['lotus', 'kbach', 'none'] as const
const COLOR_SLOTS = ['background', 'accent', 'secondary', 'tertiary', 'text'] as const
const options = computed<Record<typeof ELEMENTS[number]['key'], { label: string, values: Option[] }[]>>(() => {
  const loc = locale.value as Locale
  return {
    envelope: [
      { label: o('opening'), values: styles() },
      { label: t('admin.settings.motif'), values: MOTIFS.map(m => ({ text: t(`admin.settings.motifs.${m}`) })) },
      { label: o('titles'), values: GUEST_TITLES.map(k => ({ text: k ? guestNameFromLink(`${k}SokDara`, loc).replace(/\s*Sok Dara$/, '') : t('home.linksNoTitle') })) },
      { label: o('with'), values: (['none', 'wife', 'husband', 'name'] as const).map(k => ({ text: t(`home.linksSpouses.${k}`) })) },
      { label: o('languages'), values: [{ text: 'English' }, { text: 'ខ្មែរ', lang: 'km' }] },
    ],
    cover: [
      { label: o('layout'), values: styles() },
      { label: o('shows'), values: words('admin.settings.couple', 'parents', 'admin.settings.monogram', 'admin.settings.dateLabel', 'admin.gallery.isCover', 'admin.settings.photos', 'admin.settings.message') },
    ],
    countdown: [{ label: o('shows'), values: words('units', 'calendarAll', 'timezone') }],
    location: [{ label: o('shows'), values: words('admin.location.venue', 'admin.location.address', 'admin.location.mapUrl', 'directions') }],
    schedule: [
      { label: o('icons'), values: EVENT_ICONS.map(i => ({ text: i, icon: i })) },
      { label: o('perEvent'), values: words('admin.events.titleField', 'admin.events.description', 'admin.events.venue', 'admin.events.address', 'admin.events.start', 'admin.events.end', 'admin.events.mapUrl', 'admin.events.imageUrl', 'admin.events.icon') },
      { label: o('shows'), values: words('admin.settings.dressCode', 'admin.settings.instructions') },
    ],
    words: [
      { label: o('texts'), values: words('admin.settings.message', 'admin.settings.story', 'admin.settings.thanks', 'admin.settings.apology') },
      { label: o('order'), values: words('anyOrder') },
      { label: o('languages'), values: [{ text: 'English' }, { text: 'ខ្មែរ', lang: 'km' }] },
    ],
    gallery: [
      { label: o('howMany'), values: words('anyNumber') },
      { label: o('perPhoto'), values: words('admin.gallery.caption', 'admin.gallery.alt', 'admin.gallery.visible', 'admin.gallery.hidden', 'admin.gallery.cover', 'order') },
    ],
    rsvp: [
      { label: o('answers'), values: [...words('rsvp.yes', 'rsvp.no'), { text: o('people', { n: MAX_GUESTS }) }, ...words('rsvp.message', 'rsvp.phone')] },
      { label: o('settings'), values: words('admin.invitations.deadline', 'admin.settings.rsvpForm') },
      { label: o('alerts'), values: words('alertCouple', 'alertOwner') },
    ],
    gift: [
      { label: o('howMany'), values: words('anyNumber') },
      { label: o('perCode'), values: words('qr', 'admin.settings.giftName', 'admin.settings.giftBank') },
    ],
    music: [
      { label: o('source'), values: words('upload', 'link') },
      { label: o('playback'), values: words('playOpen', 'pause') },
    ],
    design: [
      { label: t('admin.settings.style'), values: styles() },
      { label: o('palettes'), values: INVITE_STYLES.map(s => ({ text: t(`home.styles.${s.key}.title`), swatch: COLOR_SLOTS.map(c => STYLE_THEMES[s.key][c]) })) },
      { label: o('slots'), values: [...COLOR_SLOTS.map(c => ({ text: t(`admin.settings.${c}`) })), { text: o('custom') }] },
      { label: t('admin.settings.headingFont'), values: words('admin.settings.fonts.serif', 'admin.settings.fonts.sans') },
      { label: t('admin.settings.fontEn'), values: ['Cormorant Garamond', ...FONTS_EN].map(f => ({ text: f, font: f })) },
      { label: t('admin.settings.fontKm'), values: ['Noto Serif Khmer', ...FONTS_KM].map(f => ({ text: `${f} · សួស្តី`, font: f, lang: 'km' })) },
      { label: t('admin.settings.motif'), values: MOTIFS.map(m => ({ text: t(`admin.settings.motifs.${m}`) })) },
    ],
  }
})
// So each font option shows in its own face
useHead({ link: [{ rel: 'stylesheet', href: fontsHref(['Cormorant Garamond', 'Noto Serif Khmer', ...FONTS_EN, ...FONTS_KM]) }] })

// Arrow keys, Home and End move between tabs, as tab lists do
const tabEls = ref<HTMLButtonElement[]>([])
function onKey(e: KeyboardEvent) {
  const last = ELEMENTS.length - 1
  const to = { ArrowRight: current.value + 1, ArrowLeft: current.value - 1, Home: 0, End: last }[e.key]
  if (to === undefined) return
  e.preventDefault()
  current.value = (to + ELEMENTS.length) % ELEMENTS.length
  tabEls.value[current.value]?.focus()
}

// A fresh load per element, so the envelope starts closed again
const sample = INVITE_STYLES[0]
// A part's designs: the style's own ('') first, then any of its own (ELEMENT_VARIANTS), slid through on its card
type ElementKey = typeof ELEMENTS[number]['key']
const designs = (key: ElementKey): string[] => ['', ...((ELEMENT_VARIANTS as Partial<Record<ElementKey, readonly string[]>>)[key] ?? [])]
const slide = ref<Partial<Record<ElementKey, number>>>({})
const designOf = (key: ElementKey) => designs(key)[slide.value[key] ?? 0]!
function step(key: ElementKey, by: number) {
  const n = designs(key).length
  slide.value = { ...slide.value, [key]: ((slide.value[key] ?? 0) + by + n) % n }
}
const srcOf = (key: ElementKey, design = '') => `${localePath(`/demo-${sample.key}`)}/?part=${key}${design ? `&${key}=${design}` : ''}`
const src = computed(() => srcOf(el.value.key, designOf(el.value.key)))
const loading = ref(false)
// Parts the sample has none of (no map or gift codes filled in): said beside the phone
const missing = ref(new Set<string>())
watch(src, () => (loading.value = true))

// Skips the sample's envelope and scrolls it to the part, then calls done; the previews stay hidden until then,
// so the envelope is never seen opening
const timers = new Set<ReturnType<typeof setTimeout>>()
const later = (fn: () => void, ms: number) => { const id = setTimeout(() => { timers.delete(id); fn() }, ms); timers.add(id) }
function showPart(frame: HTMLIFrameElement | undefined, e: typeof ELEMENTS[number], done: () => void) {
  const doc = frame?.contentDocument
  if (!doc) return done()
  // The dev-only Admin shortcut isn't part of the invitation
  doc.head.insertAdjacentHTML('beforeend', '<style>.dev-admin { display: none !important }</style>')
  if (e.target === null) return done()
  // After the page has come to life, so its Skip button works
  later(() => {
    ;(doc.querySelector('.skip') as HTMLElement | null)?.click()
    later(() => {
      const part = e.target ? doc.querySelector(e.target) : doc.body
      // The phone's own page only: scrollIntoView would scroll this page too
      const win = doc.defaultView
      if (part && win) win.scrollTo({ top: part.getBoundingClientRect().top + win.scrollY, behavior: 'instant' })
      if (!part) missing.value = new Set(missing.value).add(e.key)
      done()
    }, 400)
  }, 800)
}
const phone = ref<{ frame?: HTMLIFrameElement }>()
// The shimmer stays on until the part is in view
function onLoad() {
  showPart(phone.value?.frame, el.value, () => (loading.value = false))
}
// The grid's previews, by element, and those ready to be seen
const cardFrames: Record<string, HTMLIFrameElement | undefined> = {}
const shown = ref(new Set<string>())
// Keyed by part and design ("envelope:wax")
const onCardLoad = (e: typeof ELEMENTS[number], id: string) => showPart(cardFrames[id], e, () => (shown.value = new Set(shown.value).add(id)))
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div class="admin-page">
    <header class="page-head">
      <div>
        <h1>{{ t('admin.elements.title') }}</h1>
        <p class="muted">{{ t('admin.elements.hint') }}</p>
      </div>
    </header>

    <!-- Every part at once; each card's Preview opens it on its own, with the phone -->
    <ul v-if="view === 'grid'" class="grid">
      <li v-for="(e, i) in ELEMENTS" :key="e.key" class="panel card">
        <header class="card-head">
          <span class="el-icon" aria-hidden="true"><WeddingIcon :name="e.icon" /></span>
          <div>
            <h2>{{ t(`admin.elements.items.${e.key}.title`) }}</h2>
            <p class="card-step">{{ t('admin.elements.setIn', { n: stepOf(e.step), step: t(`admin.steps.${e.step}.title`) }) }}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="openDetail(i)">{{ t('admin.elements.preview') }}</button>
        </header>
        <!-- The part itself, live from the sample at phone width, shrunk to the card; one slide per design.
             Each loads as it comes into view. -->
        <div class="slider">
          <div class="track" :style="{ translate: `${-(slide[e.key] ?? 0) * 100}% 0` }">
            <div
              v-for="v in designs(e.key)" :key="v" class="shot"
              :class="{ empty: missing.has(e.key), shown: shown.has(`${e.key}:${v}`) }" inert
            >
              <iframe
                :ref="(f: any) => (cardFrames[`${e.key}:${v}`] = f)" :src="srcOf(e.key, v)" :title="t(`admin.elements.items.${e.key}.title`)"
                loading="lazy" @load="onCardLoad(e, `${e.key}:${v}`)"
              />
              <p v-if="shown.has(`${e.key}:${v}`) && missing.has(e.key)" class="mini-note">{{ t('admin.elements.notInSample') }}</p>
            </div>
          </div>
        </div>
        <div v-if="designs(e.key).length > 1" class="slide-bar">
          <button type="button" class="slide-btn" :aria-label="t('admin.elements.prev')" @click="step(e.key, -1)"><WeddingIcon name="left" /></button>
          <p aria-live="polite">
            <strong>{{ t(`admin.elements.variants.${e.key}.${designOf(e.key) || 'own'}.title`) }}</strong>
            <span class="muted tabular">{{ t('admin.elements.slide', { n: (slide[e.key] ?? 0) + 1, total: designs(e.key).length }) }}</span>
          </p>
          <button type="button" class="slide-btn" :aria-label="t('admin.elements.next')" @click="step(e.key, 1)"><WeddingIcon name="right" /></button>
        </div>
        <p class="card-text">{{ t(`admin.elements.items.${e.key}.text`) }}</p>
        <AdminElementOptions :groups="options[e.key]" />
      </li>
    </ul>

    <template v-else>
    <button type="button" class="btn btn-ghost btn-sm back" @click="view = 'grid'"><WeddingIcon name="left" /> {{ t('admin.elements.all') }}</button>
    <div class="tabs" role="tablist" :aria-label="t('admin.elements.title')" @keydown="onKey">
      <button
        v-for="(e, i) in ELEMENTS" :id="`el-tab-${e.key}`" :key="e.key" ref="tabEls" type="button" role="tab" class="tab"
        :aria-selected="current === i" :aria-controls="`el-panel`" :tabindex="current === i ? 0 : -1" @click="current = i"
      >
        <WeddingIcon :name="e.icon" />{{ t(`admin.elements.items.${e.key}.title`) }}
      </button>
    </div>

    <div id="el-panel" class="panel element" role="tabpanel" :aria-labelledby="`el-tab-${el.key}`">
      <div class="about">
        <span class="el-icon" aria-hidden="true"><WeddingIcon :name="el.icon" /></span>
        <h2>{{ t(`admin.elements.items.${el.key}.title`) }}</h2>
        <p>{{ t(`admin.elements.items.${el.key}.text`) }}</p>
        <h3>{{ t('admin.elements.needs') }}</h3>
        <p>{{ t(`admin.elements.items.${el.key}.needs`) }}</p>
        <p class="step">{{ t('admin.elements.setIn', { n: stepN, step: t(`admin.steps.${el.step}.title`) }) }}</p>
        <p v-if="missing.has(el.key)" class="missing" role="status">{{ t('admin.elements.missing', { name: t(`admin.elements.items.${el.key}.title`) }) }}</p>
        <a :href="src" target="wedding-invitation" class="btn btn-ghost btn-sm">{{ t('admin.elements.open') }} <WeddingIcon name="out" /></a>

        <h3>{{ t('admin.elements.opts.title') }}</h3>
        <AdminElementOptions :groups="options[el.key]" />
      </div>
      <div class="preview">
        <AppPhone ref="phone" :src="src" :title="t(`admin.elements.items.${el.key}.title`)" :bar="sample.bar" :ink="sample.ink" :loading="loading" @load="onLoad" />
      </div>
    </div>
    </template>
  </div>
</template>

<style scoped>
/* One row of tabs that scrolls sideways on phones; wrapped onto two rows when wide */
.tabs { display: flex; gap: var(--space-2); margin-block: var(--space-5) var(--space-4); padding-bottom: var(--space-1); overflow-x: auto; scrollbar-width: thin; }
.tab {
  flex: none; display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: 0 var(--space-4);
  border: 0; border-radius: 999px; background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line) inset;
  color: var(--c-text); font: inherit; font-size: 0.95rem; cursor: pointer; transition: background-color 0.2s, color 0.2s, scale 0.15s;
}
.tab .icon { width: 1.1rem; height: 1.1rem; }
.tab[aria-selected='true'] { background: var(--c-secondary); color: var(--c-on-secondary); box-shadow: none; }
.tab:active { scale: 0.97; }
.tab:focus-visible { outline: 2px solid var(--c-secondary); outline-offset: 2px; }
@media (min-width: 860px) { .tabs { flex-wrap: wrap; overflow: visible; } }
@media (hover: hover) { .tab[aria-selected='false']:hover { box-shadow: 0 0 0 1px var(--c-secondary) inset; } }

/* What the part is beside the phone showing it; stacked on narrow screens */
.element { display: grid; gap: var(--space-6); align-items: start; }
@media (min-width: 860px) { .element { grid-template-columns: 1fr auto; } }
.about { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2); max-width: 36rem; }
.about h2 { margin: var(--space-2) 0 0; font-size: 1.5rem; }
.about h3 { margin: var(--space-4) 0 0; font-size: 1rem; }
.about p { margin: 0; color: var(--c-muted); text-wrap: pretty; }
.el-icon { display: grid; place-items: center; width: 3rem; height: 3rem; border-radius: 50%; font-size: 1.4rem; color: var(--c-secondary); background: color-mix(in oklab, var(--c-secondary) 10%, transparent); }
.about .missing { padding: var(--space-3) var(--space-4); border-radius: var(--radius); background: color-mix(in oklab, var(--c-gold) 14%, transparent); color: var(--c-text); }
.about .step { margin: var(--space-4) 0 var(--space-2); color: var(--c-text); font-weight: 600; }
/* Columns, not rows, so short cards don't leave gaps beside tall ones; read down each column */
.grid { columns: 3 22rem; column-gap: var(--space-4); margin: var(--space-5) 0 0; padding: 0; list-style: none; }
.card { display: flex; flex-direction: column; gap: var(--space-3); break-inside: avoid; margin-bottom: var(--space-4); }
.card-head { display: flex; align-items: center; gap: var(--space-3); }
.card-head > div { flex: 1; min-width: 0; }
.card-head h2 { margin: 0; font-size: 1.2rem; }
.card-step { margin: 0; font-size: 0.85rem; color: var(--c-muted); }
.card-text { margin: 0 0 var(--space-2); color: var(--c-muted); text-wrap: pretty; }
/* The designs side by side, one in view; the buttons slide the row */
.slider { overflow: hidden; border-radius: var(--radius); }
.track { display: flex; transition: translate 0.4s var(--ease-out); }
@media (prefers-reduced-motion: reduce) { .track { transition: none; } }
.track > .shot { flex: 0 0 100%; }
.slide-bar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
.slide-bar p { display: flex; flex-direction: column; align-items: center; margin: 0; text-align: center; font-size: 0.9rem; }
.slide-bar .muted { font-size: 0.8rem; }
.slide-btn { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--c-bg); box-shadow: 0 0 0 1px var(--c-line) inset; color: var(--c-secondary); cursor: pointer; transition: scale 0.15s; }
.slide-btn:active { scale: 0.94; }
.slide-btn:focus-visible { outline: 2px solid var(--c-secondary); outline-offset: 2px; }
/* A phone-wide (390px) window onto the sample, scaled to the card's width; for looking only (inert) */
.shot { position: relative; container-type: inline-size; aspect-ratio: 390 / 340; overflow: hidden; border-radius: var(--radius); box-shadow: 0 0 0 1px var(--c-line-soft); background: var(--c-bg); }
.shot iframe { position: absolute; top: 0; left: 0; width: 390px; height: 340px; border: 0; transform-origin: 0 0; scale: calc(100cqw / 390px); }
.shot iframe { opacity: 0; transition: opacity 0.3s; }
.shot.shown iframe { opacity: 1; }
.shot.shown.empty iframe { opacity: 0.35; }
.mini-note { position: absolute; inset: 50% 0 auto; translate: 0 -50%; width: max-content; margin: 0 auto; padding: var(--space-2) var(--space-3); border-radius: var(--radius); background: var(--c-surface); box-shadow: var(--shadow-sm); font-size: 0.85rem; }
.back { margin-top: var(--space-4); }
.preview { --phone-w: min(17rem, 78vw); justify-self: center; }
</style>
