<template>
  <div>
    <PageHeader :title="t('Instellingen')" :intro="auth.user ? t('Je budget staat in je account en op dit toestel.') : t('Je gegevens blijven in deze browser. Maak af en toe een back-up.')" />

    <!-- Zoeken in alle instellingen: titels en uitleg. -->
    <div class="search">
      <Search :size="17" class="search-icon" aria-hidden="true" />
      <input v-model="query" type="search" class="input field search-input" :placeholder="t('Zoek een instelling')" :aria-label="t('Zoek een instelling')" enterkeyhint="search">
    </div>

    <ul v-if="query.trim()" class="results" :aria-label="t('Zoekresultaten')">
      <li v-for="result in results" :key="result.id">
        <button type="button" class="result" @click="goTo(result.id, result.group)">
          <span class="result-title">{{ result.title }}</span>
          <span class="muted small">{{ result.groupLabel }}</span>
        </button>
      </li>
      <li v-if="results.length === 0" class="muted no-results">{{ t('Niets gevonden voor "{zoek}".', { zoek: query.trim() }) }}</li>
    </ul>

    <div ref="groupsEl" class="groups">
      <section v-for="group in groups" :key="group.id" :ref="el => (heads[group.id] = el as HTMLElement)" class="group surface" :class="{ open: openGroup === group.id }">
        <button type="button" class="group-head" :aria-expanded="openGroup === group.id" :aria-controls="`groep-${group.id}`" @click="toggle(group.id)">
          <span class="icon" :class="group.pastel"><component :is="group.icon" :size="18" aria-hidden="true" /></span>
          <span class="group-text">
            <span class="group-title">{{ group.label }}</span>
            <span class="muted small">{{ group.hint }}</span>
          </span>
          <ChevronDown :size="18" class="chevron" aria-hidden="true" />
        </button>

        <!-- Klapt open met een animatie; dicht is de inhoud er wel (voor het zoeken), maar onbereikbaar. -->
        <div :id="`groep-${group.id}`" class="collapse" :inert="openGroup !== group.id">
          <div class="collapse-inner">
            <div class="cards">
          <template v-if="group.id === 'profiel'">
            <div class="setting" data-setting="account"><SettingsAccountCard /></div>
            <div class="setting" data-setting="profiel">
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
                  <footer class="form-actions">
                    <span v-if="savedNote" class="note" role="status">{{ t('Bewaard ✓') }}</span>
                    <button type="submit" class="btn tactile mint">{{ t('Bewaren') }}</button>
                  </footer>
                </form>
              </section>
            </div>
          </template>

          <template v-else-if="group.id === 'weergave'">
            <div class="setting" data-setting="thema"><ThemeCard /></div>
            <div class="setting" data-setting="taal"><SettingsLanguageCard /></div>
            <div class="setting" data-setting="voorproefjes"><SettingsPreviewCard /></div>
            <div class="setting" data-setting="tegels"><SettingsOverviewCard /></div>
            <div class="setting" data-setting="week"><SettingsHabitsCard /></div>
          </template>

          <template v-else-if="group.id === 'budget'">
            <div class="setting" data-setting="verdeling"><SettingsRuleCard /></div>
            <div class="setting" data-setting="noodfonds">
              <section class="surface">
                <h2><span class="icon mint"><ShieldCheck :size="18" aria-hidden="true" /></span> {{ t('Noodfonds') }}</h2>
                <label class="row">
                  <span class="field-label">{{ t('Noodfonds: hoeveel maanden vaste kosten?') }}</span>
                  <input v-model.number="bufferMonths" class="range range-sm" type="range" min="1" max="12" step="1" @change="saveBuffer">
                  <span class="muted small">{{ t('{n} maanden · aangeraden: {bedrag}', { n: bufferMonths, bedrag: formatEuro(advised) }) }}</span>
                </label>
              </section>
            </div>
            <div class="setting" data-setting="overschot">
              <section class="surface">
                <h2><span class="icon lavender"><CalendarArrowDown :size="18" aria-hidden="true" /></span> {{ t('Overschot') }}</h2>
                <label class="switch-row">
                  <span>
                    <span class="field-label">{{ t('Vraag naar je overschot') }}</span>
                    <span class="muted small block">{{ t('Aan het begin van elke maand vraagt Kuza wat je doet met wat er vorige maand overbleef: meenemen, in een spaarpot of niet meenemen. Het telt nooit als inkomen.') }}</span>
                  </span>
                  <input type="checkbox" class="toggle toggle-success" :checked="store.settings.carryOver" @change="store.updateSettings({ carryOver: !store.settings.carryOver })">
                </label>
              </section>
            </div>
            <div class="setting" data-setting="categorieen"><SettingsCategoriesCard /></div>
          </template>

          <template v-else-if="group.id === 'meldingen'">
            <div class="setting" data-setting="meldingen"><SettingsNotificationsCard /></div>
            <div class="setting" data-setting="feedback"><SettingsFeedbackCard /></div>
          </template>

          <template v-else-if="group.id === 'gegevens'">
            <div class="setting" data-setting="backup">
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
            </div>
            <div class="setting" data-setting="opnieuw">
              <section class="surface">
                <h2><span class="icon peach"><RotateCcw :size="18" aria-hidden="true" /></span> {{ t('Opnieuw beginnen') }}</h2>
                <p class="muted">{{ t('Zet de demogegevens terug of maak alles leeg om je eigen budget in te geven.') }}</p>
                <div class="buttons">
                  <button type="button" class="btn tactile butter" @click="resetDemo">{{ t('Demo terugzetten') }}</button>
                  <button type="button" class="btn tactile rose" @click="clearAll">{{ t('Alles leegmaken') }}</button>
                </div>
              </section>
            </div>
          </template>

          <template v-else>
            <div class="setting" data-setting="over"><SettingsAboutCard /></div>
            <div class="setting" data-setting="installeren"><PwaInstallCard /></div>
          </template>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { auth } from '~/composables/useAuth'
import { askConfirm } from '~/utils/confirm'
import { computed, nextTick, ref, watch } from 'vue'
import { Bell, CalendarArrowDown, ChevronDown, Database, Download, HardDriveDownload, Info, Palette, RotateCcw, Search, ShieldCheck, Upload, UserRound, Wallet } from '@lucide/vue'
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
  store.updateProfile({ firstName: firstName.value, lastName: lastName.value })
  savedNote.value = true
  setTimeout(() => (savedNote.value = false), 2000)
}

/** Het noodfonds bewaart meteen zodra je de schuif loslaat. */
function saveBuffer() {
  store.updateProfile({ bufferMonths: bufferMonths.value })
}

/* ---------- Groepen en zoeken ---------- */

type GroupId = 'profiel' | 'weergave' | 'budget' | 'meldingen' | 'gegevens' | 'over'

const groups = computed(() => [
  { id: 'profiel' as GroupId, label: t('Profiel & account'), hint: t('Naam, account en synchroniseren'), icon: UserRound, pastel: 'lavender' },
  { id: 'weergave' as GroupId, label: t('Weergave'), hint: t('Thema, seizoen, taal, tegels en bedragen verbergen'), icon: Palette, pastel: 'sky' },
  { id: 'budget' as GroupId, label: t('Budget'), hint: t('Verdeling, noodfonds, overschot en categorieën'), icon: Wallet, pastel: 'mint' },
  { id: 'meldingen' as GroupId, label: t('Meldingen & feedback'), hint: t('Meldingen, trillen en geluid'), icon: Bell, pastel: 'butter' },
  { id: 'gegevens' as GroupId, label: t('Gegevens'), hint: t('Back-up, demo en alles leegmaken'), icon: Database, pastel: 'peach' },
  { id: 'over' as GroupId, label: t('Over Kuza'), hint: t('Versie, wat is er nieuw en installeren'), icon: Info, pastel: 'rose' },
])

/** Eén groep tegelijk open. */
const openGroup = ref<GroupId | null>(null)

const heads: Partial<Record<GroupId, HTMLElement>> = {}

function toggle(id: GroupId) {
  const opening = openGroup.value !== id

  openGroup.value = opening ? id : null

  // Klapte er bovenaan een andere groep dicht, dan schuift de pagina; hou de geopende groep in beeld.
  if (!opening) return

  setTimeout(() => {
    const head = heads[id]
    const top = head?.getBoundingClientRect().top ?? 0

    if (head && (top < 80 || top > window.innerHeight * .6)) head.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 380)
}

const query = ref('')
const groupsEl = ref<HTMLElement | null>(null)

/** Hoofdletters en accenten tellen niet mee bij het zoeken (categorieën = categorieen). */
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Zoekt in de tekst van elke instelling (ook in dichte groepen: die staan wel in de pagina). */
const results = computed(() => {
  const words = normalize(query.value).split(/\s+/).filter(Boolean)

  if (words.length === 0 || !groupsEl.value) return []

  return [...groupsEl.value.querySelectorAll<HTMLElement>('[data-setting]')].flatMap((el) => {
    const text = normalize(el.textContent ?? '')

    if (!words.every(word => text.includes(word))) return []
    const group = groups.value.find(g => g.id === el.closest<HTMLElement>('[id^="groep-"]')?.id.slice(6))
    const title = el.querySelector('h2')?.textContent?.trim() ?? ''

    return [{ id: el.dataset.setting!, title, group: group?.id ?? 'profiel', groupLabel: group?.label ?? '' }]
  })
})

/** Naar een resultaat: de groep opent, en de instelling licht even op. */
async function goTo(id: string, group: GroupId) {
  query.value = ''
  openGroup.value = group
  await nextTick()
  const el = groupsEl.value?.querySelector<HTMLElement>(`[data-setting="${id}"]`)

  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  el.classList.remove('flash')
  void el.offsetWidth
  el.classList.add('flash')
  setTimeout(() => el.classList.remove('flash'), 1800)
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

.search {
  position: relative;
  margin-bottom: $gap;

  .search-icon { position: absolute; z-index: 1; top: 50%; left: .9rem; color: var(--ink-faint); transform: translateY(-50%); pointer-events: none; }
}

.search-input { width: 100%; padding-left: 2.5rem; }

.results { display: grid; gap: .5rem; margin-bottom: $gap; }

.result {
  display: grid;
  width: 100%;
  gap: .1rem;
  padding: .75rem 1rem;
  border: 1px solid var(--line);
  border-radius: 1rem;
  background: var(--surface);
  text-align: left;
  cursor: pointer;

  &:hover { background: var(--surface-soft); }
}

.result-title { font-weight: 750; }

.no-results { padding: .5rem .25rem; }

.groups { display: grid; gap: .75rem; }

.group { padding: 0; overflow: visible; scroll-margin-top: 5.5rem; }

.group-head {
  display: flex;
  align-items: center;
  gap: .8rem;
  width: 100%;
  min-height: 3.5rem;
  padding: .9rem 1.1rem;
  border-radius: inherit;
  text-align: left;
  cursor: pointer;
}

.group-text { display: grid; flex: 1; gap: .1rem; min-width: 0; }

.group-title { font-size: 1.05rem; font-weight: 800; }

.chevron { flex: none; color: var(--ink-faint); transition: transform .2s ease; }

.open .chevron { transform: rotate(180deg); }

.collapse {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition: grid-template-rows .35s cubic-bezier(.2, .8, .2, 1), visibility 0s linear .35s;

  .open & {
    grid-template-rows: 1fr;
    visibility: visible;
    transition: grid-template-rows .35s cubic-bezier(.2, .8, .2, 1), visibility 0s linear 0s;
  }
}

.collapse-inner {
  min-height: 0;
  overflow: hidden;
  opacity: 0;
  transform: translateY(-.5rem);
  transition: opacity .25s ease, transform .35s cubic-bezier(.2, .8, .2, 1);

  .open & { opacity: 1; transform: none; transition-delay: .05s; }
}

@media (prefers-reduced-motion: reduce) {
  .collapse, .collapse-inner, .chevron { transition: none !important; }
}

.cards {
  padding: .3rem 1rem 1rem;

  // Kolommen die elk los stapelen (zoals een metselwerk): geen gaten onder korte kaarten.
  columns: 20rem 2;
  column-gap: $gap;

  > .setting {
    break-inside: avoid;
    margin-bottom: $gap;
    border-radius: 1.25rem;
    scroll-margin-top: 1rem;
  }

  > .setting:last-child { margin-bottom: 0; }
}

// Even oplichten na een zoekresultaat.
.setting.flash { animation: flash 1.8s ease; }

@keyframes flash {
  0%, 60% { box-shadow: 0 0 0 4px var(--lavender-edge); }
  100% { box-shadow: 0 0 0 4px transparent; }
}

h2 {
  display: flex;
  align-items: center;
  gap: .6rem;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.icon { @include icon-tile(2rem); }

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  cursor: pointer;

  .toggle { flex: none; }
}

.block { display: block; }

.buttons { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }

.small { font-size: .82rem; }

.note { margin-top: .6rem; color: var(--success-ink); font-size: .86rem; font-weight: 700; }

.form-actions { align-items: center; }

.form-actions .note { margin: 0; }
</style>
