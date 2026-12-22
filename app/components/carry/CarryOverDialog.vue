<template>
  <AppModal v-model:open="open" :title="t('Er bleef geld over in {maand} 🎉', { maand: previousName })">
    <div class="carry">
      <p class="muted">
        <I18nStrong text="Eind {maand} had je nog {bedrag} vrij te besteden. Wat doe je ermee?" :values="{ maand: previousName, bedrag: formatEuro(leftover) }" :plain="['maand']" />
      </p>

      <FormsMoneyInput v-model="amount" :label="t('Bedrag')" />
      <p class="muted small">{{ t('Staat er iets anders op je rekening? Pas het bedrag gerust aan.') }}</p>

      <div class="choices">
        <button type="button" class="choice mint" :class="{ on: choice === 'meenemen' }" :aria-pressed="choice === 'meenemen'" @click="choice = 'meenemen'">
          <span class="icon mint"><CalendarArrowDown :size="18" aria-hidden="true" /></span>
          <span class="choice-text">
            <strong>{{ t('Meenemen naar {maand}', { maand: currentName }) }}</strong>
            <span class="muted small">{{ t('Het komt bij je vrij te besteden geld.') }}</span>
          </span>
        </button>

        <button v-if="store.goals.length" type="button" class="choice lavender" :class="{ on: choice === 'sparen' }" :aria-pressed="choice === 'sparen'" @click="choice = 'sparen'">
          <span class="icon lavender"><PiggyBank :size="18" aria-hidden="true" /></span>
          <span class="choice-text">
            <strong>{{ t('In een spaarpot') }}</strong>
            <span class="muted small">{{ t('Kuza stort het meteen voor je.') }}</span>
          </span>
        </button>
        <AppSelect v-if="choice === 'sparen'" v-model="goalId" :options="goalOptions" :label="t('Naar welk doel?')" />

        <button type="button" class="choice subtle" :class="{ on: choice === 'nee' }" :aria-pressed="choice === 'nee'" @click="choice = 'nee'">
          <span class="icon peach"><CircleSlash :size="18" aria-hidden="true" /></span>
          <span class="choice-text">
            <strong>{{ t('Niet meenemen') }}</strong>
            <span class="muted small">{{ t('Het is al op of staat ergens anders.') }}</span>
          </span>
        </button>
      </div>

      <footer class="form-actions">
        <button type="button" class="btn tactile subtle" @click="open = false">{{ t('Later') }}</button>
        <button type="button" class="btn tactile mint" :disabled="!ready" @click="save">{{ t('Bevestigen') }}</button>
      </footer>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CalendarArrowDown, CircleSlash, PiggyBank } from '@lucide/vue'
import type { CarryDecision } from '~/types/budget'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, monthName } from '~/utils/format'
import { t } from '~/utils/i18n'
import { shiftMonth } from '~/utils/months'

/**
 * Vraagt wat je doet met het overschot van vorige maand: meenemen, sparen of niet meenemen.
 * Verschijnt vanzelf aan het begin van de maand (CarryOverAuto) en opnieuw als je je keuze aanpast.
 */
const open = defineModel<boolean>('open', { required: true })

const store = useBudgetStore()

const previousName = computed(() => monthName(Number(shiftMonth(store.today, -1).slice(5, 7)) - 1))
const currentName = computed(() => monthName(Number(store.today.slice(5, 7)) - 1))

/** Wat er eind vorige maand overbleef (het voorstel). */
const leftover = computed(() => store.leftLastMonth())

const amount = ref<number | null>(null)
const choice = ref<CarryDecision['choice'] | null>(null)
const goalId = ref('')

const goalOptions = computed(() => store.goals.map(goal => ({ value: goal.id, label: goal.name })))

// Bij elke keer openen: je vorige keuze, of het voorstel.
watch(open, (value) => {
  if (!value) return
  const decision = store.carryDecision

  amount.value = decision?.amount || leftover.value
  choice.value = decision?.choice ?? null
  goalId.value = decision?.goalId ?? store.goals[0]?.id ?? ''
}, { immediate: true })

const ready = computed(() => choice.value === 'nee' || (Boolean(amount.value) && (choice.value === 'meenemen' || (choice.value === 'sparen' && Boolean(goalId.value)))))

function save() {
  if (!ready.value || !choice.value) return
  store.decideCarry(choice.value, amount.value ?? 0, goalId.value || undefined, t('Overschot van {maand}', { maand: previousName.value }))
  open.value = false
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.carry { display: grid; gap: .9rem; }

.small { font-size: .82rem; }

.choices { display: grid; gap: .6rem; }

.choice {
  display: flex;
  align-items: center;
  gap: .8rem;
  width: 100%;
  min-height: 3.5rem;
  padding: .75rem .9rem;
  border: 2px solid var(--line);
  border-radius: 1rem;
  background: var(--surface);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, background .15s ease;

  &.on.mint { border-color: var(--mint-edge); background: color-mix(in srgb, var(--mint) 45%, var(--surface)); }
  &.on.lavender { border-color: var(--lavender-edge); background: color-mix(in srgb, var(--lavender) 45%, var(--surface)); }
  &.on.subtle { border-color: var(--peach-edge); background: color-mix(in srgb, var(--peach) 45%, var(--surface)); }
}

.choice-text { display: grid; gap: .1rem; }

.icon { @include icon-tile(2.2rem); flex: none; }
</style>
