<script setup lang="ts">
// Which part of a cropped photo shows, as CSS object-position ("30% 50%") and a zoom: drag the photo inside its
// frame, or use the arrow keys. A photo only moves the way it sticks out of the frame; zoomed in, that is every way. The frame has the shape guests see, so what fits here fits there.
defineProps<{ src: string, label: string, oval?: boolean }>()
const model = defineModel<string>({ required: true })
const zoom = defineModel<number>('zoom', { required: true })
const { t } = useI18n()
const hintId = useId()

const point = () => model.value.split(' ').map(parseFloat) as [number, number]
const set = (p: number[]) => (model.value = p.map(v => `${Math.round(Math.min(Math.max(v, 0), 100) * 10) / 10}%`).join(' '))

function drag(e: PointerEvent) {
  const box = e.currentTarget as HTMLElement
  if (!box.hasPointerCapture(e.pointerId)) return
  const img = box.querySelector('img')!
  if (!img.naturalWidth) return
  // How far the photo sticks out of its frame each way; dragging that far moves it from one end to the other
  const scale = Math.max(img.clientWidth / img.naturalWidth, img.clientHeight / img.naturalHeight)
  const spare = [img.naturalWidth * scale * zoom.value - img.clientWidth, img.naturalHeight * scale * zoom.value - img.clientHeight]
  const moved = [e.movementX, e.movementY]
  set(point().map((v, i) => (spare[i]! > 1 ? v - moved[i]! / spare[i]! * 100 : v)))
}
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }
function nudge(e: KeyboardEvent) {
  const by = KEYS[e.key]
  if (!by) return
  e.preventDefault()
  set(point().map((v, i) => v + by[i]!))
}
</script>

<template>
  <div class="position">
    <div
      class="crop" :class="{ oval }" role="group" tabindex="0" :aria-label="label" :aria-describedby="hintId"
      @pointerdown="($event.currentTarget as HTMLElement).setPointerCapture($event.pointerId)" @pointermove="drag" @keydown="nudge"
    >
      <img :src="src" alt="" draggable="false" :style="cropStyle(model, zoom)">
    </div>
    <div class="side">
      <p :id="hintId" class="hint">{{ t('admin.couple.positionHint') }}</p>
      <label class="zoom">
        <span>{{ t('admin.couple.zoom') }}</span>
        <input v-model.number="zoom" type="range" min="1" max="3" step="0.05" :aria-valuetext="`${Math.round(zoom * 100)}%`">
      </label>
      <button v-if="model !== '50% 50%' || zoom !== 1" type="button" class="btn btn-ghost btn-sm" @click="model = '50% 50%'; zoom = 1">{{ t('admin.couple.positionReset') }}</button>
    </div>
  </div>
</template>

<style scoped>
.position { display: flex; align-items: center; gap: var(--space-4); }
.crop { flex: none; width: 9rem; aspect-ratio: 1; overflow: hidden; border-radius: 4px; cursor: grab; touch-action: none; user-select: none; box-shadow: 0 0 0 3px var(--c-surface), 0 0 0 4px var(--c-line); }
.crop.oval { aspect-ratio: 3 / 4; border-radius: 50%; }
.crop:active { cursor: grabbing; }
.crop:focus-visible { outline: 2px solid var(--c-secondary); outline-offset: 6px; }
.crop img { display: block; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.zoom { display: flex; align-items: center; gap: var(--space-2); width: 100%; min-height: 44px; font-size: 0.9rem; font-weight: 500; }
.zoom input { flex: 1; min-width: 0; accent-color: var(--c-secondary); }
.side { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2); min-width: 0; }
</style>
