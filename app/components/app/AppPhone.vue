<script setup lang="ts">
// An iPhone showing a live page: the page is laid out at a real iPhone's size (390 × 844) and scaled to the
// frame, whose width is --phone-w (18rem by default). bar/ink colour the status bar to match the page.
defineProps<{ src: string, title: string, bar: string, ink: string, loading?: boolean, lazy?: boolean }>()
const emit = defineEmits<{ load: [] }>()
const frame = ref<HTMLIFrameElement>()
defineExpose({ frame })
</script>

<template>
  <div class="phone">
    <div class="screen">
      <!-- Laid out at a real iPhone's size (390 × 844), then scaled to the frame -->
      <div class="viewport">
        <div class="status" :style="{ background: bar, color: ink }" aria-hidden="true">
          <span class="clock">9:41</span>
          <svg class="status-icons" viewBox="0 0 70 13" fill="currentColor">
            <rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="6" width="3" height="6" rx="1" /><rect x="10" y="3.5" width="3" height="8.5" rx="1" /><rect x="15" y="1" width="3" height="11" rx="1" />
            <path d="M31 3.2a9.5 9.5 0 0 1 12.6 0l-1.3 1.4a7.6 7.6 0 0 0-10 0zM33.4 5.8a6 6 0 0 1 7.8 0l-1.3 1.4a4.1 4.1 0 0 0-5.2 0zM35.8 8.4a2.4 2.4 0 0 1 3 0L37.3 10z" />
            <rect x="47.5" y="1" width="20" height="10.5" rx="3" fill="none" stroke="currentColor" opacity="0.45" /><rect x="49.5" y="3" width="14" height="6.5" rx="1.5" /><path d="M68.8 4.5v3.5a1.8 1.8 0 0 0 0-3.5z" opacity="0.45" />
          </svg>
        </div>
        <span class="island" aria-hidden="true" />
        <iframe ref="frame" :src="src" :title="title" :loading="lazy ? 'lazy' : undefined" @load="emit('load')" />
        <span class="home-bar" aria-hidden="true" />
        <span v-if="loading" class="loading" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* An iPhone: titanium frame with side buttons, black border, Dynamic Island, status bar and home bar.
   The screen holds the real sample invitation laid out at 390 × 844 and scaled down to fit. */
.phone {
  --w: var(--phone-w, 18rem); --rim: 0.45rem; position: relative; width: var(--w); padding: var(--rim); border-radius: 3.1rem;
  background: linear-gradient(140deg var(--oklch), #6f6a76 0%, #2a2630 18%, #17141b 50%, #2a2630 82%, #77727e 100%);
  box-shadow:
    0 0 0 1px rgb(0 0 0 / 0.6), inset 0 0 0 1px rgb(255 255 255 / 0.18),
    0 40px 70px -30px rgb(45 22 64 / 0.6), 0 18px 30px -18px rgb(0 0 0 / 0.35);
}
/* Side buttons: power on the right; action and volume on the left */
.phone::before, .phone::after { content: ''; position: absolute; width: 3px; border-radius: 2px; background: linear-gradient(90deg var(--oklch), #2a2630, #77727e); }
.phone::before { right: -3px; top: 27%; height: 12%; }
.phone::after { left: -3px; top: 17%; height: 4%; box-shadow: 0 3.4rem 0 #4a4550, 0 6.6rem 0 #4a4550; height: 2.6rem; }
.screen {
  position: relative; width: 100%; aspect-ratio: 390 / 844; overflow: hidden; background: #000;
  border-radius: calc(3.1rem - var(--rim)); box-shadow: 0 0 0 0.3rem #050407;
}
/* A faint glass reflection across the screen */
.screen::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(115deg, rgb(255 255 255 / 0.1) 0%, transparent 32%); }
.viewport { position: absolute; top: 0; left: 0; width: 390px; height: 844px; transform-origin: 0 0; scale: calc((var(--w) - 2 * var(--rim)) / 390px); }
.status { position: absolute; inset: 0 0 auto; height: 50px; display: flex; justify-content: space-between; align-items: center; padding: 6px 30px 0 44px; font: 600 16px/1 system-ui, -apple-system, sans-serif; }
.status-icons { width: 70px; height: 13px; }
.island { position: absolute; top: 11px; left: 50%; translate: -50% 0; width: 122px; height: 35px; border-radius: 20px; background: #000; }
.viewport iframe { position: absolute; top: 50px; left: 0; width: 390px; height: 794px; border: 0; background: #fff; }
.home-bar { position: absolute; bottom: 8px; left: 50%; translate: -50% 0; width: 134px; height: 5px; border-radius: 3px; background: rgb(0 0 0 / 0.55); pointer-events: none; }
.loading { position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgb(255 255 255 / 0.7) 50%, transparent 70%) 0 0 / 200% 100%, var(--c-bg); }
@media (prefers-reduced-motion: no-preference) { .loading { animation: shimmer 1.2s linear infinite; } }
@keyframes shimmer { to { background-position: -200% 0, 0 0; } }
</style>
