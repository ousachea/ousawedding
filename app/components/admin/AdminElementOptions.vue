<script setup lang="ts">
// One invitation part's options, in groups, as chips (admin Elements page: its grid cards and its detail view)
type ElementOption = { text: string, icon?: EventIcon, font?: string, lang?: string, swatch?: string[] }
defineProps<{ groups: { label: string, values: ElementOption[] }[] }>()
</script>

<template>
  <dl class="opts">
    <div v-for="g in groups" :key="g.label">
      <dt>{{ g.label }} <span class="count tabular">{{ g.values.length }}</span></dt>
      <dd>
        <ul class="chips">
          <li v-for="v in g.values" :key="v.text" class="chip" :lang="v.lang" :style="v.font && { fontFamily: `'${v.font}', serif` }">
            <span v-if="v.swatch" class="swatch" aria-hidden="true"><span v-for="c in v.swatch" :key="c" :style="{ background: c }" /></span>
            <WeddingIcon v-if="v.icon" :name="v.icon" />{{ v.text }}
          </li>
        </ul>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.opts { display: grid; gap: var(--space-4); width: 100%; margin: 0; }
dt { display: flex; align-items: center; gap: var(--space-2); margin-bottom: var(--space-2); font-weight: 600; font-size: 0.95rem; }
.count { padding: 0 0.5rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; color: var(--c-muted); background: var(--c-line-soft); }
dd { margin: 0; }
.chips { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.chip { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 2rem; padding: 0.2rem 0.8rem; border-radius: 999px; background: var(--c-bg); box-shadow: 0 0 0 1px var(--c-line-soft) inset; font-size: 0.9rem; }
.chip .icon { width: 1.05rem; height: 1.05rem; color: var(--c-secondary); }
.swatch { display: flex; overflow: hidden; border-radius: 999px; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.1); }
.swatch span { width: 0.55rem; height: 0.9rem; }
</style>
