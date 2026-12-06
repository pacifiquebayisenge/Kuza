<template>
  <section class="surface rule-card">
    <h2><span class="icon mint"><PieChart :size="18" aria-hidden="true" /></span> {{ t('Verdeling van je inkomen') }}</h2>
    <p class="muted small">
      {{ t('Hoeveel van je inkomen mag naar noodzakelijke kosten, optionele kosten en sparen? De standaard is 50/30/20. Is je huur of lening hoog, dan past 60/20/20 vaak beter.') }}
    </p>

    <div class="presets" role="radiogroup" :aria-label="t('Snelle keuze')">
      <button
        v-for="preset in rulePresets"
        :key="ruleName(preset)"
        type="button"
        class="preset"
        role="radio"
        :aria-checked="same(preset, current)"
        :class="{ on: same(preset, current) }"
        @click="choose(preset)"
      >
        {{ ruleName(preset) }}
      </button>
    </div>

    <div class="parts">
      <label v-for="part in parts" :key="part.key" class="part">
        <span class="field-label"><span class="dot" :style="{ background: part.color }" />{{ part.label }}</span>
        <span class="with-unit">
          <input v-model.number="draft[part.key]" class="input field" type="number" inputmode="numeric" min="0" max="100" step="5">
          <span class="unit">%</span>
        </span>
      </label>
    </div>

    <footer class="rule-foot">
      <span class="sum" :class="{ off: total !== 100 }" role="status">
        <template v-if="total === 100">{{ t('Samen 100 % ✓') }}</template>
        <template v-else>{{ t('Samen {n} %: dat moet 100 % zijn', { n: total }) }}</template>
      </span>
      <button type="button" class="btn tactile btn-sm mint" :disabled="!dirty || total !== 100" @click="save">
        {{ saved ? t('Bewaard ✓') : t('Bewaren') }}
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, reactive, ref, watch } from 'vue'
import { PieChart } from '@lucide/vue'
import type { RuleTargets } from '~/types/budget'
import { useBudgetStore } from '~/stores/budget'
import { ruleName, rulePresets } from '~/utils/settings'

const store = useBudgetStore()
const current = computed(() => store.settings.rule)
const draft = reactive<RuleTargets>({ ...current.value })
const saved = ref(false)

const parts: Array<{ key: keyof RuleTargets, label: string, color: string }> = [
  { key: 'needs', label: t('Noodzakelijk'), color: '#a9cdf2' },
  { key: 'wants', label: t('Optioneel'), color: '#ffc2ab' },
  { key: 'savings', label: t('Sparen'), color: '#9fdcbf' },
]

const total = computed(() => Math.round((draft.needs || 0) + (draft.wants || 0) + (draft.savings || 0)))
const dirty = computed(() => !same(draft, current.value))

function same(a: RuleTargets, b: RuleTargets): boolean {
  return a.needs === b.needs && a.wants === b.wants && a.savings === b.savings
}

/** Een voorbeeld kiezen bewaart meteen. */
function choose(preset: RuleTargets) {
  Object.assign(draft, preset)
  save()
}

function save() {
  if (total.value !== 100) return
  store.updateSettings({ rule: { needs: draft.needs, wants: draft.wants, savings: draft.savings } })
  saved.value = true
  setTimeout(() => (saved.value = false), 1600)
}

watch(current, value => Object.assign(draft, value))
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.rule-card { display: grid; gap: .9rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.small { font-size: .84rem; line-height: 1.45; }

.presets { display: flex; flex-wrap: wrap; gap: .45rem; }

.preset {
  padding: .4rem .75rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--surface-soft);
  font-size: .86rem;
  font-weight: 750;
  cursor: pointer;

  &.on {
    border-color: var(--mint-edge);
    background: var(--mint);
    box-shadow: 0 2px 0 var(--mint-edge);
    color: var(--btn-ink, var(--ink));
  }
}

.parts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .6rem;
}

.part { display: grid; gap: .3rem; }

.part .field-label { display: flex; align-items: center; gap: .35rem; }

.dot { width: .6rem; height: .6rem; border-radius: 50%; }

.with-unit {
  position: relative;

  .input { width: 100%; padding-right: 1.8rem; }
}

.unit {
  position: absolute;
  top: 50%;
  right: .7rem;
  translate: 0 -50%;
  color: var(--ink-faint);
  font-weight: 700;
  pointer-events: none;
}

.rule-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .6rem; }

.sum {
  color: var(--success-ink);
  font-size: .84rem;
  font-weight: 750;

  &.off { color: var(--danger-ink); }
}
</style>
