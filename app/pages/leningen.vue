<template>
  <div>
    <PageHeader title="Leningen" intro="Zie hoe lang je nog afbetaalt, hoeveel intrest dat kost en wat extra aflossen oplevert.">
      <template #actions>
        <NuxtLink to="/sparen" class="btn tactile subtle">
          <PiggyBank :size="17" aria-hidden="true" /> Sparen
        </NuxtLink>
        <button type="button" class="btn tactile mint" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> Lening toevoegen
        </button>
      </template>
    </PageHeader>

    <section v-if="store.loans.length > 1" class="total surface">
      <span class="muted">Samen nog af te betalen</span>
      <strong class="money">{{ formatEuro(totalBalance) }}</strong>
    </section>

    <div class="loans">
      <LoanCard v-for="loan in store.loans" :key="loan.id" :loan="loan" @edit="openEdit" @remove="remove" />
    </div>

    <section v-if="store.loans.length === 0" class="empty surface">
      <span class="empty-icon lavender"><Landmark :size="26" aria-hidden="true" /></span>
      <h2>Nog geen leningen</h2>
      <p class="muted">Voeg je woonkrediet of autolening toe om te zien wat extra aflossen oplevert.</p>
      <button type="button" class="btn tactile mint" @click="openNew">Lening toevoegen</button>
    </section>

    <AppModal v-model:open="modalOpen" :title="editing ? 'Lening bewerken' : 'Nieuwe lening'">
      <FormsLoanForm v-if="modalOpen" :initial="editing" @save="save" @cancel="modalOpen = false" />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Landmark, PiggyBank, Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Loan } from '~/types/budget'
import { roundCents } from '~/utils/budget'
import { formatEuro } from '~/utils/format'

useHead({ title: 'Leningen' })

const store = useBudgetStore()
const modalOpen = ref(false)
const editing = ref<Loan | null>(null)

const totalBalance = computed(() => roundCents(store.loans.reduce((sum, l) => sum + l.balance, 0)))

function openNew() {
  editing.value = null
  modalOpen.value = true
}

function openEdit(loan: Loan) {
  editing.value = loan
  modalOpen.value = true
}

function save(draft: Omit<Loan, 'id'>) {
  if (editing.value) store.updateLoan(editing.value.id, draft)
  else store.addLoan(draft)
  modalOpen.value = false
}

function remove(loan: Loan) {
  if (window.confirm(`Lening "${loan.name}" verwijderen?`)) store.removeLoan(loan.id)
}
</script>

<style scoped lang="scss">
.total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: $gap;

  span { font-weight: 700; }
  strong { font-size: 1.6rem; font-weight: 850; }
}

.loans { display: grid; gap: $gap; }

.empty {
  display: grid;
  justify-items: center;
  gap: .7rem;
  padding: 2.5rem 1rem;
  text-align: center;
}

.empty-icon { @include icon-tile(3.4rem); }
</style>
