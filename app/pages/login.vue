<template>
  <div class="auth-page">
    <section class="surface auth-card">
      <!-- Taal kiezen kan al hier; je keuze gaat mee naar je account. -->
      <div class="lang" role="radiogroup" :aria-label="t('Taal')">
        <button
          v-for="option in localeOptions"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="locale === option.value"
          :lang="option.tag"
          :title="option.label"
          :class="{ on: locale === option.value }"
          @click="pickLanguage(option.value)"
        >
          {{ option.value.toUpperCase() }}
        </button>
      </div>

      <span class="brand-icon lavender" aria-hidden="true"><Sprout :size="26" /></span>
      <Transition :name="`auth-${direction}`" mode="out-in">
        <div :key="mode" class="head">
          <h1>{{ heading }}</h1>
          <p class="muted lead">{{ intro }}</p>
        </div>
      </Transition>

      <!-- Kuza is nog niet gekoppeld aan Appwrite -->
      <p v-if="!enabled" class="note-box">{{ t('Inloggen is nog niet ingesteld voor deze versie van Kuza. Je gegevens blijven in deze browser.') }}</p>

      <!-- Bevestigingsmail verstuurd -->
      <div v-else-if="sentTo" class="done">
        <span class="done-icon mint" aria-hidden="true"><MailCheck :size="24" /></span>
        <p><I18nStrong :text="'We stuurden een link naar {mail} om een nieuw wachtwoord te kiezen.'" :values="{ mail: sentTo }" strong-class="" /></p>
        <p class="muted small">{{ t('Niets ontvangen? Kijk ook bij je spam.') }}</p>
        <button type="button" class="btn tactile subtle" @click="back">{{ t('Terug naar inloggen') }}</button>
      </div>

      <template v-else>
        <div v-if="mode !== 'reset'" class="switch" :class="{ right: mode === 'register' }" role="tablist" :aria-label="t('Inloggen of account maken')">
          <span class="switch-pill" aria-hidden="true" />
          <button type="button" role="tab" :aria-selected="mode === 'login'" :class="{ on: mode === 'login' }" @click="setMode('login')">{{ t('Inloggen') }}</button>
          <button type="button" role="tab" :aria-selected="mode === 'register'" :class="{ on: mode === 'register' }" @click="setMode('register')">{{ t('Account maken') }}</button>
        </div>

        <Transition :name="`auth-${direction}`" mode="out-in">
        <div :key="mode" class="body">
        <form class="form" novalidate @submit.prevent="submit">
          <label v-if="mode === 'register'" class="row">
            <span class="field-label">{{ t('Voornaam') }}</span>
            <input v-model.trim="firstName" class="input field" autocomplete="given-name" maxlength="40" required>
          </label>

          <label class="row">
            <span class="field-label">{{ t('E-mailadres') }}</span>
            <input v-model.trim="email" class="input field" type="email" autocomplete="email" inputmode="email" required :placeholder="t('naam@voorbeeld.be')">
          </label>

          <label v-if="mode !== 'reset'" class="row">
            <span class="field-label">{{ t('Wachtwoord') }}</span>
            <span class="password">
              <input
                v-model="password"
                class="input field"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
                minlength="8"
                required
              >
              <button type="button" class="eye" :aria-label="showPassword ? t('Wachtwoord verbergen') : t('Wachtwoord tonen')" @click="showPassword = !showPassword">
                <EyeOff v-if="showPassword" :size="18" aria-hidden="true" />
                <Eye v-else :size="18" aria-hidden="true" />
              </button>
            </span>
            <span v-if="mode === 'register'" class="muted small">{{ t('Minstens 8 tekens.') }}</span>
          </label>

          <p v-if="error" class="error" role="alert">{{ error }}</p>

          <button type="submit" class="btn tactile lavender submit" :disabled="busy">
            <span v-if="busy" class="loading loading-spinner loading-sm" aria-hidden="true" />
            {{ submitLabel }}
          </button>
        </form>

        <button v-if="mode === 'login'" type="button" class="link" @click="setMode('reset')">{{ t('Wachtwoord vergeten?') }}</button>
        <button v-else-if="mode === 'reset'" type="button" class="link" @click="setMode('login')">{{ t('Terug naar inloggen') }}</button>
        </div>
        </Transition>
      </template>

      <div v-if="enabled" class="or" aria-hidden="true"><span>{{ t('of') }}</span></div>

      <button type="button" class="btn tactile subtle guest" @click="continueAsGuest">
        <PlayCircle v-if="!hasOwnData" :size="17" aria-hidden="true" />
        <ArrowRight v-else :size="17" aria-hidden="true" />
        {{ hasOwnData ? t('Verder zonder account') : t('Bekijk de demo') }}
      </button>
      <p class="muted small guest-note">
        {{ hasOwnData ? t('Je budget blijft dan enkel in deze browser.') : t('Rondkijken met voorbeeldgegevens, zonder account.') }}
      </p>
    </section>

    <ul class="perks" :aria-label="t('Waarom een account?')">
      <li><Cloud :size="16" aria-hidden="true" /> {{ t('Je budget staat veilig in je account') }}</li>
      <li><Smartphone :size="16" aria-hidden="true" /> {{ t('Op je gsm en je computer hetzelfde') }}</li>
      <li><WifiOff :size="16" aria-hidden="true" /> {{ t('Werkt ook offline, en synchroniseert later') }}</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowRight, Cloud, Eye, EyeOff, MailCheck, PlayCircle, Smartphone, Sprout, WifiOff } from '@lucide/vue'
import { setGuest, useAuth } from '~/composables/useAuth'
import { STORAGE_KEY } from '~/stores/budget'
import { readSyncMeta } from '~/utils/sync'
import { useBudgetStore } from '~/stores/budget'
import { storiesSoFar } from '~/utils/report'
import { locale, localeOptions, rememberPickedLanguage, t, type Locale } from '~/utils/i18n'

// Geen menu of knoppen bovenaan op deze pagina.
definePageMeta({ layout: 'auth' })

type Mode = 'login' | 'register' | 'reset'

const route = useRoute()
const router = useRouter()
const store = useBudgetStore()
const { auth, enabled, signIn, signUp, sendReset } = useAuth()

const mode = ref<Mode>(route.query.mode === 'register' ? 'register' : 'login')
const firstName = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const error = ref('')
const sentTo = ref('')

useHead({ title: computed(() => (mode.value === 'register' ? t('Account maken') : t('Inloggen'))) })

const heading = computed(() => ({
  login: t('Welkom bij Kuza'),
  register: t('Maak je account'),
  reset: t('Wachtwoord vergeten'),
})[mode.value])

const intro = computed(() => ({
  login: t('Log in om je budget op al je toestellen te hebben.'),
  register: t('Gratis, en je budget gaat nooit meer verloren.'),
  reset: t('Vul je e-mailadres in. Je krijgt een link om een nieuw wachtwoord te kiezen.'),
})[mode.value])

const submitLabel = computed(() => ({
  login: t('Inloggen'),
  register: t('Account maken'),
  reset: t('Link versturen'),
})[mode.value])

/** Waar je naartoe wou voor je hier terechtkwam. */
const target = computed(() => {
  const back = String(route.query.terug ?? '')

  return back.startsWith('/') && !back.startsWith('//') ? back : '/'
})

// Ingelogd? Door naar waar je naartoe wou.
watch(() => auth.user, (user) => {
  if (user) void router.replace(target.value)
}, { immediate: true })

/** Staat er op dit toestel al een eigen budget (niet de demo)? */
const hasOwnData = (() => {
  try {
    const meta = readSyncMeta()

    return !!localStorage.getItem(STORAGE_KEY) && !meta.owner
  }
  catch {
    return false
  }
})()

function continueAsGuest() {
  setGuest(true)
  void router.replace(target.value)
}

/** Volgorde van de schermen: zo weten we of de inhoud naar links of naar rechts schuift. */
const order: Record<Mode, number> = { login: 0, register: 1, reset: -1 }
const direction = ref<'links' | 'rechts'>('links')

function pickLanguage(language: Locale) {
  store.updateSettings({ language })
  rememberPickedLanguage(language)
}

function setMode(next: Mode) {
  if (next === mode.value) return
  direction.value = order[next] > order[mode.value] ? 'links' : 'rechts'
  mode.value = next
  error.value = ''
}

function back() {
  sentTo.value = ''
  setMode('login')
}

function validate(): string {
  if (mode.value === 'register' && !firstName.value) return t('Vul je voornaam in.')
  if (!/^\S+@\S+\.\S+$/.test(email.value)) return t('Vul een geldig e-mailadres in.')
  if (mode.value !== 'reset' && password.value.length < 8) return t('Kies een sterker wachtwoord: minstens 8 tekens.')

  return ''
}

async function submit() {
  error.value = validate()
  if (error.value) return
  busy.value = true

  try {
    if (mode.value === 'login') {
      const result = await signIn(email.value, password.value)

      if (result.error) error.value = t(result.error)
    }
    else if (mode.value === 'register') {
      const fromDemo = store.isDemo
      const result = await signUp(email.value, password.value, firstName.value)

      if (result.error) error.value = t(result.error)
      else {
        // Een nieuw account begint leeg: de voorbeeldgegevens van de demo gaan niet mee.
        if (fromDemo) store.clearAll()

        // Nieuw hier: geen maand- of jaarverhaal over een maand die je nog niet bij Kuza beleefde.
        store.markCelebrated(storiesSoFar(store.today))

        // Je voornaam meteen in je profiel, zodat Kuza je juist begroet.
        store.profile.firstName = firstName.value
      }
    }
    else {
      const result = await sendReset(email.value)

      if (result.error) error.value = t(result.error)
      else sentTo.value = email.value
    }
  }
  finally {
    busy.value = false
  }
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.auth-page {
  display: grid;
  justify-items: center;
  gap: 1.25rem;
  
}

.auth-card {
  display: grid;
  gap: 1rem;
  width: min(26rem, 100%);
  padding: clamp(1.4rem, 4vw, 2rem);
  text-align: center;
}

.brand-icon { @include icon-tile(3.25rem); justify-self: center; }

h1 { font-size: 1.6rem; line-height: 1.15; }

.lead { margin-top: -.4rem; font-size: .92rem; line-height: 1.45; }

.auth-card { position: relative; overflow: hidden; }

.head, .body { display: grid; gap: 1rem; }

.head { gap: .4rem; }

/* Kleine taalkeuze rechtsboven: aanwezig, maar niet in de weg. */
.lang {
  position: absolute;
  top: .8rem;
  right: .8rem;
  display: flex;
  gap: .1rem;
  padding: .15rem;
  border-radius: .6rem;
  background: var(--surface-soft);

  button {
    min-width: 2rem;
    padding: .25rem .35rem;
    border-radius: .45rem;
    color: var(--ink-faint);
    font-size: .72rem;
    font-weight: 800;
    letter-spacing: .03em;
    cursor: pointer;
    transition: background .15s ease, color .15s ease;

    &:hover { color: var(--ink); }
  }

  .on { color: var(--ink); background: var(--surface); box-shadow: 0 1px 0 var(--line-strong); }
}

.switch {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: .3rem;
  padding: .3rem;
  border-radius: .9rem;
  background: var(--surface-soft);

  button {
    position: relative;
    z-index: 1;
    padding: .55rem;
    border-radius: .65rem;
    color: var(--ink-soft);
    font-weight: 750;
    cursor: pointer;
    transition: color .2s ease;
  }

  .on { color: var(--ink); }
}

/* Het witte blokje glijdt met een kleine veer naar de gekozen kant, net als het menu onderaan. */
.switch-pill {
  position: absolute;
  top: .3rem;
  bottom: .3rem;
  left: .3rem;
  width: calc(50% - .45rem);
  border-radius: .65rem;
  background: var(--surface);
  box-shadow: 0 2px 0 var(--line-strong);
  transition: translate .45s cubic-bezier(.34, 1.35, .5, 1);
}

.switch.right .switch-pill { translate: calc(100% + .3rem) 0; }

/* De inhoud schuift weg en komt aan de andere kant binnen. */
.auth-links-enter-active, .auth-links-leave-active,
.auth-rechts-enter-active, .auth-rechts-leave-active { transition: opacity .18s ease, translate .22s ease; }

.auth-links-leave-to, .auth-rechts-enter-from { opacity: 0; translate: -1.5rem 0; }

.auth-links-enter-from, .auth-rechts-leave-to { opacity: 0; translate: 1.5rem 0; }

@media (prefers-reduced-motion: reduce) {
  .switch-pill { transition: none; }

  .auth-links-enter-active, .auth-links-leave-active,
  .auth-rechts-enter-active, .auth-rechts-leave-active { transition: opacity .15s ease; }

  .auth-links-leave-to, .auth-rechts-enter-from, .auth-links-enter-from, .auth-rechts-leave-to { translate: 0 0; }
}

.form { text-align: left; }

.password {
  position: relative;
  display: block;

  .input { width: 100%; padding-right: 2.8rem; }
}

.eye {
  position: absolute;
  top: 50%;
  right: .5rem;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: .5rem;
  color: var(--ink-soft);
  cursor: pointer;
  translate: 0 -50%;

  &:hover { background: var(--surface-soft); }
}

.small { font-size: .8rem; }

.error {
  padding: .6rem .8rem;
  border-radius: .8rem;
  background: color-mix(in srgb, var(--rose) 55%, var(--surface));
  font-size: .86rem;
  font-weight: 650;
}

.submit { width: 100%; margin-top: .25rem; }

.link {
  justify-self: center;
  color: var(--ink-soft);
  font-size: .86rem;
  font-weight: 700;
  cursor: pointer;

  &:hover { color: var(--ink); text-decoration: underline; }
}

.or {
  display: flex;
  align-items: center;
  gap: .75rem;
  color: var(--ink-faint);
  font-size: .8rem;
  font-weight: 700;

  &::before, &::after { content: ''; flex: 1; height: 1px; background: var(--line); }
}

.guest { width: 100%; }

.guest-note { margin-top: -.5rem; }

.note-box {
  padding: .8rem 1rem;
  border: 1px dashed var(--line-strong);
  border-radius: 1rem;
  color: var(--ink-soft);
  font-size: .88rem;
}

.done {
  display: grid;
  justify-items: center;
  gap: .7rem;
  line-height: 1.45;
}

.done-icon { @include icon-tile(3rem); }

.perks {
  display: grid;
  gap: .45rem;
  color: var(--ink-soft);
  font-size: .86rem;
  font-weight: 650;

  li { display: flex; align-items: center; gap: .5rem; }
}
</style>
