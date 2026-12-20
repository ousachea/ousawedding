<script setup lang="ts">
// Switching language changes the address (/km/…) but not the page: one key for both languages keeps this page,
// with its opened envelope, the music and the scroll position, and just swaps the words
definePageMeta({
  key: route => `wedding-${route.params.slug}`,
  scrollToTop: (to, from) => to.params.slug !== from.params.slug,
})
const route = useRoute()
const { t, locale } = useI18n()
const L = useLocalized()
const slug = route.params.slug as string

const { data, error } = await useFetch<PublicWedding>(`/api/public/weddings/${encodeURIComponent(slug)}`, {
  key: `wedding-${slug}`,
})
if (error.value || !data.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: 'Wedding not found', fatal: true })
}
const w = computed(() => data.value!.wedding)
const loc = computed(() => locale.value as Locale)
const floral = computed(() => w.value.theme.style === 'floral')

// Floral style: the flower clusters slide as the phone tilts (gyroscope). Each cluster's transform is set directly:
// a CSS variable on the page would make the browser restyle every element on every frame.
// iOS only reports tilt after the visitor allows it with the Tilt switch in the sections menu.
// Smoothed so the flowers drift, not jitter.
// Only clusters on screen move, and none while the page scrolls (a hand scrolling tilts the phone too, and the
// scroll should have the phone to itself); they glide back into place once it stops.
const page = ref<HTMLElement>()
const motion = useMotion().on
let stopTilt = () => {}
onMounted(() => {
  if (!floral.value || !('DeviceOrientationEvent' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  let target = [0, 0]
  const now = [0, 0]
  let frame = 0
  const shown = new Set<Element>()
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) en.isIntersecting ? shown.add(en.target) : shown.delete(en.target)
  })
  // Clusters come and go with content (e.g. the story), so look again whenever scrolling stops
  const watchFlorals = () => page.value?.querySelectorAll('.florals').forEach(el => io.observe(el))
  let scrolling: ReturnType<typeof setTimeout> | undefined
  const step = () => {
    for (const i of [0, 1]) now[i]! += (target[i]! - now[i]!) * 0.1
    const move = `translate3d(${(now[0]! * 14).toFixed(2)}px, ${(now[1]! * 10).toFixed(2)}px, 0)`
    for (const el of shown) (el as SVGElement).style.transform = move
    frame = !scrolling && Math.abs(target[0]! - now[0]!) + Math.abs(target[1]! - now[1]!) > 0.002 ? requestAnimationFrame(step) : 0
  }
  const onScroll = () => {
    clearTimeout(scrolling)
    cancelAnimationFrame(frame)
    frame = 0
    scrolling = setTimeout(() => {
      scrolling = undefined
      watchFlorals()
      frame = requestAnimationFrame(step)
    }, 150)
  }
  watchFlorals()
  addEventListener('scroll', onScroll, { passive: true })
  // gamma: left/right tilt; beta: forward/back. Forward/back is measured from how the visitor is holding the
  // phone (the first reading, then slowly following it), so lying in bed or standing both start level.
  // Full effect at 20° of tilt.
  let level: number | null = null
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return
    level = level === null ? e.beta : level + (e.beta - level) * 0.02
    // Switched off in the menu: they glide back into place and stay
    target = motion.value ? [clamp(e.gamma / 20), clamp((e.beta - level) / 20)] : [0, 0]
    if (!scrolling) frame ||= requestAnimationFrame(step)
  }
  // iPhones send nothing until the guest allows it with the Tilt switch in the sections menu
  addEventListener('deviceorientation', onTilt)
  stopTilt = () => {
    removeEventListener('deviceorientation', onTilt)
    removeEventListener('scroll', onScroll)
    clearTimeout(scrolling)
    cancelAnimationFrame(frame)
    io.disconnect()
  }
})
onBeforeUnmount(() => stopTilt())

// Personal links carry the guest's name (?to=…), and with=wife, with=husband or with=<spouse's name> when their spouse is invited
// too. The page is the same static file for everyone, so they are read in the browser after it loads.
// The envelope addresses the couple ("… and wife"); the RSVP form is filled with the guest's own name.
// The name as typed in the link; shown with its title in the page's language ("Mr." / "លោក").
// km= is the guest's name in Khmer, for the Khmer page; without it both languages use to=
const toName = ref('')
const kmName = ref('')
const linkName = computed(() => linkNameFor(toName.value, kmName.value, loc.value))
const guestName = computed(() => linkName.value && guestNameFromLink(linkName.value, loc.value))
const guestSpouse = ref<Spouse>('')
const addressedTo = computed(() => guestName.value && withSpouse(guestName.value, guestSpouse.value, loc.value))
onMounted(() => {
  // The home page's sample invitations can be tried with the visitor's own names (?p1=…&p2=…); real invitations ignore them
  if (slug.startsWith('demo-')) {
    const q = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 40) : '')
    const [p1, p2] = [q(route.query.p1), q(route.query.p2)]
    if (p1 || p2) {
      // A new object, not edits in place: useFetch's data is a shallow ref
      const wd = data.value!.wedding
      const name = (l: Locale) => ({ ...wd.names[l], partner1: p1 || wd.names[l].partner1, partner2: p2 || wd.names[l].partner2 })
      const names = { km: name('km'), en: name('en') }
      const monogram = `${[...names.en.partner1][0]} & ${[...names.en.partner2][0]}`.toUpperCase()
      data.value = { ...data.value!, wedding: { ...wd, names, monogram } }
    }
    // The builder's picks (?colors=ruby&fontEn=Cinzel&fontKm=Moul&motif=kbach) and the admin's previews of a design (?envelope=wax); anything not in the lists is ignored
    const pick = <T extends string>(v: unknown, list: readonly T[]) => (list as readonly unknown[]).includes(v) ? v as T : undefined
    const colors = pick(route.query.colors, INVITE_STYLES.map(s => s.key))
    const fontEn = pick(route.query.fontEn, FONTS_EN)
    const fontKm = pick(route.query.fontKm, FONTS_KM)
    const motif = pick(route.query.motif, ['lotus', 'kbach', 'none'] as const)
    const envelope = pick(route.query.envelope, ELEMENT_VARIANTS.envelope)
    if (colors || fontEn || fontKm || motif || envelope) {
      const wd = data.value!.wedding
      const palette = colors && { ...STYLE_THEMES[colors], style: wd.theme.style, motif: wd.theme.motif, headingFont: wd.theme.headingFont }
      const theme = { ...wd.theme, ...palette, ...(fontEn && { fontEn }), ...(fontKm && { fontKm }), ...(motif && { motif }), ...(envelope && { variants: { ...wd.theme.variants, envelope } }) }
      data.value = { ...data.value!, wedding: { ...wd, theme } }
    }
  }
  const to = route.query.to
  if (typeof to === 'string') toName.value = to
  if (typeof route.query.km === 'string') kmName.value = route.query.km
  guestSpouse.value = parseSpouse(route.query.with)
  // Tell the couple on Telegram that this guest opened their link, once per browser
  if (!toName.value) return
  const key = `opened:${slug}:${toName.value}`
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1') } catch {}
  const name = withSpouse(guestNameFromLink(toName.value, 'en'), guestSpouse.value, 'en')
  $fetch('/api/opened', { method: 'POST', body: { name, lang: loc.value, url: location.href, slug } }).catch(() => {})
})

const introDelay = ref<number | null>(null)
// Runs inside the tap that opens the envelope, so the browser lets the music start (see WeddingMusic)
const startMusic = () => window.dispatchEvent(new Event('wedding:open'))



function displayFonts(th: ThemeConfig) {
  const km = `'${th.fontKm || 'Noto Serif Khmer'}'`
  const serif = `'${th.fontEn || 'Cormorant Garamond'}', ${km}, Georgia, serif`
  return {
    '--font-serif': serif,
    '--font-script': `'Great Vibes', ${km}, cursive`,
    '--font-heading': th.headingFont === 'sans' && !th.fontEn ? `'Jost', ${km}, system-ui, sans-serif` : serif,
  }
}
const pickedFonts = computed(() => [w.value.theme.fontEn, w.value.theme.fontKm].filter(Boolean) as string[])

const themeStyle = computed(() => {
  const th = w.value.theme
  return {
    '--c-bg': th.background,
    '--c-accent': th.accent,
    '--c-secondary': th.secondary,
    '--c-tertiary': th.tertiary,
    '--c-text': th.text,
    // The chosen fonts replace the defaults in tokens.css; the browser picks the Khmer one glyph by glyph
    ...displayFonts(th),
  }
})

// Story, thank-you and apology, in the order chosen in the admin; empty ones are left out
const blockTitle = { story: 'story.title', thanks: 'thanks.title', apology: 'thanks.apologyTitle' } as const
const textBlocks = computed(() => (w.value.textOrder ?? TEXT_BLOCKS)
  .map(key => ({ key, text: L({ km: w.value.content.km[key], en: w.value.content.en[key] }) }))
  .filter(b => b.key !== 'story' && b.text))

const sections = computed(() => [
  ...(venueMap(w.value.location) ? [{ id: 'location', label: t('nav.location'), icon: 'pin' as const }] : []),
  { id: 'schedule', label: t('nav.schedule'), icon: 'calendar' as const },
  ...(data.value!.gallery.length ? [{ id: 'gallery', label: t('nav.gallery'), icon: 'camera' as const }] : []),
  { id: 'rsvp', label: t('nav.rsvp'), icon: 'envelope' as const },
  ...(w.value.gifts?.length ? [{ id: 'gift', label: t('nav.gift'), icon: 'gift' as const }] : []),
])

// Share previews and search settings. Uses only public wedding fields, never guest data.
const siteUrl = useRuntimeConfig().public.siteUrl || useRequestURL().origin
const abs = (u: string) => (!u ? undefined : u.startsWith('http') ? u : `${siteUrl}${u}`)
const meta = computed(() => shareMeta(w.value, data.value!.display[loc.value], loc.value, t('hero.invite')))
const names = computed(() => meta.value.names)
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
// With the closing slash: the address Netlify serves the page at. Without it, Netlify redirects to it, and
// Facebook, which reads the preview from og:url, goes round in a circle and shows no picture.
const pageUrl = computed(() => `${siteUrl}${localePath(`/${w.value.slug}`)}/`)
const title = computed(() => meta.value.title)
const description = computed(() => meta.value.description)
// Size of the cover photo, when it is one of the gallery photos, so apps can lay out the preview before loading it
const cover = computed(() => data.value!.gallery.find(g => g.url === w.value.coverImage))
// The cropped link-preview image, while it still matches the current cover photo
const shareImage = computed(() => (w.value.shareImage?.cover === w.value.coverImage ? w.value.shareImage.url : undefined))
const coverType = computed(() => ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' } as Record<string, string>)[w.value.coverImage.split('.').pop()!.toLowerCase()])
// What link previews show: the cropped JPEG, else the cover if it's a JPEG or PNG, else the site's own card.
// Facebook never shows SVG and often drops WebP, so those always fall back to a picture it can show.
const og = computed(() => shareImage.value ? { url: shareImage.value, type: 'image/jpeg', width: 1200, height: 630 }
  : coverType.value ? { url: w.value.coverImage, type: coverType.value, width: cover.value?.width, height: cover.value?.height }
    : { url: OG_DEFAULT_IMAGE, type: 'image/jpeg', width: 1200, height: 630 })

// Event details for search engines (schema.org), from the first to the last item of the schedule
const eventLd = computed(() => {
  const ev = data.value!.events
  const place = ev.find(e => L(e.venue))
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: title.value,
    description: description.value,
    startDate: ev[0]?.startUtc ?? data.value!.dateUtc,
    endDate: ev.at(-1)?.endUtc,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: abs(w.value.coverImage),
    url: pageUrl.value,
    inLanguage: loc.value,
    ...(place && { location: { '@type': 'Place', name: L(place.venue), address: L(place.address) || undefined } }),
  }
})

useHead(() => ({
  htmlAttrs: { lang: loc.value },
  link: [
    { rel: 'canonical', href: pageUrl.value },
    // The same invitation in the other language
    { rel: 'alternate', hreflang: 'km', href: `${siteUrl}${switchLocalePath('km')}` },
    { rel: 'alternate', hreflang: 'en', href: `${siteUrl}${switchLocalePath('en')}` },
    { rel: 'alternate', hreflang: 'x-default', href: `${siteUrl}${switchLocalePath('en')}` },
    ...(pickedFonts.value.length ? [{ rel: 'stylesheet', href: fontsHref(pickedFonts.value) }] : []),
  ],
  // Tints the mobile browser bar to match
  meta: [{ name: 'theme-color', content: w.value.theme.background }],
  // `<` is escaped so text from the admin can never close the script tag
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(eventLd.value).replace(/</g, '\\u003c') }],
}))
useSeoMeta({
  title: () => title.value,
  description: () => description.value,
  ogTitle: () => meta.value.cardTitle,
  ogDescription: () => description.value,
  ogType: 'website',
  ogUrl: () => pageUrl.value,
  ogSiteName: () => names.value,
  ogImage: () => abs(og.value.url),
  ogImageSecureUrl: () => abs(og.value.url),
  ogImageType: () => og.value.type as 'image/jpeg',
  ogImageWidth: () => og.value.width,
  ogImageHeight: () => og.value.height,
  ogImageAlt: () => L(cover.value?.alt ?? { km: '', en: '' }) || names.value,
  ogLocale: () => (loc.value === 'km' ? 'km_KH' : 'en_US'),
  ogLocaleAlternate: () => (loc.value === 'km' ? 'en_US' : 'km_KH'),
  twitterCard: 'summary_large_image',
  twitterTitle: () => meta.value.cardTitle,
  twitterDescription: () => description.value,
  twitterImage: () => abs(og.value.url),
  robots: () => (w.value.privacy.allowIndexing ? 'index, follow' : 'noindex, nofollow'),
// First in <head>, before the page's styles: link-preview robots read only the start of a page
}, { tagPriority: 'critical' })
</script>

<template>
  <div ref="page" class="wedding themed" :class="`style-${w.theme.style ?? 'classic'}`" :style="themeStyle">
    <WeddingEnvelope
      :monogram="w.monogram"
      :motif="w.theme.motif"
      :variant="w.theme.variants?.envelope"
      :guest-name="addressedTo"
      @revealing="introDelay = $event; startMusic()"
    />

    <WeddingGreenery />
    <WeddingPetals v-if="w.theme.motif !== 'none' || floral" />
    <WeddingButterflies />
    <WeddingNavigation :music-url="w.musicUrl" :monogram="w.monogram" />

    <main class="themed paper">
      <WeddingHero :data="data!" :intro-delay="introDelay" />
      <WeddingCountdown :date-utc="data!.dateUtc" :timezone="w.timezone" :when="`${data!.display[loc].date} · ${data!.display[loc].time}`" :event-days="data!.events.map(e => e.startUtc)" :ics-url="`/api/public/weddings/${w.slug}/events/${loc === 'en' ? 'all-en' : 'all'}.ics`" />
      <WeddingLocation :data="data!" />
      <WeddingFlorals v-if="floral" class="fl-sprig" variant="sprig" :seed="0" />
      <WeddingEventTimeline :data="data!" />
      <WeddingFlorals v-if="floral" class="fl-divider" :seed="1" flip />

      <section v-for="b in textBlocks" :id="b.key" :key="b.key" class="story" :aria-labelledby="`${b.key}-title`">
        <div class="container story-inner">
          <span v-if="b.key === 'story'" v-reveal class="section-icon"><WeddingIcon name="heart" /></span>
          <h2 v-reveal :id="`${b.key}-title`" class="section-title">{{ t(blockTitle[b.key]) }}</h2>
          <WeddingOrnament v-reveal="100" :motif="w.theme.motif" />
          <p v-reveal="200" class="story-text">{{ b.text }}</p>
        </div>
      </section>
      <WeddingFlorals v-if="floral && textBlocks.length" class="fl-sprig" variant="sprig" :seed="2" />

      <WeddingFlorals v-if="floral" class="fl-garland" variant="garland" />
      <WeddingGallery v-if="data!.gallery.length" :images="data!.gallery" :motif="w.theme.motif" :names="names" />
      <WeddingFlorals v-if="floral" class="fl-sprig fl-right" variant="sprig" :seed="1" flip />
      <WeddingRsvpForm :data="data!" :guest-name="linkName && guestNameFromLink(linkName, loc, false)" />
      <WeddingGift v-if="w.gifts?.length" :data="data!" />

    </main>

    <div v-if="floral" class="fl-bottom" aria-hidden="true">
      <WeddingFlorals :seed="1" />
      <WeddingFlorals flip />
    </div>
    <WeddingFooter :data="data!" />
    <WeddingTabBar class="themed paper" :sections="sections" />
  </div>
</template>

<style scoped>
/* isolate: the page is its own stacking context, so the greenery (z-index -1) sits above this background */
/* overflow-x clip: flowers at the edges sway and slide past the screen side; without it the page scrolls sideways.
   clip, not hidden: hidden would make the page a scroll container and stop the scroll-linked animations. */
.wedding { isolation: isolate; overflow-x: clip; background: var(--paper), var(--c-bg); color: var(--c-text); min-height: 100dvh; }
.story { padding-block: var(--space-8); }
.story-inner { max-width: 40rem; text-align: center; }
.section-title { font-size: clamp(1.9rem, 6vw, 2.6rem); margin-bottom: var(--space-3); }
.story-text { margin-top: var(--space-5); font-family: var(--font-serif); font-size: 1.3rem; white-space: pre-line; }
:lang(km) .story-text { font-size: 1.1rem; }
.story + .story { padding-top: 0; }
.fl-divider { width: min(58%, 320px); margin: calc(-1 * var(--space-6)) 0 0 auto; }
.fl-sprig { width: min(44%, 220px); margin: calc(-1 * var(--space-5)) auto calc(-1 * var(--space-5)) 0; }
.fl-sprig.fl-right { margin-inline: auto 0; }
.fl-garland { width: min(92%, 520px); margin: var(--space-2) auto; }
.fl-bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 20%; margin-bottom: calc(-1 * var(--space-6)); }
.fl-bottom > * { width: min(40%, 260px); }
</style>
