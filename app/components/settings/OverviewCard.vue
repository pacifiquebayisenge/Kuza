<template>
  <section class="surface overview-card">
    <h2><span class="icon peach"><LayoutDashboard :size="18" aria-hidden="true" /></span> {{ t('Op je overzicht') }}</h2>
    <p class="muted small">{{ t('Kies welke kaarten je op het overzicht ziet. De rest schuift vanzelf op.') }}</p>

    <ul class="cards">
      <li v-for="card in cards" :key="card.id">
        <label class="switch-row">
          <span>
            <span class="field-label">{{ card.label }}</span>
            <span class="muted small block">{{ card.hint }}</span>
          </span>
          <input type="checkbox" class="toggle toggle-success" :checked="store.settings.overview[card.id]" @change="store.setOverviewCard(card.id, !store.settings.overview[card.id])">
        </label>
      </li>
    </ul>

    <button v-if="changed" type="button" class="btn tactile btn-sm subtle reset" @click="reset">
      <RotateCcw :size="15" aria-hidden="true" /> {{ t('Standaard herstellen') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { LayoutDashboard, RotateCcw } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { OverviewCardId } from '~/types/budget'
import { t } from '~/utils/i18n'
import { defaultOverview, overviewCardIds, ruleName } from '~/utils/settings'

const store = useBudgetStore()

const labels: Record<OverviewCardId, [string, string]> = {
  pace: [t('Deze week nog vrij'), t('Wat je deze week nog kunt uitgeven.')],
  checkin: [t('Maandcheck'), t('Je bedragen van deze maand bevestigen.')],
  groceries: [t('Boodschappen-herinnering'), t('Een seintje als je deze maand nog geen boodschappen noteerde.')],
  cash: [t('Waar gaat je inkomen naartoe?'), t('Inkomen, kosten, sparen en wat vrij blijft.')],
  history: [t('De laatste 6 maanden'), t('Hoe je maanden verliepen.')],
  level: [t('Je level'), t('Je plant en je XP.')],
  budget: [t('Budget per categorie'), t('Hoeveel er nog over is per categorie met een budget.')],
  donut: [t('Kosten per categorie'), t('Waar je kosten naartoe gaan.')],
  rule: [t('{verdeling}-check', { verdeling: ruleName(store.settings.rule) }), t('Je inkomen naast je gekozen verdeling.')],
  projection: [t('Je spaarpot het komende jaar'), t('Hoe je spaargeld groeit.')],
  upcoming: [t('Vaste afschrijvingen'), t('Welke vaste kosten al betaald zijn.')],
  insights: [t('Inzichten'), t('Tips en opvallende veranderingen.')],
}

const cards = overviewCardIds.map(id => ({ id, label: labels[id][0], hint: labels[id][1] }))

const changed = computed(() => {
  const base = defaultOverview()

  return overviewCardIds.some(id => base[id] !== store.settings.overview[id])
})

function reset() {
  store.updateSettings({ overview: defaultOverview() })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.overview-card { display: grid; gap: 1rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.small { font-size: .82rem; line-height: 1.4; }

.block { display: block; margin-top: .15rem; }

.cards { display: grid; gap: .85rem; }

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  cursor: pointer;

  .toggle { flex: none; }
}

.reset { justify-self: start; }
</style>
