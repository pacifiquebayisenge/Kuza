<template>
  <div>
    <PageHeader :title="t('Instellingen')" :intro="auth.user ? t('Je budget staat in je account en op dit toestel.') : t('Je gegevens blijven in deze browser. Maak af en toe een back-up.')" />

    <div class="cards">
      <SettingsAccountCard />

      <section class="surface">
        <h2><span class="icon lavender"><UserRound :size="18" aria-hidden="true" /></span> {{ t('Profiel') }}</h2>
        <form class="form" @submit.prevent="saveProfile">
          <div class="split">
            <label class="row">
              <span class="field-label">{{ t('Voornaam') }}</span>
              <input v-model.trim="firstName" class="input field" required maxlength="40">
            </label>
            <label class="row">
              <span class="field-label">{{ t('Naam') }}</span>
              <input v-model.trim="lastName" class="input field" maxlength="60">
            </label>
          </div>
          <label class="row">
            <span class="field-label">{{ t('Noodfonds: hoeveel maanden vaste kosten?') }}</span>
            <input v-model.number="bufferMonths" class="range range-sm" type="range" min="1" max="12" step="1">
            <span class="muted small">{{ t('{n} maanden · aangeraden: {bedrag}', { n: bufferMonths, bedrag: formatEuro(advised) }) }}</span>
          </label>
          <footer class="form-actions">
            <span v-if="savedNote" class="note" role="status">{{ t('Bewaard ✓') }}</span>
            <button type="submit" class="btn tactile mint">{{ t('Bewaren') }}</button>
          </footer>
        </form>
      </section>

      <section class="surface">
        <h2><span class="icon sky"><HardDriveDownload :size="18" aria-hidden="true" /></span> {{ t('Back-up') }}</h2>
        <p class="muted">{{ t('Download je budget als bestand of zet een eerdere back-up terug.') }}</p>
        <div class="buttons">
          <button type="button" class="btn tactile sky" @click="exportData">
            <Download :size="16" aria-hidden="true" /> {{ t('Exporteren') }}
          </button>
          <label class="btn tactile subtle">
            <Upload :size="16" aria-hidden="true" /> {{ t('Importeren') }}
            <input type="file" accept="application/json,.json" class="sr-only" @change="importData">
          </label>
        </div>
        <p v-if="importMessage" class="note" role="status">{{ importMessage }}</p>
      </section>

      <SettingsOverviewCard />

      <SettingsLanguageCard />

      <ThemeCard />

      <SettingsNotificationsCard />

      <SettingsHabitsCard />

      <SettingsFeedbackCard />

      <SettingsPreviewCard />

      <SettingsRuleCard />

      <SettingsCategoriesCard />

      <PwaInstallCard />

      <section class="surface">
        <h2><span class="icon peach"><RotateCcw :size="18" aria-hidden="true" /></span> {{ t('Opnieuw beginnen') }}</h2>
        <p class="muted">{{ t('Zet de demogegevens terug of maak alles leeg om je eigen budget in te geven.') }}</p>
        <div class="buttons">
          <button type="button" class="btn tactile butter" @click="resetDemo">{{ t('Demo terugzetten') }}</button>
          <button type="button" class="btn tactile rose" @click="clearAll">{{ t('Alles leegmaken') }}</button>
        </div>
      </section>

      <SettingsAboutCard />
    </div>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { auth } from '~/composables/useAuth'
import { askConfirm } from '~/utils/confirm'
import { computed, ref, watch } from 'vue'
import { Download, HardDriveDownload, RotateCcw, Upload, UserRound } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro } from '~/utils/format'
import { recommendedBuffer } from '~/utils/insights'
import { parseBudget, serializeBudget } from '~/utils/storage'

useHead({ title: t('Instellingen') })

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

// Na uitloggen, de demo of een back-up: het formulier volgt het profiel.
watch(() => store.profile, syncForm, { deep: true })

function saveProfile() {
  store.updateProfile({ firstName: firstName.value, lastName: lastName.value, bufferMonths: bufferMonths.value })
  savedNote.value = true
  setTimeout(() => (savedNote.value = false), 2000)
}

/**
 * Op een telefoon openen we het deelmenu (bewaren in Bestanden, iCloud, mail…):
 * een gewone download werkt slecht in een app op het beginscherm.
 * Op een computer of als delen niet kan, downloaden we het bestand.
 */
async function exportData() {
  const name = `kuza-backup-${new Date().toISOString().slice(0, 10)}.json`
  const file = new File([serializeBudget(store.state)], name, { type: 'application/json' })
  const touch = window.matchMedia?.('(pointer: coarse)').matches

  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: t('Kuza-back-up') })

      return
    }
    catch (error) {
      // Zelf geannuleerd: niets aan de hand. Een andere fout: val terug op downloaden.
      if ((error as DOMException)?.name === 'AbortError') return
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')

  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function importData(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (!file) return
  const data = parseBudget(await file.text())

  if (data) {
    const months = Object.keys(data.months ?? {}).length
    const goals = data.goals?.length ?? 0

    const ok = await askConfirm({
      title: t('Deze back-up terugzetten?'),
      message: t('Ze bevat {maanden} en {doelen}. Al je huidige gegevens worden vervangen.', {
        maanden: tn(months, '{n} maand', '{n} maanden'),
        doelen: tn(goals, '{n} spaarpot', '{n} spaarpotten'),
      }),
      confirm: t('Terugzetten'),
    })

    if (!ok) {
      importMessage.value = t('Niets veranderd.')
    }
    else {
      store.load(data)
      syncForm()
      importMessage.value = t('Back-up teruggezet ✓')
    }
  }
  else {
    importMessage.value = t('Dit bestand is geen geldige Kuza-back-up.')
  }

  input.value = ''
}

async function resetDemo() {
  if (!await askConfirm({ title: t('Al je gegevens vervangen door de demo?'), message: t('Maak eerst een back-up als je je eigen gegevens wilt houden.'), confirm: t('Vervangen'), tone: 'danger' })) return
  store.resetToDemo()
  syncForm()
}

async function clearAll() {
  if (!await askConfirm({ title: t('Alle maanden, spaardoelen en je XP wissen?'), message: t('Dit kun je niet ongedaan maken.'), confirm: t('Wissen'), tone: 'danger' })) return
  store.clearAll()
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.cards {
  // Kolommen die elk los stapelen (zoals een metselwerk): geen gaten onder korte kaarten.
  columns: 20rem 3;
  column-gap: $gap;

  > :deep(*) {
    break-inside: avoid;
    margin-bottom: $gap;
  }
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
