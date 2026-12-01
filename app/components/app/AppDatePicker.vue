<script setup lang="ts">
// A calendar in the site's own look, in place of the browser's date box. The value is "YYYY-MM-DD", like <input type="date">.
// Days are counted in UTC so no time zone can move them by one.
const model = defineModel<string>({ default: '' })
const props = defineProps<{ id?: string, placeholder?: string }>()
const { t, locale } = useI18n()
const km = computed(() => locale.value === 'km')

const DAY = 86_400_000
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const parse = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : NaN)
const now = new Date()
const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())

// The day the keyboard is on, and so the month on show
const focusDay = ref(today)
const view = computed(() => { const d = new Date(focusDay.value); return { y: d.getUTCFullYear(), m: d.getUTCMonth() } })

const monthName = (m: number) => km.value ? KM_MONTHS[m]! : new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, m, 1))
const num = (n: number) => km.value ? kmDigits(n) : String(n)
const title = computed(() => `${monthName(view.value.m)} ${num(view.value.y)}`)
// Sunday first, as in Cambodia
const weekdays = computed(() => km.value ? KM_WEEKDAYS_SHORT : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'])
const longDate = (ms: number) => {
  const d = new Date(ms)
  return km.value ? `${KM_WEEKDAYS[d.getUTCDay()]} ${kmDigits(d.getUTCDate())} ${KM_MONTHS[d.getUTCMonth()]} ${kmDigits(d.getUTCFullYear())}`
    : new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(ms)
}
// Six weeks from the Sunday on or before the 1st, so the grid never changes height
const weeks = computed(() => {
  const first = Date.UTC(view.value.y, view.value.m, 1)
  const start = first - new Date(first).getUTCDay() * DAY
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => start + (w * 7 + d) * DAY))
})
const inMonth = (ms: number) => new Date(ms).getUTCMonth() === view.value.m

const pop = ref<HTMLElement>()
const grid = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const { open, sheet, style, show: showPopup, hide: close } = useAnchoredPopup(trigger, pop)
function focusGrid() { nextTick(() => grid.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true })) }
async function show() {
  const v = parse(model.value)
  focusDay.value = Number.isNaN(v) ? today : v
  await showPopup()
  focusGrid()
}
function pick(ms: number) {
  if (ms < today) return
  model.value = iso(ms)
  close()
}
function shiftMonth(n: number) {
  const d = new Date(focusDay.value)
  // Same day of the month, or the month's last day when it's shorter
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate()
  focusDay.value = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last))
}
function onKey(e: KeyboardEvent) {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
  if (step) focusDay.value += step * DAY
  else if (e.key === 'PageUp') shiftMonth(-1)
  else if (e.key === 'PageDown') shiftMonth(1)
  else if (e.key === 'Home') focusDay.value -= new Date(focusDay.value).getUTCDay() * DAY
  else if (e.key === 'End') focusDay.value += (6 - new Date(focusDay.value).getUTCDay()) * DAY
  else return
  e.preventDefault()
  focusGrid()
}
</script>

<template>
  <div class="dp">
    <button
      :id="props.id" ref="trigger" type="button" class="dp-trigger" :class="{ empty: !model }"
      aria-haspopup="dialog" :aria-expanded="open" @click="open ? close() : show()"
    >
      <span>{{ model ? longDate(parse(model)) : (props.placeholder ?? '') }}</span>
      <WeddingIcon name="calendar" />
    </button>
    <Teleport to="body">
      <div v-if="open && sheet" class="dp-backdrop" aria-hidden="true" />
      <Transition name="dp">
      <div v-if="open" ref="pop" class="dp-pop" :class="{ sheet }" :style="style" role="dialog" :aria-label="title" @keydown.esc.stop="close()">
        <div class="dp-head">
          <button type="button" class="dp-nav" :aria-label="t('datePicker.prev')" @click="shiftMonth(-1)">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          <p class="dp-title" aria-live="polite">{{ title }}</p>
          <button type="button" class="dp-nav" :aria-label="t('datePicker.next')" @click="shiftMonth(1)">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
        </div>
        <table ref="grid" class="dp-grid" role="grid" :aria-label="title" @keydown="onKey">
          <thead>
            <tr><th v-for="w in weekdays" :key="w" scope="col">{{ w }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(wk, i) in weeks" :key="i">
              <td v-for="d in wk" :key="d">
                <button
                  type="button" class="dp-day"
                  :class="{ out: !inMonth(d), today: d === today }"
                  :tabindex="d === focusDay ? 0 : -1" :disabled="d < today"
                  :aria-pressed="iso(d) === model" :aria-label="longDate(d)"
                  @click="pick(d)" @focus="focusDay = d"
                >
                  {{ num(new Date(d).getUTCDate()) }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="dp-foot">
          <button type="button" class="dp-link" @click="pick(today)">{{ t('datePicker.today') }}</button>
          <button v-if="model" type="button" class="dp-link" @click="model = ''; close()">{{ t('datePicker.clear') }}</button>
        </div>
      </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.dp { position: relative; }
.dp-trigger {
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); width: 100%; height: 3rem;
  padding: 0 var(--space-3); border: 1px solid var(--c-line); border-radius: var(--radius); background: var(--c-surface);
  color: var(--c-text); font: inherit; text-align: left; cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;
}
.dp-trigger.empty span { color: var(--c-muted); }
.dp-trigger .icon { flex: none; color: var(--c-secondary); }
.dp-trigger:focus-visible, .dp-trigger[aria-expanded='true'] { outline: none; border-color: var(--c-secondary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--c-secondary) 18%, transparent); }

.dp-pop {
  position: fixed; z-index: 1000; width: 20rem; padding: var(--space-3);
  border-radius: var(--radius-lg); background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line-soft), 0 16px 40px -12px rgb(0 0 0 / 0.3);
  transform-origin: top left;
}
.dp-enter-active, .dp-leave-active { transition: opacity 0.16s var(--ease-out), scale 0.16s var(--ease-out), translate 0.25s var(--ease-out); }
.dp-enter-from, .dp-leave-to { opacity: 0; scale: 0.96; }
/* Phones: a sheet along the bottom of the screen, over a dimmed page */
.dp-pop.sheet { inset: auto 0 0; width: auto; padding: var(--space-4) var(--space-4) max(var(--space-4), env(safe-area-inset-bottom)); border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
.dp-pop.sheet.dp-enter-from, .dp-pop.sheet.dp-leave-to { scale: 1; translate: 0 100%; }
.dp-backdrop { position: fixed; inset: 0; z-index: 999; background: rgb(51 43 41 / 0.4); }

.dp-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-2); }
.dp-title { margin: 0; font-family: var(--font-serif); font-size: 1.1rem; font-weight: 600; }
.dp-nav { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 50%; background: none; color: var(--c-text); cursor: pointer; transition: background-color 0.2s; }
.dp-nav svg { width: 16px; height: 16px; }

.dp-grid { width: 100%; border-collapse: collapse; table-layout: fixed; }
.dp-grid th { padding-bottom: var(--space-1); font-size: 0.7rem; font-weight: 600; color: var(--c-muted); text-align: center; }
.dp-grid td { padding: 1px; text-align: center; }
.dp-day {
  width: 100%; aspect-ratio: 1; max-height: 40px; border: 0; border-radius: 50%; background: none; color: var(--c-text);
  font: inherit; font-size: 0.9rem; font-variant-numeric: tabular-nums; cursor: pointer; transition: background-color 0.15s, color 0.15s, scale 0.15s;
}
.dp-day.out { color: var(--c-muted); opacity: 0.6; }
.dp-day.today { box-shadow: 0 0 0 1px var(--c-secondary) inset; font-weight: 600; }
.dp-day[aria-pressed='true'] { background: var(--c-secondary); color: var(--c-on-secondary); opacity: 1; }
.dp-day:disabled { opacity: 0.3; cursor: default; }
.dp-day:active:not(:disabled) { scale: 0.92; }
.dp-day:focus-visible, .dp-nav:focus-visible, .dp-link:focus-visible { outline: 2px solid var(--c-secondary); outline-offset: 1px; }
@media (hover: hover) {
  .dp-nav:hover, .dp-day:not(:disabled, [aria-pressed='true']):hover { background: color-mix(in oklab, var(--c-secondary) 10%, transparent); }
  .dp-trigger:hover { border-color: color-mix(in oklab, var(--c-secondary) 50%, var(--c-line)); }
}

.dp-foot { display: flex; justify-content: space-between; margin-top: var(--space-2); padding-top: var(--space-2); border-top: 1px solid var(--c-line-soft); }
.dp-link { min-height: 36px; padding: 0 var(--space-2); border: 0; border-radius: var(--radius); background: none; color: var(--c-secondary); font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
</style>
