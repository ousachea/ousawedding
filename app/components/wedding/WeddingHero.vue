<script setup lang="ts">
// `introDelay` is set when the envelope starts to open; the hero then plays its entrance.
// Before that (and without JavaScript) everything is simply shown.
const props = defineProps<{ data: PublicWedding, introDelay: number | null }>()
const { t } = useI18n()
const locale = useLocaleCode()
const w = computed(() => props.data.wedding)
const other = computed<Locale>(() => (locale.value === 'km' ? 'en' : 'km'))
const floral = computed(() => w.value.theme.style === 'floral')
const ruby = computed(() => w.value.theme.style === 'ruby')
const hasParents = computed(() => !!(w.value.names[locale.value].parents1 || w.value.names[locale.value].parents2))
const photos = computed(() => w.value.partnerPhotos ?? { partner1: '', partner2: '' })

// Floral style shows the date as month, then "weekday │ day │ year"
const dateParts = computed(() => localDateParts(new Date(props.data.dateUtc), locale.value, w.value.timezone))

const step = (i: number) => ({ '--i': i })

// The Polaroids lean as the phone is tilted (iPhones ask for motion access from the Tilt switch in the sections menu).
// Sets each Polaroid's transform directly once per frame: a CSS variable on the hero would make the browser
// restyle everything in it on every frame. Desktops send no events, so they stay still.
const hero = ref<HTMLElement>()
const motion = useMotion().on
let frame = 0
function onTilt(e: DeviceOrientationEvent) {
  if (e.beta === null || e.gamma === null || frame) return
  const clamp = (v: number) => Math.max(-25, Math.min(25, v))
  // beta ~45° is how a phone is usually held, so that counts as level. Switched off: they stand straight.
  const x = motion.value ? clamp(e.beta - 45) * -0.5 : 0
  const y = motion.value ? clamp(e.gamma) * 0.6 : 0
  frame = requestAnimationFrame(() => {
    frame = 0
    const lean = `perspective(600px) rotateX(${x}deg) rotateY(${y}deg)`
    for (const el of hero.value?.querySelectorAll<HTMLElement>('.polaroid') ?? []) el.style.transform = lean
  })
}
onMounted(() => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('deviceorientation', onTilt)
})
onBeforeUnmount(() => {
  removeEventListener('deviceorientation', onTilt)
  cancelAnimationFrame(frame)
})

// Specks of warm light drifting up through the hero: left %, top %, size px, duration s, delay s.
// Fixed numbers so server and browser render the same markup.
const motes = [
  [8, 62, 5, 9, 0], [24, 78, 4, 10, 2], [33, 44, 6, 13, 7], [60, 36, 4, 10, 8], [76, 52, 6, 14, 6], [91, 66, 5, 12, 9],
].map(([left, top, size, dur, delay]) => ({ left: `${left}%`, top: `${top}%`, width: `${size}px`, height: `${size}px`, animationDuration: `${dur}s`, animationDelay: `${-delay!}s` }))
</script>

<template>
  <section
    id="home"
    ref="hero"
    class="hero"
    :class="{ intro: introDelay !== null }"
    :style="{ '--intro-delay': `${introDelay ?? 0}ms` }"
  >
    <div class="motes" aria-hidden="true">
      <span v-for="(m, i) in motes" :key="i" class="mote" :style="m" />
    </div>
    <template v-if="floral">
      <WeddingFlorals class="corner corner-l" />
      <WeddingFlorals class="corner corner-r" :seed="1" flip />
    </template>
    <div class="container hero-inner">
      <div class="text">
        <p class="eyebrow step" :style="step(0)">{{ t('hero.invite') }}</p>
        <WeddingOrnament :motif="w.theme.motif" kind="flower" class="step draw" :style="step(1)" />
        <h1 class="names">
          <span class="name step" :style="step(2)">{{ w.names[locale].partner1 }}</span>
          <span class="and step" :style="step(3)">{{ t('hero.and') }}</span>
          <span class="name step" :style="step(4)">{{ w.names[locale].partner2 }}</span>
        </h1>
        <p class="names-alt step" :lang="other" :style="step(5)">
          {{ w.names[other].partner1 }} &amp; {{ w.names[other].partner2 }}
        </p>
        <div v-if="hasParents || photos.partner1 || photos.partner2" class="parents step" :style="step(5)">
          <div v-for="n in ([1, 2] as const)" :key="n">
            <figure v-if="photos[`partner${n}`]" class="polaroid">
              <span class="print"><img :src="photos[`partner${n}`]" :style="cropStyle(w.partnerPositions?.[`partner${n}`], w.partnerZooms?.[`partner${n}`])" alt="" width="240" height="240" loading="lazy"></span>
              <figcaption>{{ w.names[locale][`partner${n}`] }}</figcaption>
            </figure>
            <p v-if="hasParents">
              <span class="parents-label">{{ t('hero.parentsOf', { name: w.names[locale][`partner${n}`] }) }}</span>
              {{ w.names[locale][`parents${n}`] }}
            </p>
          </div>
        </div>
        <WeddingOrnament :motif="w.theme.motif" class="step draw" :style="step(6)" />
        <div v-if="floral || ruby" class="date-block step" :style="step(7)">
          <p class="db-month">{{ dateParts.month }}</p>
          <p class="db-row"><span>{{ dateParts.weekday }}</span><span class="db-day">{{ dateParts.day }}</span><span>{{ dateParts.year }}</span></p>
          <p class="time tabular">{{ data.display[locale].time }}</p>
        </div>
        <template v-else>
          <p class="date step" :style="step(7)">{{ data.display[locale].date }}</p>
          <p class="time tabular step" :style="step(7)">{{ data.display[locale].time }}</p>
        </template>
        <p v-if="w.content[locale].message" class="message step" :style="step(8)">{{ w.content[locale].message }}</p>
        <div class="cta step" :style="step(9)">
          <a href="#rsvp" class="btn btn-primary">{{ t('hero.rsvp') }}</a>
          <a href="#schedule" class="btn btn-outline">{{ t('hero.details') }}</a>
        </div>
      </div>
      <div v-if="w.coverImage" class="photo step-photo">
        <span class="halo" aria-hidden="true" />
        <WeddingFlorals v-if="ruby" variant="garland" class="garland garland-top" />
        <span class="frame">
          <img :src="w.coverImage" :style="{ objectPosition: w.coverPosition }" :alt="`${w.names[locale].partner1} & ${w.names[locale].partner2}`" width="800" height="1000" fetchpriority="high">
        </span>
        <WeddingFlorals v-if="ruby" variant="garland" flip :seed="1" class="garland garland-bottom" />
      </div>
    </div>
    <a href="#schedule" class="scroll-cue" :aria-label="t('hero.details')">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </a>
  </section>
</template>

<style scoped>
/* clip, not hidden: hidden would make the hero a scroll container and freeze the photo's scroll-linked parallax */
.hero { position: relative; overflow: clip; padding-block: var(--space-7) var(--space-8); }
.hero-inner { position: relative; display: grid; gap: var(--space-7); align-items: center; }
.text { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--space-3); }
.eyebrow { text-transform: uppercase; letter-spacing: 0.24em; font-size: 0.78rem; color: var(--c-accent-ink); }
:lang(km) .eyebrow { letter-spacing: 0.04em; text-transform: none; font-size: 0.95rem; }
.names { display: flex; flex-direction: column; align-items: center; gap: var(--space-1); font-size: clamp(2.6rem, 10vw, 4.4rem); color: var(--c-text); }
:lang(km) .names { font-size: clamp(2.1rem, 8.5vw, 3.6rem); }
.and { font-size: 0.45em; font-style: italic; color: var(--c-accent-ink); }
.names-alt { font-family: var(--font-serif); font-size: 1.2rem; color: var(--c-muted); }
/* Wider than the text column on phones (nearly edge to edge), so the two Polaroids can be as big as possible */
.parents { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); width: min(calc(100vw - 1.25rem), 36rem); margin-top: var(--space-2); text-align: center; white-space: pre-line; }
/* Each partner's portrait as a Polaroid print: white card, deeper bottom edge with the name, tilted towards each other */
.polaroid {
  width: min(100%, 13rem); margin: 0 auto var(--space-4); padding: 8px 8px 0;
  background: #fffdf9; border-radius: 2px; rotate: -3deg;
  transition: transform 0.2s ease-out;
  box-shadow: 0 12px 24px -12px rgb(40 30 20 / 0.45), 0 1px 3px rgb(40 30 20 / 0.15);
}
.parents > :nth-child(2) .polaroid { rotate: 3deg; }
.print { display: block; aspect-ratio: 1; overflow: hidden; outline: 1px solid rgb(0 0 0 / 0.06); outline-offset: -1px; }
.print img { width: 100%; height: 100%; object-fit: cover; }
.polaroid figcaption { padding: 0.35rem 0.25rem 0.6rem; font-family: var(--font-script); font-size: 1.15rem; line-height: 1.3; color: #3a3330; white-space: normal; }
.polaroid figcaption:lang(km) { font-family: var(--font-serif); font-size: 0.95rem; }
.parents-label { display: block; font-size: 0.8rem; letter-spacing: 0.04em; color: var(--c-accent-ink); }
.date { font-family: var(--font-serif); font-size: 1.4rem; color: var(--c-text); }
.time { font-size: 1rem; color: var(--c-muted); margin-top: calc(-1 * var(--space-2)); }
.message { max-width: 34rem; margin-top: var(--space-3); color: var(--c-text); white-space: pre-line; }
.cta { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-3); margin-top: var(--space-4); }
.photo {
  position: relative;
  width: min(100%, 420px);
  margin-inline: auto;
  padding: 10px;
  border: 1px solid var(--c-line);
  border-radius: 999px 999px var(--radius) var(--radius);
}
.frame { display: block; overflow: clip; border-radius: 999px 999px calc(var(--radius) - 11px) calc(var(--radius) - 11px); }
.photo img {
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  border-radius: inherit;
  outline: 1px solid rgb(0 0 0 / 0.06);
  outline-offset: -1px;
}

/* Floral style: flowers in the top corners, handwritten names, a ruled date, full-width photo with torn edges */
.corner { position: absolute; top: 0; width: min(64%, 360px); }
.corner-l { left: -6%; }
.corner-r { right: -10%; width: min(42%, 240px); }
.style-floral .hero { padding-top: clamp(9.5rem, 40vw, 14rem); }
.style-floral .hero-inner { grid-template-columns: 1fr; }
.style-floral .names { font-family: var(--font-script); font-size: clamp(3rem, 13vw, 5rem); line-height: 1.15; }
/* Room for Khmer marks above and below the letters */
.style-floral .names:lang(km) { line-height: 1.6; }
.style-floral .and { font-family: var(--font-serif); font-size: 0.32em; }
.date-block { display: flex; flex-direction: column; align-items: center; gap: var(--space-1); margin-block: var(--space-3); }
.db-month { font-family: var(--font-serif); font-weight: 600; letter-spacing: 0.24em; text-transform: uppercase; font-size: 0.85rem; }
.db-month:lang(km) { letter-spacing: 0.02em; font-size: 1rem; }
.db-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: var(--space-3); width: min(100%, 22rem); }
.db-row > span:not(.db-day) { padding-block: var(--space-1); border-block: 1px solid var(--c-text); font-size: 0.85rem; letter-spacing: 0.12em; text-transform: uppercase; }
.db-row > span:not(.db-day):lang(km) { letter-spacing: 0; }
.db-day { font-family: var(--font-script); font-size: 4rem; line-height: 1; color: var(--c-accent-large); }
.style-floral .photo {
  width: min(100vw, 46rem); max-width: none; margin-inline: calc(50% - min(50vw, 23rem));
  padding: 0; border: 0; border-radius: 0;
}
.style-floral .halo { display: none; }
.style-floral .frame,
.style-floral .photo img { border-radius: 0; outline: 0; }
.style-floral .frame {
  mask: var(--torn-top) top / 100% 18px no-repeat, linear-gradient(#000 0 0) center / 100% calc(100% - 34px) no-repeat, var(--torn-bottom) bottom / 100% 18px no-repeat;
}

/* Ruby style: a serif title, red handwritten names, the photo as a plain rectangle with flowers across its top and bottom edges, a ruled date */
.style-ruby .hero { padding-top: var(--space-7); }
.style-ruby .hero-inner { grid-template-columns: 1fr; }
.style-ruby .eyebrow { font-family: var(--font-serif); font-size: 1.7rem; letter-spacing: 0; text-transform: none; color: var(--c-text); }
.style-ruby .names { font-family: var(--font-script); font-weight: 400; font-size: clamp(3rem, 12vw, 4.4rem); line-height: 1.15; color: var(--c-secondary); }
.style-ruby .names:lang(km) { line-height: 1.6; }
.style-ruby .and { font-family: var(--font-serif); font-size: 0.32em; color: var(--c-text); }
.style-ruby .photo { width: min(100%, 22rem); padding: 0; border: 0; border-radius: 0; margin-block: var(--space-5); }
.style-ruby .halo { display: none; }
.style-ruby .frame, .style-ruby .photo img { border-radius: 0; outline: 0; }
.garland { position: absolute; left: 50%; width: 92%; translate: -50% 0; z-index: 1; pointer-events: none; }
.garland-top { top: -2.6rem; }
.garland-bottom { bottom: -2.6rem; }
.style-ruby .db-day { color: var(--c-secondary); }
.style-ruby .db-row > span:not(.db-day) { font-family: var(--font-script); text-transform: none; font-size: 1.6rem; letter-spacing: 0; border-color: var(--c-secondary); color: var(--c-secondary); }
.style-ruby .db-month { display: none; }

/* Emerald style: the portraits are oval cameos, a jade band between gold rules like the page's own frame */
/* The framed page is narrower than the screen, so the hero stays one column and the pair keeps within it */
.style-emerald .hero-inner { grid-template-columns: 1fr; }
.style-emerald .parents { width: 100%; }
.style-emerald .polaroid { width: min(100% - 1.5rem, 11rem); padding: 0; background: none; box-shadow: none; rotate: none; }
.style-emerald .parents > :nth-child(2) .polaroid { rotate: none; }
.style-emerald .print {
  aspect-ratio: 3 / 4; border-radius: 50%; outline: 0;
  box-shadow: 0 0 0 2px var(--c-accent), 0 0 0 8px var(--c-secondary), 0 0 0 9.5px var(--c-accent), 0 18px 28px -8px rgb(8 59 44 / 0.45);
}
.style-emerald .polaroid figcaption { padding: 1.25rem 0 0; font-family: var(--font-serif); font-size: 1.25rem; font-weight: 600; color: var(--c-secondary); }

/* Two columns from tablet portrait (e.g. 800px wide) upwards */
@media (min-width: 760px) {
  .hero { min-height: min(100dvh, 62rem); display: grid; align-items: center; }
  .hero-inner { grid-template-columns: 1.1fr 1fr; gap: var(--space-6); }
  .photo { order: 2; }
  :lang(km) .names { font-size: clamp(2.4rem, 6.5vw, 3.6rem); }
}

/* Entrance, played once as the envelope opens */
.intro .step {
  animation: rise 0.8s var(--ease-out) both;
  animation-delay: calc(var(--intro-delay) + var(--i) * 110ms);
}
.intro .step-photo {
  animation: settle 1.4s var(--ease-out) both;
  animation-delay: calc(var(--intro-delay) + 200ms);
}
.intro .draw :deep(path) {
  stroke-dasharray: 1;
  animation: draw 1.8s var(--ease-out) both;
  animation-delay: calc(var(--intro-delay) + var(--i) * 90ms + 150ms);
}
@keyframes rise { from { opacity: 0; transform: translate3d(0, 10px, 0); } }

/* Gold-foil names: a gold gradient clipped to the letters. The gradient is wider than the name, with a light
   streak in its middle that sits outside the name at rest; moving the gradient sweeps the streak across. */
@supports (background-clip: text) or (-webkit-background-clip: text) {
  .name {
    padding: 0.15em 0.12em; margin-block: -0.15em; /* the script's swashes stay inside the painted area */
    background: linear-gradient(105deg var(--oklch), var(--c-gold-deep) 0 40%, var(--c-gold) 46%, var(--c-gold-light) 50%, var(--c-gold) 54%, var(--c-gold-deep) 60% 100%) 100% 0 / 260% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  /* Khmer marks above and below the line stay inside the painted area too */
  .name:lang(km) { margin-block: 0; }
}
/* Soft warm light behind the names */
.names { position: relative; }
.names::before {
  content: ''; position: absolute; inset: -35% -25%; z-index: -1; pointer-events: none; mix-blend-mode: multiply;
  background: radial-gradient(closest-side, color-mix(in oklab, var(--c-gold-light) 70%, transparent), color-mix(in oklab, var(--c-gold-light) 25%, transparent) 55%, transparent);
}
.motes { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.mote {
  position: absolute; border-radius: 50%; opacity: 0.55;
  background: radial-gradient(circle, #fff 0 25%, var(--c-gold-light) 45%, transparent 70%);
  box-shadow: 0 0 8px 2px color-mix(in oklab, var(--c-gold-light) 60%, transparent);
}
@media (prefers-reduced-motion: no-preference) {
  .name { animation: shine 9s ease-in-out 2.5s infinite; }
  /* As the envelope opens, each name is written in from left to right, then catches the light */
  .intro .name.step {
    animation: write 1.5s cubic-bezier(0.45, 0, 0.25, 1) both, shine 9s ease-in-out infinite;
    animation-delay: calc(var(--intro-delay) + var(--i) * 160ms), calc(var(--intro-delay) + 2.2s);
  }
  .mote { animation: float linear infinite; }
}
@keyframes write { from { clip-path: inset(-30% 100% -30% -10%); } to { clip-path: inset(-30% -10% -30% -10%); } }
@keyframes shine { 0% { background-position: 100% 0; } 25%, 100% { background-position: 0 0; } }
@keyframes float {
  0% { transform: translate3d(0, 0, 0); opacity: 0; }
  20% { opacity: 0.7; }
  50% { transform: translate3d(10px, -60px, 0); opacity: 0.35; }
  80% { opacity: 0.75; }
  100% { transform: translate3d(-6px, -120px, 0); opacity: 0; }
}
@keyframes settle { from { opacity: 0; transform: scale(0.96); } }
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }

/* Looping touches */
.halo {
  position: absolute; inset: -7px; pointer-events: none;
  border: 1px solid var(--c-accent); border-radius: inherit; opacity: 0.25;
}
.scroll-cue {
  position: absolute; left: 50%; bottom: var(--space-4); translate: -50% 0;
  display: grid; place-items: center; width: 44px; height: 44px; color: var(--c-accent-ink);
  transition: scale 0.12s var(--ease-out);
}
.scroll-cue:active { scale: 0.97; }
@media (prefers-reduced-motion: no-preference) {
  .text > :deep(.flower g) { transform-box: fill-box; transform-origin: 50% 95%; animation: sway 6s ease-in-out infinite; }
  .scroll-cue svg { animation: bob 2.2s ease-in-out infinite; }
}
@keyframes sway { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
@keyframes bob { 0%, 100% { transform: translateY(0); opacity: 0.6; } 50% { transform: translateY(6px); opacity: 1; } }

/* Scroll-linked parallax where the browser supports scroll-driven animations; others stay static */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .photo img { animation: drift linear both; animation-timeline: view(); }
  }
}
/* Zoomed slightly so the drift never shows an edge inside the frame */
@keyframes drift { from { transform: scale(1.1) translateY(-4%); } to { transform: scale(1.1) translateY(4%); } }
/* Floral: a stronger parallax, the photo moving at about half the scroll speed inside its torn frame */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .style-floral .photo img { animation-name: parallax; }
  }
}
@keyframes parallax { from { transform: scale(1.28) translateY(-11%); } to { transform: scale(1.28) translateY(11%); } }
</style>
