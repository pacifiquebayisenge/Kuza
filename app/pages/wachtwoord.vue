<template>
  <div class="auth-page">
    <section class="surface auth-card">
      <span class="icon lavender" aria-hidden="true"><KeyRound :size="24" /></span>
      <h1>{{ t('Nieuw wachtwoord') }}</h1>

      <template v-if="done">
        <p class="muted">{{ t('Je wachtwoord is aangepast. Log in met je nieuwe wachtwoord.') }}</p>
        <NuxtLink to="/login" class="btn tactile mint">{{ t('Inloggen') }}</NuxtLink>
      </template>

      <template v-else-if="!userId || !secret">
        <p class="muted">{{ t('Deze link is verlopen of al gebruikt. Vraag een nieuwe aan.') }}</p>
        <NuxtLink to="/login" class="btn tactile subtle">{{ t('Terug naar inloggen') }}</NuxtLink>
      </template>

      <form v-else class="form" @submit.prevent="submit">
        <label class="row">
          <span class="field-label">{{ t('Nieuw wachtwoord') }}</span>
          <input v-model="password" class="input field" type="password" autocomplete="new-password" minlength="8" required>
          <span class="muted small">{{ t('Minstens 8 tekens.') }}</span>
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" class="btn tactile lavender" :disabled="busy">{{ t('Wachtwoord bewaren') }}</button>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { KeyRound } from '@lucide/vue'
import { useAuth } from '~/composables/useAuth'
import { t } from '~/utils/i18n'

// Geen menu of knoppen bovenaan op deze pagina.
definePageMeta({ layout: 'auth' })

const route = useRoute()
const { resetPassword } = useAuth()

// Appwrite zet userId en secret in de link uit de herstelmail.
const userId = String(route.query.userId ?? '')
const secret = String(route.query.secret ?? '')

const password = ref('')
const busy = ref(false)
const error = ref('')
const done = ref(false)

useHead({ title: t('Nieuw wachtwoord') })

async function submit() {
  if (password.value.length < 8) {
    error.value = t('Kies een sterker wachtwoord: minstens 8 tekens.')

    return
  }

  busy.value = true
  const result = await resetPassword(userId, secret, password.value)

  busy.value = false
  if (result.error) error.value = t(result.error)
  else done.value = true
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.auth-page { display: grid; justify-items: center; }

.auth-card {
  display: grid;
  gap: 1rem;
  width: min(26rem, 100%);
  padding: clamp(1.4rem, 4vw, 2rem);
  text-align: center;
}

.icon { @include icon-tile(3.25rem); justify-self: center; }

h1 { font-size: 1.6rem; }

.form { text-align: left; }

.small { font-size: .8rem; }

.error {
  padding: .6rem .8rem;
  border-radius: .8rem;
  background: color-mix(in srgb, var(--rose) 55%, var(--surface));
  font-size: .86rem;
  font-weight: 650;
}
</style>
