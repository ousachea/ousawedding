<script setup lang="ts">
// Design your own: any style mixed with another style's colours, the fonts and the ornament, shown live in the
// style's sample invitation (/demo-<style>?colors=…, read by [slug].vue). Nothing is saved: "Ask about this
// design" carries the picks to the home page's enquiry form (/?style=…&design=…#contact).
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { data: site } = await useFetch<SiteInfo>('/api/public/site', { key: 'site' })
const name = computed(() => site.value?.name || 'Theab Online')

type StyleKey = typeof INVITE_STYLES[number]['key']
const MOTIFS = ['lotus', 'kbach', 'none'] as const
const style = ref<StyleKey>('classic')
// '' = the style's own
const colors = ref<StyleKey | ''>('')
const fontEn = ref('')
const fontKm = ref('')
const motif = ref<Motif | ''>('')
function reset() { colors.value = fontEn.value = fontKm.value = motif.value = '' }

const styleName = (k: StyleKey) => t(`home.styles.${k}.title`)
// The palette in force, and the style that gives the phone's status bar its colour
const palette = computed(() => colors.value || style.value)
const bar = computed(() => INVITE_STYLES.find(s => s.key === palette.value)!)
const previewUrl = computed(() => {
  const q = new URLSearchParams()
  if (colors.value) q.set('colors', colors.value)
  if (fontEn.value) q.set('fontEn', fontEn.value)
  if (fontKm.value) q.set('fontKm', fontKm.value)
  if (motif.value) q.set('motif', motif.value)
  return `${localePath(`/demo-${style.value}`)}/${q.size ? `?${q}` : ''}`
})
const loading = ref(false)
watch(previewUrl, () => (loading.value = true))

// Every font is loaded so each option shows in its own face
useHead({ link: [{ rel: 'stylesheet', href: fontsHref([...FONTS_EN, ...FONTS_KM]) }] })
const enOptions = computed(() => [{ value: '', label: t('admin.settings.fontDefault', { name: 'Cormorant Garamond' }) }, ...FONTS_EN.map(f => ({ value: f as string, label: f }))])
const kmOptions = computed(() => [{ value: '', label: t('admin.settings.fontDefault', { name: 'Noto Serif Khmer' }) }, ...FONTS_KM.map(f => ({ value: f as string, label: f }))])

// The picks in words, for the enquiry's message
const summary = computed(() => t('builder.summary', {
  style: styleName(style.value),
  colors: styleName(palette.value),
  fontEn: fontEn.value || 'Cormorant Garamond',
  fontKm: fontKm.value || 'Noto Serif Khmer',
  motif: t(`admin.settings.motifs.${motif.value || STYLE_THEMES[style.value].motif}`),
}))

useHead(() => ({
  title: `${t('builder.title')} · ${name.value}`,
  htmlAttrs: { lang: locale.value },
  meta: [{ name: 'description', content: t('builder.lead') }],
}))
</script>

<template>
  <div class="builder">
    <header class="top">
      <NuxtLink :to="localePath('/')" class="brand">{{ name }}</NuxtLink>
      <WeddingLanguageSwitcher />
    </header>

    <main>
      <div class="intro">
        <h1>{{ t('builder.title') }}</h1>
        <p class="lead">{{ t('builder.lead') }}</p>
      </div>

      <div class="studio">
        <div class="stage">
          <AppPhone :src="previewUrl" :title="t('builder.title')" :bar="bar.bar" :ink="bar.ink" :loading="loading" @load="loading = false" />
        </div>

        <div class="picks">
          <fieldset class="group">
            <legend>{{ t('builder.style') }}</legend>
            <div class="options">
              <button v-for="st in INVITE_STYLES" :key="st.key" type="button" class="opt" :aria-pressed="style === st.key" @click="style = st.key">
                <span class="dot" :style="{ background: st.dot }" aria-hidden="true" />{{ styleName(st.key) }}
              </button>
            </div>
          </fieldset>

          <fieldset class="group">
            <legend>{{ t('builder.colors') }}</legend>
            <div class="options">
              <button v-for="st in INVITE_STYLES" :key="st.key" type="button" class="opt" :aria-pressed="palette === st.key" @click="colors = st.key === style ? '' : st.key">
                <span class="strip" aria-hidden="true">
                  <span v-for="c in (['background', 'accent', 'secondary', 'tertiary'] as const)" :key="c" :style="{ background: STYLE_THEMES[st.key][c] }" />
                </span>{{ styleName(st.key) }}
              </button>
            </div>
          </fieldset>

          <div class="fonts">
            <div class="field">
              <label for="b-font-en">{{ t('builder.fontEn') }}</label>
              <AppSelect id="b-font-en" v-model="fontEn" :options="enOptions">
                <template #option="o"><span :style="{ fontFamily: `'${o.value || 'Cormorant Garamond'}', serif` }">{{ o.label }}</span></template>
              </AppSelect>
            </div>
            <div class="field">
              <label for="b-font-km">{{ t('builder.fontKm') }}</label>
              <AppSelect id="b-font-km" v-model="fontKm" :options="kmOptions">
                <template #option="o"><span lang="km" :style="{ fontFamily: `'${o.value || 'Noto Serif Khmer'}', serif` }">{{ o.label }} · សួស្តី</span></template>
              </AppSelect>
            </div>
          </div>

          <fieldset class="group">
            <legend>{{ t('builder.motif') }}</legend>
            <div class="options">
              <button v-for="m in MOTIFS" :key="m" type="button" class="opt" :aria-pressed="(motif || STYLE_THEMES[style].motif) === m" @click="motif = m">
                {{ t(`admin.settings.motifs.${m}`) }}
              </button>
            </div>
          </fieldset>

          <div class="actions">
            <NuxtLink :to="{ path: localePath('/'), query: { style, design: summary }, hash: '#contact' }" class="btn btn-primary">{{ t('builder.ask') }}</NuxtLink>
            <a :href="previewUrl" class="btn btn-ghost" target="_blank" rel="noopener">{{ t('builder.open') }}<span class="visually-hidden">{{ t('templates.newTab') }}</span></a>
            <button type="button" class="btn btn-ghost" @click="reset">{{ t('builder.reset') }}</button>
          </div>
        </div>
      </div>
    </main>

    <footer class="foot">© {{ new Date().getFullYear() }} {{ name }}</footer>
  </div>
</template>

<style scoped>
.builder {
  /* The same reading fonts and backdrop as the home and templates pages */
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

/* The phone beside the choices when wide, staying in view while they scroll; above them on phones */
.studio { display: grid; gap: var(--space-6); padding-bottom: var(--space-8); }
.stage { --phone-w: min(18rem, 78vw); display: grid; justify-items: center; }
@media (min-width: 860px) {
  .studio { grid-template-columns: auto 1fr; align-items: start; gap: var(--space-8); }
  .stage { --phone-w: 19rem; position: sticky; top: var(--space-5); }
}

.picks { display: flex; flex-direction: column; gap: var(--space-5); padding: var(--space-5); border-radius: var(--radius-lg); background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line-soft), var(--shadow-sm); }
.group { margin: 0; padding: 0; border: 0; min-width: 0; }
.group legend, .field label { margin-bottom: var(--space-2); padding: 0; font-weight: 600; }
.options { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.opt {
  display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: 0 var(--space-4);
  border: 0; border-radius: 999px; background: var(--c-bg); box-shadow: 0 0 0 1px var(--c-line) inset;
  color: var(--c-text); font: inherit; font-size: 0.95rem; cursor: pointer; transition: box-shadow 0.2s, background-color 0.2s, scale 0.15s;
}
.opt[aria-pressed='true'] { background: color-mix(in oklab, var(--c-secondary) 10%, var(--c-surface)); box-shadow: 0 0 0 2px var(--c-secondary) inset; font-weight: 600; }
.opt:active { scale: 0.97; }
.opt:focus-visible { outline: 2px solid var(--c-secondary); outline-offset: 2px; }
@media (hover: hover) { .opt[aria-pressed='false']:hover { box-shadow: 0 0 0 1px var(--c-secondary) inset; } }
.dot { width: 0.8rem; height: 0.8rem; border-radius: 50%; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.1); }
.strip { display: flex; overflow: hidden; border-radius: 999px; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.1); }
.strip span { width: 0.6rem; height: 1rem; }
.fonts { display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); }
.actions { display: flex; flex-wrap: wrap; gap: var(--space-2); padding-top: var(--space-4); border-top: 1px solid var(--c-line-soft); }
.actions .btn { min-height: 44px; }

.foot { padding-block: var(--space-6); text-align: center; color: var(--c-muted); font-size: 0.9rem; border-top: 1px solid var(--c-line-soft); }
</style>
