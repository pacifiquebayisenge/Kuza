<template>
  <div>
    <PageHeader :title="t('Sparen')" :intro="t('Je spaarpotten: een bestaande spaarrekening of een doel waarvoor je spaart. Kuza berekent hoeveel er elke maand naartoe moet.')">
      <template #actions>
        <NuxtLink to="/leningen" class="btn tactile subtle">
          <Landmark :size="17" aria-hidden="true" /> {{ t('Leningen') }}
        </NuxtLink>
        <button type="button" class="btn tactile mint" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> {{ t('Spaarpot') }}
        </button>
      </template>
    </PageHeader>

    <section class="pot surface">
      <div class="pot-figures">
        <div class="pot-main">
          <span class="pot-icon mint"><PiggyBank :size="26" aria-hidden="true" /></span>
          <div>
            <p class="muted pot-label">{{ t('In je spaarpot') }}</p>
            <p class="money big">{{ formatEuro(store.saved) }}</p>
          </div>
        </div>
        <dl class="pot-facts">
          <div v-if="store.target > 0"><dt>{{ t('Je doel') }}</dt><dd class="money">{{ formatEuro(store.target) }}</dd></div>
          <div v-if="store.target > 0"><dt>{{ t('Nog te sparen') }}</dt><dd class="money">{{ formatEuro(stillToSave) }}</dd></div>
          <div><dt>{{ t('Elke maand') }}</dt><dd class="money">{{ formatEuro(store.summary.savings) }}</dd></div>
          <div v-if="reachedOn"><dt>{{ t('Doel bereikt in') }}</dt><dd>{{ reachedOn }}</dd></div>
          <div v-else><dt>{{ t('Over 12 maanden') }}</dt><dd class="money">{{ formatEuro(store.projection.at(-1) ?? 0) }}</dd></div>
        </dl>
      </div>
      <div class="share-bar" role="img" :aria-label="t('Verdeling spaarpot over {a} doelen', { a: store.goals.length })">
        <span
          v-for="goal in store.goals"
          :key="goal.id"
          :style="{ flexGrow: goal.saved, background: pastelHex[goal.color] }"
          :title="`${goal.name}: ${formatEuro(goal.saved)}`"
        />
      </div>
      <p v-if="neededMonthly > store.summary.savings" class="warn">
        {{ t('Om al je deadlines te halen, mag je {bedrag} per maand extra sparen.', { bedrag: formatEuro(neededMonthly - store.summary.savings) }) }}
      </p>
    </section>

    <!-- Druk lang op een kaart om ze te verslepen of te verbergen. -->
    <TileBoard page="sparen" :tiles="tiles" :max-columns="2" class="board">
      <template #groei>
        <section class="surface chart">
          <h2>{{ t('Groei van je spaarpot') }}</h2>
          <ChartsProjectionChart :values="store.projection" :target="store.target" />
        </section>
      </template>
      <template #simulator><SavingsSimulator /></template>
      <template #opnames><WithdrawalsCard :year="Number(store.today.slice(0, 4))" /></template>
    </TileBoard>

    <EmptyState v-if="store.goals.length === 0" drawing="sparen" :title="t('Nog geen spaarpotten')" :text="t('Een noodfonds, een reis, een nieuwe fiets? Maak je eerste spaarpot en zie hem vollopen.')" />

    <section class="goals">
      <GoalCard
        v-for="goal in store.goals"
        :key="goal.id"
        :goal="goal"
        :deposit-count="store.deposits.filter(d => d.goalId === goal.id).length"
        @history="openHistory"
        @deposit="openDeposit"
        @edit="openEdit"
        @remove="remove"
      />
      <button type="button" class="add-card" @click="openNew">
        <Plus :size="22" aria-hidden="true" />
        {{ t('Nieuwe spaarpot') }}
      </button>
    </section>

    <AppModal v-model:open="goalOpen" :title="editing ? t('Spaarpot bewerken') : t('Nieuwe spaarpot')">
      <FormsGoalForm v-if="goalOpen" :initial="editing" @save="save" @cancel="goalOpen = false" />
    </AppModal>

    <!-- Stortingen van één spaarpot; tik er één aan om ze in hetzelfde venster aan te passen. -->
    <AppModal v-model:open="historyOpen" :title="editingDeposit ? t('Storting aanpassen') : t('Stortingen · {pot}', { pot: historyGoal?.name ?? '' })">
      <template v-if="historyOpen && historyGoal">
        <FormsDepositForm
          v-if="editingDeposit"
          :key="editingDeposit.id"
          :goal="historyGoal"
          :initial="editingDeposit"
          @save="saveDeposit"
          @remove="removeDeposit"
          @cancel="editingDeposit = null"
        />
        <DepositHistory v-else :goal="historyGoal" :deposits="store.deposits" @edit="editingDeposit = $event" />
      </template>
    </AppModal>

    <AppModal v-model:open="depositOpen" :title="t('Spaarpot aanpassen')">
      <FormsDepositForm v-if="depositOpen && depositGoal" :goal="depositGoal" @save="deposit" @cancel="depositOpen = false" />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { askConfirm } from '~/utils/confirm'
import { computed, onBeforeUnmount, ref } from 'vue'
import { Landmark, PiggyBank, Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Deposit, SavingsGoal } from '~/types/budget'
import { roundCents } from '~/utils/budget'
import { pastelHex } from '~/utils/colors'
import { formatEuro, formatMonth } from '~/utils/format'
import { expectedDate, goalRemaining, hasTarget, requiredMonthly } from '~/utils/goals'
import { boardTiles } from '~/utils/tiles'
import { pausePops } from '~/composables/usePopQueue'

useHead({ title: t('Sparen') })

const store = useBudgetStore()

const tiles = computed(() => boardTiles('sparen', { simulator: { available: store.goals.length > 0 } }))
const goalOpen = ref(false)
const depositOpen = ref(false)
const editing = ref<SavingsGoal | null>(null)
const depositGoal = ref<SavingsGoal | null>(null)
const historyOpen = ref(false)
const historyGoal = ref<SavingsGoal | null>(null)
const editingDeposit = ref<Deposit | null>(null)

/** Wat er over al je doelen samen nog ontbreekt. */
const stillToSave = computed(() => roundCents(store.goals.reduce((sum, goal) => sum + goalRemaining(goal), 0)))

/** De maand waarin je laatste doel bereikt is, aan je huidige maandbedragen. Leeg als dat nooit lukt. */
const reachedOn = computed(() => {
  const goals = store.goals.filter(hasTarget)

  if (goals.length === 0 || stillToSave.value === 0) return ''
  const dates = goals.map(goal => expectedDate(goal, new Date(), store.addedThisMonth[goal.id]))

  if (dates.some(date => date === null)) return ''

  return formatMonth((dates as string[]).sort().at(-1)!)
})

/** Voor doelen met een deadline het vereiste bedrag, anders het gekozen maandbedrag. */
const neededMonthly = computed(() => roundCents(store.goals.reduce((sum, goal) => {
  const needed = requiredMonthly(goal)

  return sum + (needed ?? goal.monthly)
}, 0)))

function openNew() {
  editing.value = null
  goalOpen.value = true
}

function openEdit(goal: SavingsGoal) {
  editing.value = goal
  goalOpen.value = true
}

function openDeposit(goal: SavingsGoal) {
  depositGoal.value = goal
  depositOpen.value = true
}

function openHistory(goal: SavingsGoal) {
  historyGoal.value = goal
  editingDeposit.value = null
  historyOpen.value = true
}

/** Bewaart de aangepaste storting en gaat terug naar de lijst. */
function saveDeposit(amount: number, note?: string) {
  if (editingDeposit.value) store.updateDeposit(editingDeposit.value.id, amount, note)
  editingDeposit.value = null
}

async function removeDeposit() {
  const item = editingDeposit.value

  if (!item) return

  const ok = await askConfirm({
    title: t('Deze storting verwijderen?'),
    message: t('Het bedrag gaat ook van het saldo van je spaarpot af (of komt erbij als het een opname was).'),
    confirm: t('Verwijderen'),
    tone: 'danger',
  })

  if (!ok) return
  store.removeDeposit(item.id)
  editingDeposit.value = null
}

function save(draft: Omit<SavingsGoal, 'id'>) {
  if (editing.value) store.updateGoal(editing.value.id, draft)
  else store.addGoal(draft)
  goalOpen.value = false
}

/** Hoelang het venster nodig heeft om weg te gaan, en het scrollen naar de kaart. */
const CLOSE_MS = 350
const SCROLL_MS = 550

/** Hoelang de spaarpot-animatie duurt (muntjes, water, wipje); zolang duikt er niets anders op. */
const JAR_ANIMATION_MS = 3400

/** Een storting die nog wacht tot het venster weg is. Verlaat je de pagina eerder, dan wordt ze meteen bewaard. */
let pending: (() => void) | null = null
const pendingTimers: ReturnType<typeof setTimeout>[] = []

function flushPending() {
  pendingTimers.splice(0).forEach(clearTimeout)
  const run = pending

  pending = null
  run?.()
}

/**
 * Eerst gaat het venster dicht en schuift de kaart in beeld; pas daarna vallen de muntjes in de pot.
 * Zo zie je de hele animatie in plaats van een venster dat net wegschuift.
 */
function deposit(amount: number, note?: string) {
  const goal = depositGoal.value

  depositOpen.value = false
  if (!goal) return

  flushPending()
  pending = () => store.deposit(goal.id, amount, note)

  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  if (calm || amount < 0) {
    flushPending()

    return
  }

  pausePops(CLOSE_MS + SCROLL_MS + JAR_ANIMATION_MS)

  pendingTimers.push(setTimeout(() => {
    const card = document.querySelector<HTMLElement>(`[data-goal="${goal.id}"]`)
    const box = card?.getBoundingClientRect()
    const visible = box && box.top >= 0 && box.bottom <= window.innerHeight

    if (card && !visible) card.scrollIntoView({ behavior: 'smooth', block: 'center' })
    pendingTimers.push(setTimeout(flushPending, visible || !card ? 150 : SCROLL_MS))
  }, CLOSE_MS))
}

onBeforeUnmount(flushPending)

async function remove(goal: SavingsGoal) {
  if (await askConfirm({ title: t('Spaardoel "{naam}" verwijderen?', { naam: goal.name }), message: t('Wat je al stortte, verdwijnt mee uit je overzicht.'), confirm: t('Verwijderen'), tone: 'danger' })) store.removeGoal(goal.id)
}
</script>

<style scoped lang="scss">
.pot {
  display: grid;
  gap: 1.1rem;
  margin-bottom: $gap;
  background: radial-gradient(ellipse at 95% 0%, var(--glow-peach), transparent 50%), linear-gradient(125deg, var(--surface), var(--glow-mint));
}

.pot-figures {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1.2rem;
}

.pot-main { display: flex; align-items: center; gap: 1rem; }

.pot-icon { @include icon-tile(3.4rem); border-radius: 1rem; }

.pot-label { font-weight: 700; }

.big { font-size: clamp(2rem, 5vw, 3rem); font-weight: 850; letter-spacing: -.05em; line-height: 1.1; }

.pot-facts {
  display: grid;
  grid-template-columns: repeat(4, auto);
  gap: .6rem 1.6rem;

  @include tablet { grid-template-columns: repeat(2, auto); }

  dt { color: var(--ink-faint); font-size: .76rem; font-weight: 700; }
  dd { font-size: 1.05rem; font-weight: 800; }
}

.share-bar {
  display: flex;
  gap: 3px;
  height: 1rem;
  padding: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface) 70%, transparent);

  span { min-width: 4px; border-radius: 999px; }
}

.warn {
  padding: .55rem .8rem;
  border-radius: .8rem;
  background: var(--butter);
  font-size: .88rem;
  font-weight: 650;
}

.board { margin-bottom: $gap; }

.chart h2 { margin-bottom: .6rem; font-size: 1.1rem; }

.goals {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
  gap: $gap;
}

.add-card {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: .4rem;
  min-height: 14rem;
  border: 2px dashed var(--lavender-edge);
  border-radius: $radius-card;
  color: var(--ink-soft);
  background: var(--surface-soft);
  font-weight: 750;
  cursor: pointer;
  transition: background .18s ease, transform .18s ease;

  &:hover { background: var(--lavender); transform: translateY(-2px); }
}

</style>
