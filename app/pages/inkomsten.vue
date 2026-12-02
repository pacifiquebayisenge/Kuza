<template>
  <div>
    <PageHeader :title="t('Inkomsten')" :intro="t('Loon, kindergeld, huurinkomsten… Geef ze elke maand opnieuw in. Een premie of bijverdienste zet je bij de extra inkomsten onderaan.')">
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
          <span class="muted">{{ t('Totaal per maand') }}<template v-if="store.monthExtras.some(e => e.item.kind === 'inkomen')"> {{ t('(met extra\'s)') }}</template></span>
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
            color="#cbb5f0"
            :pending="income.pending"
            :locked="store.isClosed"
            @confirm="store.confirmIncome(income.id)"
            @edit="openEdit(income)"
            @remove="remove(income)"
          />
        </ul>
        <p v-if="store.incomes.length === 0" class="empty muted">{{ t('Nog geen inkomsten. Voeg je loon toe om te starten.') }}</p>
      </section>

      <aside class="surface">
        <h2>{{ t('Verdeling') }}</h2>
        <ChartsDonutChart :segments="segments" :caption="t('Inkomen per maand')" :aria-label="t('Verdeling van je inkomsten')" />
      </aside>
    </div>

    <ExtrasSection kind="inkomen" class="extras-block" />

    <AppModal v-model:open="modalOpen" :title="editing ? t('Inkomen bewerken') : t('Nieuw inkomen')">
      <FormsIncomeForm v-if="modalOpen" :month="store.selectedMonth" :initial="editing" @save="save" @cancel="modalOpen = false" />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Income } from '~/types/budget'
import { toMonthly } from '~/utils/budget'
import { pastelHex } from '~/utils/colors'
import { formatEuro } from '~/utils/format'
import { frequencyLabel } from '~/utils/options'

useHead({ title: t('Inkomsten') })

const store = useBudgetStore()
const modalOpen = ref(false)
const editing = ref<Income | null>(null)

const palette = Object.values(pastelHex)
const segments = computed(() => store.allIncomes.map((income, index) => ({
  label: income.name,
  value: toMonthly(income.amount, income.frequency),
  color: palette[index % palette.length]!,
})))

function incomeMeta(income: Income): string[] {
  const meta = [frequencyLabel(income.frequency)]
  if (income.dueDay) meta.push(income.frequency === 'wekelijks' ? t('vanaf dag {a}', { a: income.dueDay }) : t('dag {a}', { a: income.dueDay }))
  return meta
}

function openNew() {
  editing.value = null
  modalOpen.value = true
}

function openEdit(income: Income) {
  editing.value = income
  modalOpen.value = true
}

function save(draft: Omit<Income, 'id'>) {
  if (editing.value) store.updateIncome(editing.value.id, draft)
  else store.addIncome(draft)
  modalOpen.value = false
}

function remove(income: Income) {
  if (window.confirm(t('"{naam}" verwijderen?', { naam: income.name }))) store.removeIncome(income.id)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/list-page";

.extras-block { margin-top: $gap; }
</style>
