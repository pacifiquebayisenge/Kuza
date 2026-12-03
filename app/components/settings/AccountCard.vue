<template>
  <section class="surface account-card">
    <h2><span class="icon mint"><Cloud :size="18" aria-hidden="true" /></span> {{ t('Account') }}</h2>

    <p v-if="!enabled" class="muted">{{ t('Inloggen is nog niet ingesteld voor deze versie van Kuza. Je gegevens blijven in deze browser.') }}</p>

    <template v-else-if="!auth.user">
      <p class="muted">{{ t('Met een account staat je budget veilig online en heb je het op al je toestellen.') }}</p>
      <div class="buttons">
        <NuxtLink to="/login?mode=register" class="btn tactile mint">{{ t('Account maken') }}</NuxtLink>
        <NuxtLink to="/login" class="btn tactile subtle">{{ t('Inloggen') }}</NuxtLink>
      </div>
    </template>

    <template v-else>
      <p class="who"><span class="muted">{{ t('Ingelogd als') }}</span> <strong>{{ auth.user.email }}</strong></p>
      <p class="sync-status" :class="auth.status">
        <component :is="statusIcon" :size="16" :class="{ spin: auth.status === 'syncing' }" aria-hidden="true" />
        {{ statusText }}
      </p>
      <div class="buttons">
        <button type="button" class="btn tactile sky" :disabled="auth.status === 'syncing'" @click="nuxtApp.$syncNow()">
          <RefreshCw :size="16" aria-hidden="true" /> {{ t('Nu synchroniseren') }}
        </button>
        <button type="button" class="btn tactile subtle" @click="logout">
          <LogOut :size="16" aria-hidden="true" /> {{ t('Uitloggen') }}
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { CircleAlert, CircleCheck, Cloud, CloudOff, LogOut, RefreshCw } from '@lucide/vue'
import { useAuth } from '~/composables/useAuth'
import { askConfirm } from '~/utils/confirm'
import { t } from '~/utils/i18n'

const nuxtApp = useNuxtApp()
const { auth, enabled } = useAuth()

const statusIcon = computed(() => ({ syncing: RefreshCw, synced: CircleCheck, offline: CloudOff, error: CircleAlert, off: Cloud })[auth.status])

const statusText = computed(() => {
  if (auth.status === 'syncing') return t('Bezig met synchroniseren…')
  if (auth.status === 'offline') return t('Offline: je wijzigingen gaan mee zodra je weer online bent.')
  if (auth.status === 'error') return t('Synchroniseren lukte niet. Probeer het opnieuw.')

  if (auth.lastSync) {
    const time = new Date(auth.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    return t('Alles staat in je account · laatst om {uur}', { uur: time })
  }

  return t('Alles staat in je account.')
})

async function logout() {
  const ok = await askConfirm({
    title: t('Uitloggen?'),
    message: t('Je budget blijft veilig in je account. Op dit toestel komt de demo terug tot je opnieuw inlogt.'),
    confirm: t('Uitloggen'),
  })

  if (!ok) return
  await nuxtApp.$signOut()

  // Terug naar het welkomstscherm: inloggen of de demo bekijken.
  await navigateTo('/login')
}
</script>

<style scoped lang="scss">
.account-card { display: grid; gap: .9rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.who { overflow-wrap: anywhere; }

// Niet "status": dat is een daisyUI-component (een klein bolletje) en zou deze regel inkrimpen.
.sync-status {
  display: flex;
  align-items: center;
  gap: .45rem;
  padding: .55rem .75rem;
  border-radius: .8rem;
  background: color-mix(in srgb, var(--mint) 45%, var(--surface));
  font-size: .86rem;
  font-weight: 650;

  &.error { background: color-mix(in srgb, var(--rose) 50%, var(--surface)); }
  &.offline { background: color-mix(in srgb, var(--butter) 50%, var(--surface)); }
  &.syncing { background: color-mix(in srgb, var(--sky) 45%, var(--surface)); }
}

.spin { animation: spin 1s linear infinite; }

.buttons { display: flex; flex-wrap: wrap; gap: .6rem; }

@keyframes spin { to { transform: rotate(360deg); } }
</style>
