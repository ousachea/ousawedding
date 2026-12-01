<script setup lang="ts" generic="T extends string">
// A select in the site's own look: a list that opens under the field (a sheet on phones), with the
// ARIA listbox keys: arrows, Home/End, Enter or Space to pick, Esc to close. Options can draw extra
// content (a swatch) through the `option` slot, which the field also uses for the chosen one.
const model = defineModel<T>({ required: true })
const props = defineProps<{ id?: string, options: { value: T, label: string }[] }>()
defineSlots<{ option?: (p: { value: T, label: string }) => unknown }>()

const trigger = ref<HTMLButtonElement>()
const pop = ref<HTMLElement>()
const { open, sheet, style, show, hide } = useAnchoredPopup(trigger, pop)
const active = ref(0)
const chosen = computed(() => props.options.find(o => o.value === model.value) ?? props.options[0]!)
const listId = useId()

async function openList() {
  active.value = Math.max(0, props.options.findIndex(o => o.value === model.value))
  await show()
  pop.value?.focus({ preventScroll: true })
}
function pick(i: number) {
  model.value = props.options[i]!.value
  hide()
}
function onKey(e: KeyboardEvent) {
  const n = props.options.length
  if (e.key === 'ArrowDown') active.value = (active.value + 1) % n
  else if (e.key === 'ArrowUp') active.value = (active.value - 1 + n) % n
  else if (e.key === 'Home') active.value = 0
  else if (e.key === 'End') active.value = n - 1
  else if (e.key === 'Enter' || e.key === ' ') pick(active.value)
  else if (e.key === 'Escape') hide()
  else if (e.key === 'Tab') hide(false)
  else return
  if (e.key !== 'Tab') e.preventDefault()
}
// Arrow keys on the closed field open it, like a native select
function onTriggerKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList() }
}
</script>

<template>
  <div class="sel">
    <button
      :id="props.id" ref="trigger" type="button" class="sel-trigger"
      aria-haspopup="listbox" :aria-expanded="open" :aria-controls="open ? listId : undefined"
      @click="open ? hide() : openList()" @keydown="onTriggerKey"
    >
      <span class="sel-value"><slot name="option" v-bind="chosen">{{ chosen.label }}</slot></span>
      <svg class="sel-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
    <Teleport to="body">
      <div v-if="open && sheet" class="sel-backdrop" aria-hidden="true" />
      <Transition name="sel">
        <ul
          v-if="open" :id="listId" ref="pop" class="sel-pop" :class="{ sheet }" :style="style"
          role="listbox" tabindex="-1" :aria-labelledby="props.id" :aria-activedescendant="`${listId}-${active}`" @keydown="onKey"
        >
          <li
            v-for="(o, i) in options" :id="`${listId}-${i}`" :key="o.value" role="option"
            class="sel-option" :class="{ active: i === active }" :aria-selected="o.value === model"
            @click="pick(i)" @pointermove="active = i"
          >
            <slot name="option" v-bind="o">{{ o.label }}</slot>
            <svg class="sel-tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.5l2.5 2.5L12 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.sel-trigger {
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); width: 100%; height: 3rem;
  padding: 0 var(--space-3); border: 1px solid var(--c-line); border-radius: var(--radius); background: var(--c-surface);
  color: var(--c-text); font: inherit; text-align: left; cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;
}
.sel-value { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.sel-chev { width: 16px; height: 16px; flex: none; color: var(--c-secondary); transition: rotate 0.2s var(--ease-out); }
.sel-trigger[aria-expanded='true'] .sel-chev { rotate: 180deg; }
.sel-trigger:focus-visible, .sel-trigger[aria-expanded='true'] { outline: none; border-color: var(--c-secondary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--c-secondary) 18%, transparent); }
@media (hover: hover) { .sel-trigger:hover { border-color: color-mix(in oklab, var(--c-secondary) 50%, var(--c-line)); } }

.sel-pop {
  position: fixed; z-index: 1000; margin: 0; padding: var(--space-1); list-style: none; text-align: left;
  border-radius: var(--radius-lg); background: var(--c-surface); box-shadow: 0 0 0 1px var(--c-line-soft), 0 16px 40px -12px rgb(0 0 0 / 0.3);
  outline: none;
}
.sel-option { display: flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: var(--space-1) var(--space-3); border-radius: var(--radius); cursor: pointer; }
.sel-option.active { background: color-mix(in oklab, var(--c-secondary) 9%, transparent); }
.sel-option[aria-selected='true'] { font-weight: 600; }
.sel-tick { width: 16px; height: 16px; margin-inline-start: auto; flex: none; color: var(--c-secondary); opacity: 0; }
.sel-option[aria-selected='true'] .sel-tick { opacity: 1; }
.sel-pop:focus-visible .sel-option.active { box-shadow: 0 0 0 2px var(--c-secondary) inset; }

.sel-enter-active, .sel-leave-active { transition: opacity 0.16s var(--ease-out), scale 0.16s var(--ease-out), translate 0.25s var(--ease-out); }
.sel-enter-from, .sel-leave-to { opacity: 0; scale: 0.96; }
.sel-pop.sheet { inset: auto 0 0; padding: var(--space-3) var(--space-3) max(var(--space-3), env(safe-area-inset-bottom)); border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
.sel-pop.sheet.sel-enter-from, .sel-pop.sheet.sel-leave-to { scale: 1; translate: 0 100%; }
.sel-backdrop { position: fixed; inset: 0; z-index: 999; background: rgb(51 43 41 / 0.4); }
</style>
