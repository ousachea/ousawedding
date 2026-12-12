<script setup lang="ts">
// variant: a design of its own on top of the style (ELEMENT_VARIANTS.envelope); '' = the style's own
defineProps<{ monogram: string, motif: Motif, guestName?: string, variant?: EnvelopeVariant | '' }>()
// `revealing` fires as the invitation starts to show, with how long until it is fully visible
const emit = defineEmits<{ opened: [], revealing: [delayMs: number] }>()
const { t } = useI18n()

// Without JavaScript the envelope can't open, so never show it. Rendered in <head> so the
// client never builds the <style> as a live element.
useHead({ noscript: [{ innerHTML: '<style>.envelope-overlay{display:none!important}</style>' }] })

// 'closed' → 'opening' (animation) → 'gone'
const state = ref<'closed' | 'opening' | 'gone'>('closed')
const sealButton = ref<HTMLButtonElement>()

// Stop the page behind from scrolling. iOS Safari ignores overflow: hidden on the page, so the body is
// pinned in place instead. The invitation always opens at the top, on the cover: the browser's own
// restore-where-you-were (after a reload) is turned off, and the page goes back to the top when it opens.
function lockScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  window.scrollTo({ top: 0, behavior: 'instant' })
  document.documentElement.style.overflow = 'hidden'
  Object.assign(document.body.style, { position: 'fixed', top: '0', left: '0', right: '0', overflow: 'hidden' })
}
function unlockScroll() {
  document.documentElement.style.removeProperty('overflow')
  for (const p of ['position', 'top', 'left', 'right', 'overflow']) document.body.style.removeProperty(p)
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function finish() {
  if (state.value === 'closed') emit('revealing', 0)
  if (state.value !== 'gone') unlockScroll()
  state.value = 'gone'
  emit('opened')
}

function open() {
  if (state.value !== 'closed') return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish()
  state.value = 'opening'
  // The letter is out and in front by 2.05s and stays long enough to read its line, then the envelope fades
  // At 4.4s the letter and envelope leave and the backdrop dissolves into the page, whose intro starts beneath it
  emit('revealing', 4400)
  setTimeout(finish, 5300)
}

function skip() {
  finish()
}

onMounted(() => {
  lockScroll()
  sealButton.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => { if (state.value !== 'gone') unlockScroll() })
</script>

<template>
  <div
    v-if="state !== 'gone'"
    class="envelope-overlay"
    :class="[state, variant && `variant-${variant}`]"
    role="dialog"
    aria-modal="true"
    :aria-label="t('envelope.label')"
    @keydown.esc="skip"
  >
    <div class="stage">
      <div class="envelope">
        <div class="back" />
        <div class="letter">
          <WeddingOrnament :motif="motif" kind="flower" />
          <span class="letter-mono">{{ monogram }}</span>
          <!-- The guest's name on the letter too, read as it rises out of the envelope -->
          <p v-if="guestName" class="letter-guest">{{ t('envelope.dear', { name: guestName }) }}</p>
          <p class="invite">{{ t('envelope.invite') }}</p>
        </div>
        <div class="pocket">
          <WeddingOrnament :motif="motif" kind="corner" class="corner-l" />
          <WeddingOrnament :motif="motif" kind="corner" class="corner-r" />
        </div>
        <!-- Postage design: a stamp with the monogram, cancelled by a round postmark -->
        <template v-if="variant === 'stamp'">
          <span class="stamp" aria-hidden="true"><span>{{ monogram }}</span></span>
          <svg class="postmark" viewBox="0 0 120 60" aria-hidden="true">
            <circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" stroke-width="2" />
            <circle cx="30" cy="30" r="18" fill="none" stroke="currentColor" stroke-width="1" />
            <path d="M58 18q8-5 16 0t16 0 16 0M58 30q8-5 16 0t16 0 16 0M58 42q8-5 16 0t16 0 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </template>
        <div class="flap">
          <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 2 L50 56 L97 2" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" />
          </svg>
        </div>
        <!-- Ribbon design: a band tied round the envelope, under the seal that holds it -->
        <span v-if="variant === 'ribbon'" class="ribbon" aria-hidden="true" />
        <button ref="sealButton" type="button" class="seal" :aria-label="t('envelope.open')" @click="open">
          <span class="seal-mono">{{ monogram }}</span>
        </button>
      </div>

      <p class="for-guest">{{ guestName ? t('envelope.for', { name: guestName }) : '' }}</p>

      <div class="actions">
        <button type="button" class="btn btn-primary" @click="open">{{ t('envelope.open') }}</button>
        <button type="button" class="btn btn-ghost skip" @click="skip">{{ t('envelope.skip') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.envelope-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  display: grid;
  /* `safe` + scroll: on very short screens start at the top instead of clipping it */
  place-items: safe center;
  overflow-y: auto;
  /* Scrolling inside the envelope screen (very short screens) never carries on to the page behind */
  overscroll-behavior: contain;
  padding: max(1rem, env(safe-area-inset-top)) 1rem max(1rem, env(safe-area-inset-bottom));
  background:
    radial-gradient(circle at 50% 40%, color-mix(in oklab, var(--c-accent) 10%, transparent), transparent 60%),
    var(--paper),
    var(--c-bg);
  transition: opacity 0.8s ease-in-out 4.5s;
}
.envelope-overlay.opening { opacity: 0; pointer-events: none; }

.stage {
  /* Also fit the height: envelope (w × 5/7) plus room for the rising letter, the text and the buttons */
  --fit-h: max(240px, (100dvh - 13rem) * 0.98);
  --w: min(86vw, 420px, var(--fit-h));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-5);
  /* The letter (82% of the envelope's height) rises half its height, ~41% of the envelope, above it */
  padding-top: calc(var(--w) * 5 / 7 * 0.42);
}

.envelope {
  position: relative;
  animation: float 5s ease-in-out infinite;
  width: var(--w);
  aspect-ratio: 7 / 5;
  perspective: 1200px;
  /* Ornaments and the flap line draw in currentColor */
  color: var(--c-gold);
}

.back, .pocket, .flap { position: absolute; inset: 0; border-radius: 6px; }
.back {
  background: color-mix(in oklab, var(--c-secondary) 80%, #000);
  box-shadow: var(--shadow);
}

.letter {
  position: absolute;
  inset: 8% 7% 10%;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* The whole letter comes out now, so its content sits in the middle */
  justify-content: center;
  padding: 6% 10%;
  gap: var(--space-1);
  text-align: center;
  background: var(--c-surface);
  border: 1px solid color-mix(in oklab, var(--c-gold) 70%, transparent);
  outline: 1px solid color-mix(in oklab, var(--c-gold) 45%, transparent);
  outline-offset: -5px;
  border-radius: 4px;
}
.letter-mono { font-family: var(--font-serif); font-size: 1.6rem; color: var(--c-gold-deep); letter-spacing: 0.08em; }
.letter-guest { font-family: var(--font-serif); font-size: clamp(1.4rem, 6vw, 1.7rem); font-weight: 600; line-height: 1.3; color: var(--c-gold-deep); text-wrap: balance; }
.opening .letter { animation: letter-out 1.6s var(--ease-out) 0.45s both, letter-away 0.8s cubic-bezier(0.5, 0, 0.75, 0) 4.4s forwards; }
.opening .envelope { animation: envelope-away 0.7s cubic-bezier(0.5, 0, 0.75, 0) 4.4s forwards; }
/* Once read, the letter drifts toward the guest and fades while the envelope sinks away beneath it */
@keyframes letter-away {
  from { transform: translateY(1.2%) scale(1.08); z-index: 6; box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.35); }
  to { transform: translateY(-4%) scale(1.22); z-index: 6; opacity: 0; filter: blur(4px); box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0); }
}
@keyframes envelope-away { to { transform: translateY(14%) scale(0.92); opacity: 0; } }
/* Dips, slides all the way out of the pocket (its bottom sits at 90% of the envelope, ~110% of its own
   height), then comes round in front and settles centred on the envelope, a little larger
   (it spans 8%–90% of the envelope, so 1.2% down puts its middle on the envelope's) */
@keyframes letter-out {
  0% { transform: translateY(0); }
  8% { transform: translateY(3%); animation-timing-function: cubic-bezier(0.3, 0, 0.2, 1); }
  45% { transform: translateY(-112%); z-index: 2; box-shadow: none; }
  46% { z-index: 6; }
  100% { transform: translateY(1.2%) scale(1.08); z-index: 6; box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.35); }
}
/* Each style opens its own way (the page's style-* class is around the envelope). All end in the same
   pose as letter-out, centred and in front, so the reading pause and letter-away are shared. */
.style-floral .opening .letter { animation: letter-drift 1.8s var(--ease-out) 0.45s both, letter-away 0.8s cubic-bezier(0.5, 0, 0.75, 0) 4.4s forwards; }
/* Floats out swaying like a petal */
@keyframes letter-drift {
  0% { transform: translateY(0) rotate(0); }
  40% { transform: translateY(-112%) rotate(-4deg); z-index: 2; box-shadow: none; }
  41% { z-index: 6; }
  65% { transform: translateY(-40%) rotate(3deg) scale(1.04); z-index: 6; }
  82% { transform: translateY(-6%) rotate(-1.5deg) scale(1.07); z-index: 6; }
  100% { transform: translateY(1.2%) rotate(0) scale(1.08); z-index: 6; box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.35); }
}

/* Ruby: a plain white letter, as on the invitation's white paper */
.style-ruby .letter { background: #fff; }

/* The seal bursts, the letter shoots up and drops in front with a small bounce */
.style-ruby .opening .seal { animation: seal-burst 0.45s cubic-bezier(0.3, 0, 0.2, 1) forwards; }
@keyframes seal-burst {
  40% { transform: scale(1.3) rotate(-8deg); opacity: 1; }
  100% { transform: scale(1.8) rotate(25deg); opacity: 0; filter: blur(3px); }
}
.style-ruby .opening .letter { animation: letter-bounce 1.5s linear 0.4s both, letter-away 0.8s cubic-bezier(0.5, 0, 0.75, 0) 4.4s forwards; }
@keyframes letter-bounce {
  0% { transform: translateY(0); animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1); }
  38% { transform: translateY(-118%); z-index: 2; box-shadow: none; animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.4); }
  39% { z-index: 6; }
  72% { transform: translateY(5%) scale(1.08); z-index: 6; animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1); }
  86% { transform: translateY(-1.5%) scale(1.08); z-index: 6; animation-timing-function: ease-in-out; }
  100% { transform: translateY(1.2%) scale(1.08); z-index: 6; box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.35); }
}

/* Rises, then turns a full circle toward the guest as it comes forward, like a card being handed over */
.style-emerald .opening .letter { animation: letter-turn 1.9s var(--ease-out) 0.45s both, letter-away 0.8s cubic-bezier(0.5, 0, 0.75, 0) 4.4s forwards; }
@keyframes letter-turn {
  0% { transform: translateY(0) rotateY(0); }
  38% { transform: translateY(-112%) rotateY(0); z-index: 2; box-shadow: none; animation-timing-function: cubic-bezier(0.45, 0, 0.2, 1); }
  39% { z-index: 6; }
  100% { transform: translateY(1.2%) rotateY(360deg) scale(1.08); z-index: 6; box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.35); }
}

/* No flap: the envelope drops away from under the letter, which stays and grows into place */
.style-modern .opening .flap { transform: none; }
.style-modern .opening :is(.back, .pocket, .flap) { animation: env-drop 0.7s cubic-bezier(0.5, 0, 0.75, 0) 0.35s forwards; }
@keyframes env-drop { to { transform: translateY(70%); opacity: 0; } }
.style-modern .opening .letter { animation: letter-lift 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) 0.9s both, letter-away 0.8s cubic-bezier(0.5, 0, 0.75, 0) 4.4s forwards; }
@keyframes letter-lift {
  from { transform: translateY(0); z-index: 6; }
  to { transform: translateY(1.2%) scale(1.08); z-index: 6; box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.35); }
}

/* The line under the envelope makes way for the letter coming forward */
.opening .for-guest, .opening .actions { opacity: 0; transition: opacity 0.3s; }
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.pocket {
  z-index: 3;
  background: var(--c-secondary);
  clip-path: polygon(0 0, 50% 52%, 100% 0, 100% 100%, 0 100%);
  border: 1px solid var(--c-gold);
  /* A thin gold rule inside the edge */
  box-shadow: inset 0 0 0 5px var(--c-secondary), inset 0 0 0 6px color-mix(in oklab, var(--c-gold) 70%, transparent);
}
.pocket :deep(.ornament), .letter :deep(.ornament) { color: var(--c-gold); }
.corner-l, .corner-r { position: absolute; bottom: 8px; }
.corner-l { left: 8px; transform: rotate(-90deg); }
.corner-r { right: 8px; transform: rotate(180deg); }

.flap {
  z-index: 4;
  height: 60%;
  /* A shade lighter than the pocket so the flap's edges read */
  background: color-mix(in oklab, var(--c-secondary) 85%, #fff);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  transform-origin: top center;
  /* Presses in a little, then swings open; drops behind the letter halfway through the turn */
  transition: transform 0.6s cubic-bezier(0.4, -0.35, 0.2, 1), z-index 0s linear 0.3s;
}
.flap svg { position: absolute; inset: 0; width: 100%; height: 100%; color: var(--c-gold); }
.opening .flap { transform: rotateX(180deg); z-index: 1; }

.seal {
  position: absolute;
  z-index: 5;
  left: 50%;
  top: 60%;
  width: 76px;
  height: 76px;
  translate: -50% -50%;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  /* Gold foil: bright where the light hits, deeper at the rim */
  background:
    radial-gradient(circle at 35% 30% var(--oklch), var(--c-gold-light), var(--c-gold) 55%, var(--c-gold-deep));
  box-shadow:
    inset 0 0 0 4px color-mix(in oklab, var(--c-gold-deep) 35%, transparent),
    inset 0 0 0 5px color-mix(in oklab, var(--c-gold-light) 70%, transparent),
    0 0 0 3px color-mix(in oklab, var(--c-gold) 40%, transparent),
    0 6px 14px -4px rgb(0 0 0 / 0.45);
  overflow: hidden;
  transition: transform 0.2s var(--ease-out), opacity 0.3s;
}
/* A slow light sweep across the wax */
.seal::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 35%, rgb(255 255 255 / 0.28) 50%, transparent 65%);
  transform: translateX(-120%);
  animation: shine 4.5s ease-in-out 1s infinite;
  pointer-events: none;
}
@keyframes shine {
  0%, 60% { transform: translateX(-120%); }
  85%, 100% { transform: translateX(120%); }
}
@media (hover: hover) { .seal:hover { transform: scale(1.05); } }
.seal:active { transform: scale(1.02, 0.97); }
.seal-mono {
  font-family: var(--font-serif);
  font-size: 1rem;
  color: color-mix(in oklab, var(--c-gold-deep) 70%, #000);
  /* Pressed into the foil */
  text-shadow: 0 1px 0 color-mix(in oklab, var(--c-gold-light) 80%, transparent);
  letter-spacing: 0.04em;
  padding: 0 6px;
  text-align: center;
  line-height: 1.1;
}
.opening .seal { opacity: 0; transform: scale(0.8); }

/* The guest's name, filled in after load, so its line is reserved */
.for-guest { font-family: var(--font-serif); font-size: 1.25rem; font-style: italic; color: var(--c-accent-ink); min-height: 1.9em; text-align: center; }
.invite { margin: 0; font-family: var(--font-serif); font-size: clamp(0.8rem, calc(var(--w) * 0.036), 1.05rem); line-height: 1.45; color: var(--c-text); text-wrap: balance; }
.invite:lang(km) { font-size: clamp(0.72rem, calc(var(--w) * 0.032), 0.95rem); line-height: 1.75; }

@media (min-width: 700px) {
  .stage { --w: min(72vw, 560px, var(--fit-h)); }
  .seal { width: 96px; height: 96px; }
  .seal-mono { font-size: 1.25rem; }
  .letter-mono { font-size: 2.1rem; }
  .letter-guest { font-size: 2.1rem; }
  .for-guest { font-size: 1.5rem; }
}

/* Designs of their own, on top of any style and in its colours (after the styles, so they win) */

/* Wax seal: a deep, uneven blob of sealing-wax red (leaning to the style's main colour, so it belongs, but
   red enough to stand out on any envelope), the monogram pressed in; it cracks and falls away */
.variant-wax .seal {
  --wax: color-mix(in oklab, var(--c-secondary) 30%, #9b1b24);
  border-radius: 47% 53% 44% 56% / 55% 45% 55% 45%;
  background: radial-gradient(circle at 38% 32%, color-mix(in oklab, var(--wax) 60%, #fff), var(--wax) 45%, color-mix(in oklab, var(--wax) 60%, #000));
  box-shadow: inset 0 0 0 6px color-mix(in oklab, var(--wax) 75%, #000), inset 0 0 0 8px color-mix(in oklab, var(--wax) 75%, #fff), 0 6px 14px -4px rgb(0 0 0 / 0.5);
}
.variant-wax .seal::after { display: none; }
.variant-wax .seal-mono { color: color-mix(in oklab, var(--wax) 30%, #fff); text-shadow: 0 -1px 0 rgb(0 0 0 / 0.35); }
.variant-wax.opening .seal { animation: wax-crack 0.6s cubic-bezier(0.5, 0, 0.75, 0) forwards; }
@keyframes wax-crack {
  30% { transform: rotate(-6deg) scale(1.04); opacity: 1; }
  100% { transform: translateY(60%) rotate(14deg) scale(0.85); opacity: 0; }
}

/* Ribbon: a gold band round the middle; it slips off as the envelope opens */
.ribbon {
  position: absolute; z-index: 5; inset: 0;
  background:
    linear-gradient(90deg, transparent calc(50% - 9px), var(--c-gold) calc(50% - 9px) calc(50% + 9px), transparent calc(50% + 9px)),
    linear-gradient(transparent calc(60% - 9px), var(--c-gold) calc(60% - 9px) calc(60% + 9px), transparent calc(60% + 9px));
  box-shadow: 0 2px 6px -3px rgb(0 0 0 / 0.4);
  pointer-events: none; transition: opacity 0.3s, transform 0.4s var(--ease-out);
}
.opening .ribbon { opacity: 0; transform: translateY(12%); }

/* Postage: a perforated stamp with the monogram, and a postmark over its edge; corners make way */
.variant-stamp :is(.corner-l, .corner-r) { display: none; }
.stamp {
  position: absolute; z-index: 3; right: 6%; bottom: 9%; width: 18%; aspect-ratio: 4 / 5;
  display: grid; place-items: center; padding: 5px;
  /* The dotted outline over the paper's edge reads as perforations */
  /* Paper white even where the style's surface is see-through (Ruby) */
  --paper-white: color-mix(in oklab, var(--c-surface) 35%, #fff);
  background: var(--paper-white); outline: 3px dotted var(--paper-white); outline-offset: 1px;
  box-shadow: 0 2px 4px rgb(0 0 0 / 0.25);
}
.stamp span { display: grid; place-items: center; width: 100%; height: 100%; border: 1px solid var(--c-gold); color: var(--c-secondary); font-family: var(--font-serif); font-size: clamp(0.6rem, calc(var(--w) * 0.03), 0.95rem); text-align: center; background: color-mix(in oklab, var(--c-gold) 14%, var(--paper-white)); }
.postmark { position: absolute; z-index: 3; right: 14%; bottom: 20%; width: 26%; color: color-mix(in oklab, var(--c-surface) 75%, transparent); rotate: -12deg; pointer-events: none; }

.actions { display: flex; flex-direction: column; align-items: center; gap: var(--space-2); }
.skip { font-size: 0.85rem; color: var(--c-muted); }
</style>
