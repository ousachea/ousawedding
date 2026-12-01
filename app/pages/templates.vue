<script setup lang="ts">
// Every invitation style side by side, each a live sample in a phone. "Choose this style" goes to the
// home page's enquiry form with the style already picked (/?style=<key>#contact).
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { data: site } = await useFetch<SiteInfo>('/api/public/site', { key: 'site' })
const name = computed(() => site.value?.name || 'Theab Online')
const demo = (key: string) => localePath(`/demo-${key}`)

// Link previews (Facebook, Telegram…): the site's own card, at a full address with its size
const siteUrl = useRuntimeConfig().public.siteUrl || useRequestURL().origin
useSeoMeta({
  ogType: 'website',
  // With the closing slash, as Netlify serves it: Facebook won't follow a redirect for og:url
  ogUrl: () => `${siteUrl}${localePath('/templates')}/`,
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
  title: `${t('templates.title')} · ${name.value}`,
  htmlAttrs: { lang: locale.value },
  meta: [
    { name: 'description', content: t('templates.lead') },
    { property: 'og:title', content: `${t('templates.title')} · ${name.value}` },
    { property: 'og:description', content: t('templates.lead') },
  ],
}))
</script>

<template>
  <div class="templates">
    <header class="top">
      <NuxtLink :to="localePath('/')" class="brand">{{ name }}</NuxtLink>
      <WeddingLanguageSwitcher />
    </header>

    <main>
      <div class="intro">
        <h1>{{ t('templates.title') }}</h1>
        <p class="lead">{{ t('templates.lead') }}</p>
      </div>

      <ul class="grid">
        <li v-for="(st, i) in INVITE_STYLES" :key="st.key" v-reveal="i * 80" class="card">
          <AppPhone :src="demo(st.key)" :title="t(`home.styles.${st.key}.title`)" :bar="st.bar" :ink="st.ink" lazy />
          <div class="card-text">
            <h2><span class="dot" :style="{ background: st.dot }" aria-hidden="true" />{{ t(`home.styles.${st.key}.title`) }}</h2>
            <p>{{ t(`home.styles.${st.key}.text`) }}</p>
          </div>
          <div class="card-actions">
            <NuxtLink :to="{ path: localePath('/'), query: { style: st.key }, hash: '#contact' }" class="btn btn-primary">{{ t('templates.choose') }}</NuxtLink>
            <a :href="demo(st.key)" class="btn btn-ghost" target="_blank" rel="noopener">
              {{ t('templates.open') }}
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3h7v7M13 3L4 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
              <span class="visually-hidden">{{ t('templates.newTab') }}</span>
            </a>
          </div>
        </li>
      </ul>
    </main>

    <footer class="foot">© {{ new Date().getFullYear() }} {{ name }}</footer>
  </div>
</template>

<style scoped>
.templates {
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

.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: var(--space-6) var(--space-5); margin: 0; padding: 0 0 var(--space-8); list-style: none; }
.card { --phone-w: min(16rem, 78vw); display: flex; flex-direction: column; align-items: center; gap: var(--space-4); text-align: center; }
.card-text h2 { display: inline-flex; align-items: center; gap: var(--space-2); margin: 0; font-family: var(--font-serif); font-size: 1.5rem; font-weight: 600; }
.card-text p { max-width: 20rem; margin: var(--space-1) auto 0; color: var(--c-muted); text-wrap: pretty; }
.dot { width: 0.75rem; height: 0.75rem; border-radius: 50%; box-shadow: 0 0 0 2px rgb(255 255 255 / 0.8); }
.card-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); }
.card-actions .btn { min-height: 44px; gap: var(--space-2); }

.foot { padding-block: var(--space-6); text-align: center; color: var(--c-muted); font-size: 0.9rem; border-top: 1px solid var(--c-line-soft); }
</style>
