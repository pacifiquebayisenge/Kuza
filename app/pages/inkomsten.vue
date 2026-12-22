<template>
  <div>
    <PageHeader :title="t('Inkomsten')" :intro="t('Loon, kindergeld, huurinkomsten… Geef ze elke maand opnieuw in. Een premie in juni? Kies bij Meer opties een andere startdatum.')">
      <template #actions>
        <MonthSwitcher />
        <button v-if="store.started && !store.isClosed" type="button" class="btn tactile lavender" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> {{ t('Inkomen toevoegen') }}
        </button>
      </template>
    </PageHeader>

    <MonthStart v-if="!store.started" />

    <MonthBanner v-if="store.started" />

    <div v-if="store.started" class="layout">
      <section class="surface">
        <div class="total">
          <span class="muted">{{ t('Totaal per maand') }}{{ store.monthExtras.some(e => e.item.kind === 'inkomen') ? ` ${t('(met extra\'s)')}` : '' }}</span>
          <strong class="money">{{ formatEuro(store.summary.income) }}</strong>
        </div>
        <ul>
          <EntryRow
            v-for="income in store.incomes"
            :key="income.id"
            :name="income.name"
            :amount="income.amount"
            :monthly="toMonthly(income.amount, income.frequency, store.selectedMonth, income.dueDay)"
            :meta="incomeMeta(income)"
            :color="colorOf(sourceKey(income))"
            :pending="income.pending"
            :locked="store.isClosed"
            @confirm="store.confirmIncome(income.id)"
            @edit="openEdit(income)"
            @remove="remove(income)"
          />
          <EntryRow
            v-for="{ item, dates, total } in plannedThisMonth"
            :key="item.id"
            :name="item.name"
            :amount="item.amount"
            :monthly="total"
            :meta="plannedMeta(item, dates)"
            :color="colorOf(`extra:${item.id}`)"
            :locked="store.isClosed"
            @edit="openPlanned(item)"
            @remove="removePlanned(item)"
          />
          <!-- Overschot van vorige maand dat je meenam of spaarde: telt bij je vrij te besteden geld (niet bij je inkomen). -->
          <EntryRow
            v-if="store.carried > 0"
            class="carried"
            :name="t('Overschot van {maand}', { maand: previousMonth })"
            :amount="store.carried"
            :monthly="store.carried"
            :meta="[carriedLabel, t('Telt mee bij je vrij te besteden geld, niet als inkomen')]"
            color="var(--lavender-edge)"
            :locked="store.selectedMonth !== store.today"
            @edit="carryOpen = true"
            @remove="store.decideCarry('nee', 0)"
          />
        </ul>
        <EmptyState v-if="store.incomes.length === 0 && plannedThisMonth.length === 0" drawing="inkomsten" :title="t('Nog geen inkomsten')" :text="t('Voeg je loon toe om te starten. De envelop kijkt er al naar uit.')" />
      </section>

    </div>

    <!-- Druk lang op een kaart om ze te verslepen of te verbergen. -->
    <TileBoard v-if="store.started" page="inkomsten" :tiles="tiles" class="board">
      <template #verdeling>
        <section class="surface">
          <h2 class="board-title">{{ t('Verdeling') }}</h2>
          <ChartsDonutChart :segments="segments" :caption="t('Inkomen per maand')" :aria-label="t('Verdeling van je inkomsten')" />
        </section>
      </template>
      <template #jaar><IncomeYear /></template>
      <template #veranderingen><IncomeChanges /></template>
      <template #tot-nu><IncomeYearToDate /></template>
      <template #loondag><IncomePaydayCountdown /></template>
      <template #plant><IncomePlant /></template>
      <template #vorig-jaar><IncomeLastYear /></template>
      <template #later><PlannedLater kind="inkomen" @edit="openPlanned" @remove="removePlanned" /></template>
      <template #weer><IncomeMonthWeather /></template>
    </TileBoard>

    <CarryOverDialog v-model:open="carryOpen" />

    <AppModal v-model:open="modalOpen" :title="editing || editingPlanned ? t('Inkomen bewerken') : t('Nieuw inkomen')">
      <FormsEntryForm v-if="modalOpen" kind="inkomen" :month="store.selectedMonth" :initial="editing" :initial-planned="editingPlanned" @save="save" @cancel="modalOpen = false" />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { askConfirm } from '~/utils/confirm'
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Income } from '~/types/budget'
import { toMonthly } from '~/utils/budget'
import { useIncomeColors } from '~/composables/useIncomeColors'
import { sourceKey } from '~/utils/incomeInsights'
import { formatEuro, formatMonth, monthName } from '~/utils/format'
import { shiftMonth } from '~/utils/months'
import { frequencyLabel } from '~/utils/options'
import { boardTiles } from '~/utils/tiles'

useHead({ title: t('Inkomsten') })

const store = useBudgetStore()
const { modalOpen, editing, editingPlanned, plannedThisMonth, openNew, openEdit, openPlanned, save, removePlanned, plannedMeta } = useEntryEditor<Income>('inkomen')

/** Eén kleur per bron: dezelfde in de lijst, de ring en het jaaroverzicht. */
const { colorOf } = useIncomeColors()

/** "november": de maand waarvan het overschot komt. */
const previousMonth = computed(() => monthName(Number(shiftMonth(store.selectedMonth, -1).slice(5, 7)) - 1))

const carryOpen = ref(false)

/** Meegenomen of in een spaarpot gestoken. */
const carriedLabel = computed(() => {
  const decision = store.months[shiftMonth(store.selectedMonth, -1)]?.carry

  return decision?.choice === 'sparen'
    ? t('In je spaarpot {pot}', { pot: store.goals.find(goal => goal.id === decision.goalId)?.name ?? '' })
    : t('Meegenomen van vorige maand')
})

const tiles = computed(() => boardTiles('inkomsten', { loondag: { available: store.isCurrent } }))

const segments = computed(() => store.allIncomes.map(income => ({
  label: income.name,
  value: toMonthly(income.amount, income.frequency),
  color: colorOf(sourceKey(income)),
})))

function incomeMeta(income: Income): string[] {
  const when = [frequencyLabel(income.frequency)]

  const meta = [when.join(' • ')]

  if (income.until) meta.push(t('tot {maand}', { maand: formatMonth(income.until) }))
  if (income.note) meta.push(income.note)

  return meta
}

async function remove(income: Income) {
  if (await askConfirm({ title: t('"{naam}" verwijderen?', { naam: income.name }), confirm: t('Verwijderen'), tone: 'danger' })) store.removeIncome(income.id)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/list-page";

// Het overschot is geen echte bron: zachte stippellijn erboven.
.carried { border-top: 1px dashed var(--line); }

.board { margin-top: $gap; }

.board-title { margin-bottom: 1rem; font-size: 1.1rem; }

</style>
