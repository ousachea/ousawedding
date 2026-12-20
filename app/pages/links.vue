<script setup lang="ts">
// Personal links: build a guest's link (title, name, who they come with) and see how the envelope greets
// them, written out by the same code the invitation uses, then on the sample invitation in the phone.
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { data: site } = await useFetch<SiteInfo>('/api/public/site', { key: 'site' })
const loc = computed(() => locale.value as Locale)
const name = computed(() => site.value?.name || 'Theab Online')

const TITLE_KEYS = GUEST_TITLES
type TitleKey = typeof TITLE_KEYS[number]
// The titles in groups, each under its icon; every title in GUEST_TITLES belongs to one
const TITLE_GROUPS = [
  { key: 'everyday', icon: 'person', titles: ['Mr', 'Mrs', 'Ms', 'Miss', ''] },
  { key: 'couples', icon: 'rings', titles: ['MrAndMrs', 'HEAndLokChumteav', 'OknhaAndLokChumteav'] },
  { key: 'family', icon: 'heart', titles: ['Uncle', 'Auntie'] },
  { key: 'honours', icon: 'star', titles: ['Samdech', 'HE', 'LokChumteav', 'Oknha'] },
  { key: 'teachers', icon: 'book', titles: ['Dr', 'LokKru', 'NeakKru'] },
] as const satisfies readonly { key: string, icon: string, titles: readonly TitleKey[] }[]
if (import.meta.dev && TITLE_GROUPS.flatMap(g => g.titles).length !== TITLE_KEYS.length) console.warn('links.vue: a guest title is missing from TITLE_GROUPS')
const titleLabel = (k: string) => k ? guestNameFromLink(`${k}SokDara`, loc.value).replace(/\s*Sok Dara$/, '') : t('home.linksNoTitle')
// "name": with= carries the spouse's own name, so the envelope names both
const SPOUSES = ['', 'wife', 'husband', 'name'] as const
const bTitle = ref<typeof TITLE_KEYS[number]>('Mr')
const bName = ref('')
// Their name in Khmer, optional: the Khmer envelope uses it in place of the English one
const bNameKm = ref('')
const spouse = ref<typeof SPOUSES[number]>('')
const bSpouse = ref('')
// An uncle's wife is "Auntie", an auntie's husband "Uncle", as the envelope then writes them
const spouseLabel = (sp: typeof SPOUSES[number]) =>
  sp === 'wife' && bTitle.value === 'Uncle' ? titleLabel('Auntie')
  : sp === 'husband' && bTitle.value === 'Auntie' ? titleLabel('Uncle')
  : t(`home.linksSpouses.${sp || 'none'}`)
// Couples' titles already name both, so there's no one else to add
const isCouple = computed(() => bTitle.value.includes('And'))
const bRaw = computed(() => linkName(bTitle.value, bName.value || 'Sok Dara'))
const bWith = computed<Spouse>(() => isCouple.value ? '' : spouse.value === 'name' ? linkName('', bSpouse.value) : spouse.value)
const bRawKm = computed(() => bNameKm.value.trim() ? linkName(bTitle.value, bNameKm.value) : '')
const bShown = computed(() => ({ en: withSpouse(guestNameFromLink(bRaw.value, 'en'), bWith.value, 'en'), km: withSpouse(guestNameFromLink(linkNameFor(bRaw.value, bRawKm.value, 'km'), 'km'), bWith.value, 'km') }))

// The phone loads the built link only on "Show", so typing doesn't reload the invitation on every key
const style = INVITE_STYLES[0]
const previewLang = ref<Locale>(loc.value)
// The guest's part of a link: ?to=…&km=…&with=…
const guestQuery = () => {
  const q = new URLSearchParams({ to: bRaw.value })
  if (bRawKm.value) q.set('km', bRawKm.value)
  if (bWith.value) q.set('with', bWith.value)
  return `?${q}`.replace(/\+/g, '%20')
}
const shown = ref(guestQuery())
const previewUrl = computed(() => `${previewLang.value === 'km' ? '/km' : ''}/demo-${style.key}/${shown.value}`)
// Copies only the guest's part (?to=…&km=…&with=…), to paste after the couple's own invitation address
const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(guestQuery())
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch { /* clipboard refused (permissions): nothing to undo */ }
}
function tryLink() {
  shown.value = guestQuery()
  if (matchMedia('(max-width: 900px)').matches) document.getElementById('phone')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
}

const siteUrl = useRuntimeConfig().public.siteUrl || useRequestURL().origin
useSeoMeta({
  ogType: 'website',
  // With the closing slash, as Netlify serves it: Facebook won't follow a redirect for og:url
  ogUrl: () => `${siteUrl}${localePath('/links')}/`,
  ogSiteName: () => name.value,
  ogImage: `${siteUrl}${OG_DEFAULT_IMAGE}`,
  ogImageSecureUrl: `${siteUrl}${OG_DEFAULT_IMAGE}`,
  ogImageType: 'image/jpeg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => name.value,
  twitterCard: 'summary_large_image',
  twitterImage: `${siteUrl}${OG_DEFAULT_IMAGE}`,
}, { tagPriority: 'critical' })

useHead(() => ({
  title: `${t('home.linksTitle')} · ${name.value}`,
  htmlAttrs: { lang: locale.value },
  meta: [
    { name: 'description', content: t('home.linksLead') },
    { property: 'og:title', content: `${t('home.linksTitle')} · ${name.value}` },
    { property: 'og:description', content: t('home.linksLead') },
  ],
}))
</script>

<template>
  <div class="links">
    <header class="top">
      <NuxtLink :to="localePath('/')" class="brand">{{ name }}</NuxtLink>
      <WeddingLanguageSwitcher />
    </header>

    <main>
      <div class="intro">
        <h1>{{ t('home.linksTitle') }}</h1>
        <p class="lead">{{ t('home.linksLead') }}</p>
      </div>

      <div class="layout">
        <div class="builder">
          <ol class="build">
            <li>
              <p id="b-title" class="step-h">{{ t('home.linksStep1') }}</p>
              <div class="groups" role="radiogroup" aria-labelledby="b-title">
                <div v-for="g in TITLE_GROUPS" :key="g.key" class="group" role="group" :aria-labelledby="`g-${g.key}`">
                  <p :id="`g-${g.key}`" class="group-h"><WeddingIcon :name="g.icon" />{{ t(`home.linksGroups.${g.key}`) }}</p>
                  <div class="chips">
                    <button v-for="k in g.titles" :key="k" type="button" role="radio" class="chip" :aria-checked="bTitle === k" @click="bTitle = k">{{ titleLabel(k) }}</button>
                  </div>
                </div>
              </div>
            </li>
            <li>
              <p class="step-h">{{ t('home.linksStep2') }}</p>
              <div class="names">
                <div class="field">
                  <label for="b-name">{{ t('home.linksNameEn') }}</label>
                  <input id="b-name" v-model="bName" maxlength="60" autocomplete="off" :placeholder="t('home.linksNamePh')">
                </div>
                <div class="field">
                  <label for="b-name-km">{{ t('home.linksNameKm') }}</label>
                  <input id="b-name-km" v-model="bNameKm" lang="km" maxlength="60" autocomplete="off" :placeholder="t('home.linksNameKmPh')">
                </div>
              </div>
            </li>
            <li>
              <p id="b-with" class="step-h">{{ t('home.linksSpouse') }}</p>
              <p v-if="isCouple" class="step-note">{{ t('home.linksCouple') }}</p>
              <template v-else>
                <div class="seg" role="radiogroup" aria-labelledby="b-with">
                  <button v-for="sp in SPOUSES" :key="sp" type="button" role="radio" :aria-checked="spouse === sp" @click="spouse = sp">
                    {{ spouseLabel(sp) }}
                  </button>
                </div>
                <div v-if="spouse === 'name'" class="field spouse-field">
                  <label for="b-spouse" class="visually-hidden">{{ t('home.linksSpouses.name') }}</label>
                  <input id="b-spouse" v-model="bSpouse" maxlength="60" autocomplete="off" :placeholder="t('home.linksSpousePh')">
                </div>
              </template>
            </li>
          </ol>
          <!-- The result, live: what goes in the link, and what the envelope then says -->
          <div class="links-example" aria-live="polite">
            <code class="links-url"><span class="q">…/your-names/?to=</span><b>{{ bRaw }}</b><template v-if="bRawKm"><span class="q">&amp;km=</span><b>{{ bRawKm }}</b></template><template v-if="bWith"><span class="q">&amp;with=</span><b>{{ bWith }}</b></template></code>
            <svg class="links-example-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            <span class="links-envelope">
              <small>{{ t('home.linksEnvelope') }}</small>
              <span>{{ bShown.en }}</span>
              <span lang="km">{{ bShown.km }}</span>
            </span>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-primary" @click="tryLink">{{ t('home.linksShow') }}</button>
            <button type="button" class="btn btn-ghost" aria-live="polite" @click="copyLink">{{ copied ? t('common.copied') : t('common.copy') }}</button>
          </div>
        </div>

        <div id="phone" class="phone-col">
          <AppPhone :src="previewUrl" :title="t('home.previewTitle')" :bar="style.bar" :ink="style.ink" />
          <div class="seg lang" role="radiogroup" :aria-label="t('common.language')">
            <button type="button" role="radio" :aria-checked="previewLang === 'en'" @click="previewLang = 'en'">EN</button>
            <button type="button" role="radio" :aria-checked="previewLang === 'km'" lang="km" @click="previewLang = 'km'">ខ្មែរ</button>
          </div>
        </div>
      </div>
    </main>

    <footer class="foot">© {{ new Date().getFullYear() }} {{ name }}</footer>
  </div>
</template>

<style scoped>
.links {
  /* The same reading fonts and backdrop as the home page */
  --font-serif: 'Lora', 'Noto Serif Khmer', Georgia, serif;
  --font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Khmer', sans-serif;
  --font-heading: var(--font-serif);
  font-family: var(--font-sans); font-size: 1.0625rem;
  overflow-x: clip; min-height: 100dvh; color: var(--c-text);
  background:
    radial-gradient(60rem 30rem at 85% -10%, color-mix(in oklab, var(--c-gold) 16%, transparent), transparent 70%),
    radial-gradient(50rem 30rem at -10% 10%, color-mix(in oklab, var(--c-secondary) 10%, transparent), transparent 70%),
    var(--c-bg);
}
.top, main, .foot { width: min(72rem, 100% - 2rem); margin-inline: auto; }
.top { display: flex; justify-content: space-between; align-items: center; padding: var(--space-3) var(--space-4); margin-top: calc(env(safe-area-inset-top) + var(--space-2)); }
.brand { font-family: var(--font-serif); font-size: 1.6rem; font-weight: 600; color: var(--c-secondary); text-decoration: none; }

.intro { text-align: center; padding-block: var(--space-7) var(--space-6); }
h1 { margin: 0 0 var(--space-3); font-family: var(--font-serif); font-weight: 600; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.1; color: var(--c-tertiary); text-wrap: balance; }
h1:lang(km) { line-height: 1.5; }
.lead { max-width: 36rem; margin: 0 auto; font-size: 1.1rem; color: var(--c-muted); text-wrap: pretty; }

.layout { display: grid; grid-template-columns: 1fr auto; gap: var(--space-7); align-items: start; padding-bottom: var(--space-8); }
.phone-col { --phone-w: min(18rem, 78vw); position: sticky; top: var(--space-5); display: grid; justify-items: center; gap: var(--space-4); }
.seg.lang { justify-self: center; border-radius: 999px; }
@media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .phone-col { position: static; justify-self: center; } }
.builder { display: grid; gap: var(--space-5); padding: var(--space-5); border-radius: var(--radius-lg); background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line-soft) inset, var(--shadow); }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); }
.actions .btn { min-height: 48px; min-width: 8rem; }
.field input { display: block; width: 100%; min-width: 0; box-sizing: border-box; }

/* What's typed in the link, then how the envelope writes it in each language */
.links-example { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--space-3) var(--space-4); padding: var(--space-4) var(--space-5); border-radius: var(--radius-lg); background: color-mix(in oklab, var(--c-secondary) 6%, var(--c-surface)); box-shadow: 0 0 0 1px var(--c-line-soft) inset; }
.links-url { font-size: 0.95rem; color: var(--c-secondary); overflow-wrap: anywhere; }
.links-url .q { opacity: 0.55; }
.links-example-arrow { width: 20px; height: 20px; flex: none; color: var(--c-muted); }
.links-envelope { display: grid; gap: 2px; padding: var(--space-2) var(--space-4); border-radius: var(--radius); background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line-soft) inset, var(--shadow); text-align: center; }
.links-envelope small { font-size: 0.7rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--c-muted); }
.links-envelope small:lang(km) { letter-spacing: 0; text-transform: none; }
.links-envelope span { font-weight: 600; }
.links-envelope span:lang(km) { font-weight: 400; line-height: 1.7; }
@media (max-width: 640px) { .links-example-arrow { rotate: 90deg; } .links-example { flex-direction: column; } }

.build { display: grid; gap: var(--space-5); margin: 0; padding: 0; list-style: none; counter-reset: step; }
.build > li { display: grid; grid-template-columns: 1.6rem 1fr; gap: var(--space-2) var(--space-3); counter-increment: step; }
.build > li::before { content: counter(step); grid-row: span 3; display: grid; place-items: center; width: 1.6rem; height: 1.6rem; border-radius: 50%; font-size: 0.8rem; font-weight: 600; color: var(--c-on-secondary); background: var(--c-secondary); }
.build > li > * { grid-column: 2; }
.step-h { margin: 0; font-weight: 600; line-height: 1.6rem; }
.step-note { margin: 0; font-size: 0.9rem; color: var(--c-muted); }
.groups { display: grid; gap: var(--space-3); }
.group { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-lg); box-shadow: 0 0 0 1px var(--c-line-soft) inset; }
.group-h { display: flex; align-items: center; gap: var(--space-2); margin: 0; font-size: 0.8rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--c-muted); }
.group-h:lang(km) { letter-spacing: 0; text-transform: none; font-size: 0.9rem; }
.group-h .icon { color: var(--c-secondary); }
.chips { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.chip { min-height: 40px; padding: 0 var(--space-3); border: 0; border-radius: 999px; background: none; box-shadow: 0 0 0 1px var(--c-line) inset; color: var(--c-text); font: inherit; font-size: 0.9rem; cursor: pointer; transition: background-color 0.2s, color 0.2s, scale 0.15s; }
.chip[aria-checked='true'] { background: var(--c-secondary); color: var(--c-on-secondary); box-shadow: none; }
.chip:active, .seg button:active { scale: 0.97; }
.chip:focus-visible, .seg button:focus-visible { outline: 2px solid var(--c-secondary); outline-offset: 2px; }
@media (hover: hover) { .chip[aria-checked='false']:hover { background: color-mix(in oklab, var(--c-secondary) 8%, transparent); } }
.seg { display: flex; flex-wrap: wrap; justify-self: start; padding: 3px; border-radius: var(--radius-lg); box-shadow: 0 0 0 1px var(--c-line) inset; }
.seg button { min-width: 3rem; min-height: 44px; padding: 0 var(--space-3); border: 0; border-radius: 999px; background: none; color: var(--c-muted); font: inherit; cursor: pointer; transition: background-color 0.2s, color 0.2s, scale 0.15s; }
.seg button[aria-checked='true'] { background: var(--c-secondary); color: var(--c-on-secondary); }
.spouse-field { margin-top: var(--space-1); }
.names { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: var(--space-3); }

.foot { padding-block: var(--space-6); text-align: center; color: var(--c-muted); font-size: 0.9rem; border-top: 1px solid var(--c-line-soft); }
</style>
