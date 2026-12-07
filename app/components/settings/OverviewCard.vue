<template>
  <section class="surface overview-card">
    <h2><span class="icon peach"><LayoutDashboard :size="18" aria-hidden="true" /></span> {{ t('Wat je ziet') }}</h2>

    <label class="switch-row">
      <span>
        <span class="field-label">{{ t('Eenvoudige modus') }}</span>
        <span class="muted small block">{{ t('Zonder Uitgaves: je plant je budget enkel met inkomsten, kosten en sparen. Wat je al bij Uitgaves noteerde, verhuist naar je kosten, en gaat terug als je dit weer uitzet.') }}</span>
      </span>
      <input type="checkbox" class="toggle toggle-success" :checked="store.settings.simple" @change="store.setSimple(!store.settings.simple)">
    </label>

    <div class="group">
      <p class="field-label">{{ t('Tegels per pagina') }}</p>
      <p class="muted small">{{ t('Kies per pagina welke tegels je ziet. Tip: druk lang op een kaart om ze te verslepen.') }}</p>
    </div>

    <div class="pages">
      <div v-for="page in pages" :key="page.id" class="page" :class="{ open: openPage === page.id }">
        <button
          type="button"
          class="page-head"
          :aria-expanded="openPage === page.id"
          :aria-controls="`tiles-${page.id}`"
          @click="openPage = openPage === page.id ? null : page.id"
        >
          <span class="field-label">{{ page.label }}</span>
          <span class="muted small count">{{ t('{n} van {totaal} zichtbaar', { n: page.tiles.filter(tile => tile.on).length, totaal: page.tiles.length }) }}</span>
          <ChevronDown :size="17" class="chevron" aria-hidden="true" />
        </button>

        <ul v-if="openPage === page.id" :id="`tiles-${page.id}`" class="tiles">
          <li v-for="tile in page.tiles" :key="tile.id">
            <label class="tile-row">
              <input type="checkbox" class="tile-check" :checked="tile.on" @change="toggle(page.id, tile.id, !tile.on)">
              <span>
                <span class="tile-label">{{ tile.label }}</span>
                <span v-if="tile.hint" class="muted small block">{{ tile.hint }}</span>
              </span>
            </label>
          </li>
        </ul>
      </div>
    </div>

    <button v-if="changed" type="button" class="btn tactile btn-sm subtle reset" @click="reset">
      <RotateCcw :size="15" aria-hidden="true" /> {{ t('Alles weer tonen') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, LayoutDashboard, RotateCcw } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { OverviewCardId } from '~/types/budget'
import { t } from '~/utils/i18n'
import { defaultOverview, overviewCardIds, ruleName } from '~/utils/settings'
import { pageTiles, type TilePage } from '~/utils/tiles'

const store = useBudgetStore()

/** Eén pagina tegelijk open: een andere openen klapt de vorige dicht. */
const openPage = ref<string | null>(null)

const labels = computed<Record<OverviewCardId, [string, string]>>(() => ({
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
}))

/** Kaarten die over echte uitgaves gaan, verdwijnen in de eenvoudige modus. */
const spendingCards: OverviewCardId[] = ['pace', 'groceries', 'budget', 'upcoming']

const pageNames: Record<TilePage, string> = { inkomsten: 'Inkomsten', uitgaven: 'Kosten', logboek: 'Uitgaves', sparen: 'Sparen' }

const pages = computed(() => {
  const overview = {
    id: 'overzicht',
    label: t('Overzicht'),
    tiles: overviewCardIds
      .filter(id => !store.settings.simple || !spendingCards.includes(id))
      .map(id => ({ id, label: labels.value[id][0], hint: labels.value[id][1], on: store.settings.overview[id] })),
  }

  const others = (Object.keys(pageTiles) as TilePage[])
    .filter(page => !store.settings.simple || page !== 'logboek')
    .map(page => ({
      id: page,
      label: t(pageNames[page]),
      tiles: pageTiles[page].map(tile => ({ id: tile.id, label: t(tile.label), hint: '', on: store.tileShown(page, tile.id) })),
    }))

  return [overview, ...others]
})

function toggle(page: string, id: string, on: boolean) {
  if (page === 'overzicht') store.setOverviewCard(id as OverviewCardId, on)
  else store.setTileShown(page, id, on)
}

const changed = computed(() => {
  const base = defaultOverview()

  return store.settings.hiddenTiles.length > 0 || Object.keys(store.settings.tileOrder).length > 0 || overviewCardIds.some(id => base[id] !== store.settings.overview[id])
})

function reset() {
  store.updateSettings({ overview: defaultOverview(), hiddenTiles: [], tileOrder: {} })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.overview-card { display: grid; gap: 1rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.small { font-size: .82rem; line-height: 1.4; }

.block { display: block; margin-top: .1rem; }

.pages {
  display: grid;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: .9rem;
}

.page + .page { border-top: 1px solid var(--line); }

.page-head {
  display: flex;
  align-items: center;
  gap: .6rem;
  width: 100%;
  padding: .75rem .9rem;
  text-align: left;
  cursor: pointer;
  background: none;

  &:hover { background: var(--surface-soft); }

  &:focus-visible { outline: 2px solid var(--lavender-edge); outline-offset: -2px; }
}

.count { margin-left: auto; }

.chevron { flex: none; color: var(--ink-faint); transition: transform .2s ease; }

.open .chevron { transform: rotate(180deg); }

.open .page-head { background: var(--surface-soft); }

/* Lange lijsten scrollen binnen de kaart, zodat de instellingen niet eindeloos lang worden. */
.tiles {
  display: grid;
  gap: .15rem;
  max-height: min(26rem, 60vh);
  padding: .35rem .5rem .5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.tile-row {
  display: flex;
  align-items: flex-start;
  gap: .7rem;
  padding: .45rem .4rem;
  cursor: pointer;
  border-radius: .6rem;

  &:hover { background: var(--surface-soft); }
}

.tile-label { font-size: .92rem; font-weight: 600; }

/* Duidelijk vinkje in de kleuren van Kuza, in licht en donker. */
.tile-check {
  display: grid;
  flex: none;
  place-content: center;
  width: 1.25rem;
  height: 1.25rem;
  margin-top: .05rem;
  appearance: none;
  cursor: pointer;
  background: var(--surface);
  border: 2px solid var(--check-edge, #9b86c9);
  border-radius: .4rem;
  transition: background .15s ease, border-color .15s ease;

  &::after {
    width: .35rem;
    height: .65rem;
    margin-top: -.1rem;
    content: "";
    border: solid var(--check-ink, #fff);
    border-width: 0 2.5px 2.5px 0;
    transform: rotate(45deg) scale(0);
    transition: transform .15s ease;
  }

  &:checked {
    background: var(--check-fill, #8a6fd1);
    border-color: var(--check-fill, #8a6fd1);

    &::after { transform: rotate(45deg) scale(1); }
  }

  &:focus-visible { outline: 2px solid var(--lavender-edge); outline-offset: 2px; }
}

.reset { justify-self: start; }

.group { display: grid; gap: .2rem; }

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  cursor: pointer;

  .toggle { flex: none; }
}
</style>
