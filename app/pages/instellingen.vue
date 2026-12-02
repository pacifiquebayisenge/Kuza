<template>
  <div>
    <PageHeader title="Instellingen" intro="Je gegevens blijven in deze browser. Maak af en toe een back-up." />

    <div class="cards">
      <section class="surface">
        <h2><span class="icon lavender"><UserRound :size="18" aria-hidden="true" /></span> Profiel</h2>
        <form class="form" @submit.prevent="saveProfile">
          <div class="split">
            <label class="row">
              <span class="field-label">Voornaam</span>
              <input v-model.trim="firstName" class="input field" required maxlength="40">
            </label>
            <label class="row">
              <span class="field-label">Naam</span>
              <input v-model.trim="lastName" class="input field" maxlength="60">
            </label>
          </div>
          <label class="row">
            <span class="field-label">Noodfonds: hoeveel maanden vaste kosten?</span>
            <input v-model.number="bufferMonths" class="range range-sm" type="range" min="1" max="12" step="1">
            <span class="muted small">{{ bufferMonths }} maanden · aangeraden: {{ formatEuro(advised) }}</span>
          </label>
          <footer class="form-actions">
            <span v-if="savedNote" class="note" role="status">Bewaard ✓</span>
            <button type="submit" class="btn tactile mint">Bewaren</button>
          </footer>
        </form>
      </section>

      <section class="surface">
        <h2><span class="icon sky"><HardDriveDownload :size="18" aria-hidden="true" /></span> Back-up</h2>
        <p class="muted">Download je budget als bestand of zet een eerdere back-up terug.</p>
        <div class="buttons">
          <button type="button" class="btn tactile sky" @click="exportData">
            <Download :size="16" aria-hidden="true" /> Exporteren
          </button>
          <label class="btn tactile subtle">
            <Upload :size="16" aria-hidden="true" /> Importeren
            <input type="file" accept="application/json,.json" class="sr-only" @change="importData">
          </label>
        </div>
        <p v-if="importMessage" class="note" role="status">{{ importMessage }}</p>
      </section>

      <ThemeCard />

      <SettingsHabitsCard />

      <SettingsRuleCard />

      <SettingsCategoriesCard />

      <PwaInstallCard />

      <section class="surface">
        <h2><span class="icon peach"><RotateCcw :size="18" aria-hidden="true" /></span> Opnieuw beginnen</h2>
        <p class="muted">Zet de demogegevens terug of maak alles leeg om je eigen budget in te geven.</p>
        <div class="buttons">
          <button type="button" class="btn tactile butter" @click="resetDemo">Demo terugzetten</button>
          <button type="button" class="btn tactile rose" @click="clearAll">Alles leegmaken</button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download, HardDriveDownload, RotateCcw, Upload, UserRound } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro } from '~/utils/format'
import { recommendedBuffer } from '~/utils/insights'
import { parseBudget, serializeBudget } from '~/utils/storage'

useHead({ title: 'Instellingen' })

const store = useBudgetStore()
const firstName = ref(store.profile.firstName)
const lastName = ref(store.profile.lastName)
const bufferMonths = ref(store.profile.bufferMonths)
const savedNote = ref(false)
const importMessage = ref('')

const advised = computed(() => recommendedBuffer({
  incomes: store.incomes,
  expenses: store.expenses,
  goals: store.goals,
  profile: { ...store.profile, bufferMonths: bufferMonths.value },
}))

function syncForm() {
  firstName.value = store.profile.firstName
  lastName.value = store.profile.lastName
  bufferMonths.value = store.profile.bufferMonths
}

function saveProfile() {
  store.updateProfile({ firstName: firstName.value, lastName: lastName.value, bufferMonths: bufferMonths.value })
  savedNote.value = true
  setTimeout(() => (savedNote.value = false), 2000)
}

function exportData() {
  const blob = new Blob([serializeBudget(store.state)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `kuza-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

async function importData(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const data = parseBudget(await file.text())
  if (data) {
    store.load(data)
    syncForm()
    importMessage.value = 'Back-up teruggezet ✓'
  }
  else {
    importMessage.value = 'Dit bestand is geen geldige Kuza-back-up.'
  }
  input.value = ''
}

function resetDemo() {
  if (!window.confirm('Al je gegevens vervangen door de demo?')) return
  store.resetToDemo()
  syncForm()
}

function clearAll() {
  if (!window.confirm('Alle maanden, spaardoelen en je XP wissen?')) return
  store.clearAll()
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
  gap: $gap;
  align-items: start;
}

h2 {
  display: flex;
  align-items: center;
  gap: .6rem;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.icon { @include icon-tile(2rem); }

.buttons { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }

.small { font-size: .82rem; }

.note { margin-top: .6rem; color: var(--success-ink); font-size: .86rem; font-weight: 700; }

.form-actions { align-items: center; }

.form-actions .note { margin: 0; }
</style>
