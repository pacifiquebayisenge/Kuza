<template>
  <section class="surface categories-card">
    <h2><span class="icon peach"><Tags :size="18" aria-hidden="true" /></span> {{ t('Categorieën') }}</h2>
    <p class="muted small">{{ t('Hernoem een categorie, geef ze een andere kleur, verberg wat je niet gebruikt of voeg je eigen toe.') }}</p>

    <ul class="list">
      <li v-for="cat in store.categoryDefs" :key="cat.id" class="cat" :class="{ hidden: cat.hidden }">
        <div class="cat-row">
          <button
            type="button"
            class="swatch"
            :style="{ background: cat.color }"
            :aria-label="t('Kleur van {a} kiezen', { a: cat.label })"
            :aria-expanded="openColor === cat.id"
            @click="openColor = openColor === cat.id ? null : cat.id"
          />
          <input
            class="name input field"
            :value="cat.label"
            maxlength="32"
            :aria-label="t('Naam van {a}', { a: cat.label })"
            @change="rename(cat.id, ($event.target as HTMLInputElement).value)"
            @keydown.enter="($event.target as HTMLInputElement).blur()"
          >
          <button
            type="button"
            class="btn tactile btn-sm subtle btn-square"
            :aria-label="cat.hidden ? t('{naam} weer tonen', { naam: cat.label }) : t('{naam} verbergen', { naam: cat.label })"
            :title="cat.hidden ? t('Weer tonen') : t('Verbergen in keuzelijsten')"
            @click="store.updateCategory(cat.id, { hidden: !cat.hidden })"
          >
            <EyeOff v-if="cat.hidden" :size="15" aria-hidden="true" />
            <Eye v-else :size="15" aria-hidden="true" />
          </button>
          <button
            v-if="cat.custom"
            type="button"
            class="btn tactile btn-sm rose btn-square"
            :aria-label="t('{a} verwijderen', { a: cat.label })"
            @click="remove(cat.id, cat.label)"
          >
            <Trash2 :size="15" aria-hidden="true" />
          </button>
        </div>
        <div v-if="openColor === cat.id" class="palette" role="radiogroup" :aria-label="t('Kleur van {a}', { a: cat.label })">
          <button
            v-for="color in categoryPalette"
            :key="color"
            type="button"
            class="color"
            role="radio"
            :aria-checked="cat.color === color"
            :aria-label="color"
            :class="{ on: cat.color === color }"
            :style="{ background: color }"
            @click="pickColor(cat.id, color)"
          >
            <Check v-if="cat.color === color" :size="14" :stroke-width="3" aria-hidden="true" />
          </button>
        </div>
        <p v-if="cat.hidden" class="hidden-note">{{ t('Verborgen: bestaande bedragen blijven gewoon meetellen.') }}</p>
      </li>
    </ul>

    <form class="add" @submit.prevent="add">
      <input v-model="newName" class="input field" maxlength="32" :placeholder="t('Nieuwe categorie, bv. Huisdieren')" :aria-label="t('Naam van de nieuwe categorie')">
      <button type="submit" class="btn tactile btn-sm peach" :disabled="!newName.trim()">
        <Plus :size="15" aria-hidden="true" /> {{ t('Toevoegen') }}
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { ref } from 'vue'
import { Check, Eye, EyeOff, Plus, Tags, Trash2 } from '@lucide/vue'
import type { ExpenseCategory } from '~/types/budget'
import { useBudgetStore } from '~/stores/budget'
import { categoryLabel, categoryPalette } from '~/utils/categories'

const store = useBudgetStore()
const openColor = ref<ExpenseCategory | null>(null)
const newName = ref('')

function rename(id: ExpenseCategory, label: string) {
  store.updateCategory(id, { label })
}

function pickColor(id: ExpenseCategory, color: string) {
  store.updateCategory(id, { color })
  openColor.value = null
}

function add() {
  if (store.addCategory(newName.value)) newName.value = ''
}

function remove(id: ExpenseCategory, label: string) {
  const used = store.categoryUsage(id)
  const message = used > 0
    ? tn(used, '{naam} verwijderen? {n} bedrag gaat naar "{overig}".', '{naam} verwijderen? {n} bedragen gaan naar "{overig}".', { naam: label, overig: categoryLabel('overig') })
    : t('{naam} verwijderen?', { naam: label })
  if (window.confirm(message)) store.removeCategory(id)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.categories-card { display: grid; gap: .9rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.small { font-size: .84rem; line-height: 1.45; }

.list { display: grid; gap: .5rem; }

.cat-row {
  display: flex;
  align-items: center;
  gap: .5rem;
}

.swatch {
  flex: none;
  width: 2.1rem;
  height: 2.1rem;
  border: 2px solid var(--surface);
  border-radius: .7rem;
  box-shadow: 0 0 0 1px var(--line-strong), 0 2px 0 var(--line-strong);
  cursor: pointer;
}

.name {
  flex: 1;
  min-width: 0;
  height: 2.3rem;
  min-height: 2.3rem;
  font-weight: 650;
}

.hidden .name { color: var(--ink-faint); text-decoration: line-through; text-decoration-thickness: .1em; }

.hidden-note { margin: .25rem 0 0 2.6rem; color: var(--ink-faint); font-size: .76rem; }

.palette {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem;
  margin: .5rem 0 .2rem 2.6rem;
}

.color {
  display: grid;
  place-items: center;
  width: 1.8rem;
  height: 1.8rem;
  border: 2px solid var(--surface);
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--line-strong);
  color: #2c2a38;
  cursor: pointer;

  &.on { box-shadow: 0 0 0 2px #8e6cc0; }
}

.add {
  display: flex;
  gap: .5rem;

  .input { flex: 1; min-width: 0; }
}
</style>
